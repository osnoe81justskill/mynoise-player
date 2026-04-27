<script lang="ts">
  import { onMount, onDestroy, tick } from "svelte";
  import { NoiseEngine, type StereoWidth } from "$lib/audio/engine";
  import {
    getEngine,
    getCurrentGeneratorUrl,
    setCurrentGeneratorUrl,
  } from "$lib/audio/engineSingleton";
  import { setLoadingGenerator } from "$lib/audio/bufferCache";
  import { SliderAnimator, type AnimMode } from "$lib/audio/animator";
  import { FadeTimer } from "$lib/timers/fadeTimer";
  import { MeditationBell } from "$lib/timers/bell";
  import { parseGenerator, buildStemUrls, type GeneratorMeta } from "$lib/mynoise/parser";
  import { fetchPage } from "$lib/tauri";
  import { t } from "$lib/i18n";
  import { bands, currentGenerator, favourites, ieqCurve, ieqMode, customPresets } from "$lib/store/generator";
  import { rememberUserGenerator } from "$lib/store/userGenerators";
  import { categoriseFromMeta } from "$lib/catalog";
  import { settings } from "$lib/store/settings";
  import { bindShortcuts } from "$lib/shortcuts";
  import EqRack from "./EqRack.svelte";
  import ControlBar from "./ControlBar.svelte";
  import Sheet from "./Sheet.svelte";
  import PresetPanel from "./PresetPanel.svelte";
  import StereoPanel from "./StereoPanel.svelte";
  import TapePanel from "./TapePanel.svelte";
  import AnimationPanel from "./AnimationPanel.svelte";
  import SavePanel from "./SavePanel.svelte";
  import IeqPanel from "./IeqPanel.svelte";
  import TimerDialog from "./TimerDialog.svelte";
  import BellDialog from "./BellDialog.svelte";
  import Icon from "./glass/Icon.svelte";
  import { createEventDispatcher } from "svelte";

  export let generatorUrl: string;

  const dispatch = createEventDispatcher<{ back: void; open: string }>();

  let engine: NoiseEngine | null = null;
  let animator: SliderAnimator | null = null;
  let fadeTimer: FadeTimer | null = null;
  let bell: MeditationBell | null = null;

  let meta: GeneratorMeta | null = null;
  let loading = true;
  let errorMsg = "";
  let loadedCount = 0;
  let playing = false;
  let masterVol = 0.8;
  let activePanel: string | null = null;

  let stereoWidth: StereoWidth = "normal";
  let tapeSpeed = 1;
  let semitones = 0;
  /** Tracks whether engine.remixPitches() has set per-band random
   *  factors. Without this the user couldn't tell the random mix was
   *  on (the slider/transpose controls don't reflect per-band state)
   *  and could only revert by toggling pause/play. The TapePanel
   *  shows a "Reset" button when this is true. */
  let remixActive = false;

  let animEnabled = false;
  let animMode: AnimMode = "soft";
  /** Floating-point retarget dial, 0.1 .. 20. Default ×1 corresponds
   *  to roughly one retarget per ~11 minutes — intentionally slow. */
  let animSpeed = 1;
  /** Per-band mute. A muted band is forced to 0 and is skipped by the
      animator even while it's running. */
  let mutedBands: boolean[] = new Array(10).fill(false);

  let timerOpen = false;
  let bellOpen = false;
  let timerActive = false;
  let bellActive = false;
  let unbindKeys: (() => void) | null = null;

  function colorForBand(i: number): string {
    return `var(--band-${i})`;
  }

  $: compensation =
    $ieqMode === "off"
      ? new Array(10).fill(0)
      : $ieqCurve.map((v) => v * ($ieqMode === "balanced" ? 0.5 : 1));

  async function load(url: string): Promise<void> {
    errorMsg = "";
    try {
      // Always use the shared engine — never destroy it on view change.
      engine = getEngine();
      engine.setMasterVolume($settings.masterVolume);
      masterVol = $settings.masterVolume;

      // Fast path: the same generator is already decoded & playing.
      // Simply repaint the UI from the live state, no fetch.
      if (getCurrentGeneratorUrl() === url && engine.state !== "idle") {
        const m = await parseGenerator(url, { fetch: fetchPage, audioHost: $settings.audioHost });
        meta = m;
        currentGenerator.set(m);
        playing = engine.state === "playing";
        loading = false;
        return;
      }

      loading = true;
      loadedCount = 0;

      engine.addEventListener("load:progress", onLoadProgress);
      engine.addEventListener("load:error", onLoadError);

      // Tell the stem cache which generator's stems are about to be
      // downloaded — drives the favouritesOnly policy decision.
      setLoadingGenerator(url);

      const m = await parseGenerator(url, { fetch: fetchPage, audioHost: $settings.audioHost });
      meta = m;
      currentGenerator.set(m);

      // Reset UI-side shaping state so the rack doesn't carry values
      // from a previous soundscape (engine.load also wipes its own
      // tapeSpeed/playbackFactor/stereoWidth, but we still need to
      // repaint the bound controls).
      tapeSpeed = 1;
      semitones = 0;
      stereoWidth = "normal";
      animEnabled = false;
      animator?.stop();

      const preferOgg = (() => {
        try {
          const a = document.createElement("audio");
          return a.canPlayType("audio/ogg; codecs=vorbis") !== "";
        } catch {
          return false;
        }
      })();
      const stems = buildStemUrls(m, preferOgg);
      await engine.load(m, stems);
      setCurrentGeneratorUrl(url);

      // Apply initial values: URL-encoded → preset → default.
      const initial = m.initialValues ?? m.presets[0]?.values ?? new Array(10).fill(0.3);
      bands.set(initial.slice());
      for (let i = 0; i < 10; i++) engine.setLevel(i, initial[i]);

      if (m.animation) {
        animEnabled = m.animation.enabled;
        animMode = (m.animation.mode as AnimMode) ?? "soft";
        animSpeed = Math.min(20, Math.max(0.1, m.animation.speed ?? 1));
        if (animEnabled) applyAnim();
      }
      if (m.tapeSpeed && m.tapeSpeed !== 1) {
        tapeSpeed = m.tapeSpeed;
        engine.setTapeSpeed(tapeSpeed);
      }

      // Remember last generator for the next launch.
      settings.update((s) => ({ ...s, lastGeneratorUrl: url }));

      // Persist URL-loaded generators (anything not in the bundled
      // CATALOG) into the user library and auto-add to favourites so
      // the next launch surfaces them immediately. Bundled URLs are
      // already in the catalogue and don't need a duplicate entry.
      // Favourite is added even for known catalogue URLs because the
      // user explicitly opening a URL is a strong intent signal.
      try {
        const inserted = rememberUserGenerator({
          url,
          name: m.title,
          shortcode: m.shortcode,
          keywords: categoriseFromMeta(m).keywords,
          addedAt: Date.now(),
        });
        // Auto-favourite on first encounter — same UX as the original
        // mynoise.net "♥" that lights up automatically when you
        // share a URL with friends.
        if (inserted) {
          favourites.update((l) =>
            l.includes(url) ? l : [...l, url],
          );
        }
      } catch (e) {
        console.warn("could not persist user generator", e);
      }

      // Auto-play once the context is unlocked.
      await engine.unlock();
      engine.play();
      playing = true;
      loading = false;
      setLoadingGenerator(null);
    } catch (e) {
      errorMsg = e instanceof Error ? e.message : String(e);
      loading = false;
      setLoadingGenerator(null);
    }
  }

  function onLoadProgress(e: Event) {
    const { loaded } = (e as CustomEvent<{ loaded: number; total: number }>).detail;
    loadedCount = loaded;
  }
  function onLoadError(e: Event) {
    errorMsg = (e as CustomEvent<string>).detail;
  }

  function setBand(index: number, value: number): void {
    bands.update((cur) => {
      const next = [...cur];
      next[index] = value;
      return next;
    });
    engine?.setLevel(index, value);
  }

  function togglePlay() {
    if (!engine) return;
    if (playing) {
      engine.pause();
      playing = false;
    } else {
      engine.unlock().then(() => {
        engine!.play();
        playing = true;
      });
    }
  }

  function reset() {
    // "Pink" — all at 0.3.
    const v = new Array(10).fill(0.3);
    bands.set(v);
    for (let i = 0; i < 10; i++) engine?.setLevel(i, v[i]);
  }

  function setVolume(v: number) {
    masterVol = Math.min(1, Math.max(0, v));
    engine?.setMasterVolume(masterVol);
    settings.update((s) => ({ ...s, masterVolume: masterVol }));
  }
  function adjustVol(delta: number) {
    setVolume(masterVol + delta);
  }

  function applyPreset(preset: { values: number[] }) {
    bands.set(preset.values.slice());
    for (let i = 0; i < 10; i++) engine?.setLevel(i, preset.values[i]);
  }

  function toggleAnim() {
    animEnabled = !animEnabled;
    applyAnim();
  }

  function applyAnim() {
    if (!engine) return;
    if (!animator) {
      animator = new SliderAnimator({
        setLevel: (i, v) => {
          engine?.setLevel(i, v);
          bands.update((cur) => {
            const next = [...cur];
            next[i] = v;
            return next;
          });
        },
        getLevel: (i) => engine!.getLevel(i),
      });
    }
    if (animEnabled) {
      animator.start({
        mode: animMode,
        speed: animSpeed,
        low: new Array(10).fill(0),
        high: new Array(10).fill(0.7),
        muted: mutedBands.slice(),
      });
    } else {
      animator.stop();
    }
  }

  function updateAnimConfig() {
    animator?.update({ mode: animMode, speed: animSpeed, muted: mutedBands.slice() });
  }

  function toggleMute(i: number, m: boolean) {
    mutedBands = mutedBands.map((v, idx) => (idx === i ? m : v));
    if (m) {
      engine?.setLevel(i, 0);
      bands.update((cur) => {
        const next = [...cur];
        next[i] = 0;
        return next;
      });
    }
    animator?.update({ muted: mutedBands.slice() });
  }

  function openTimer() {
    timerOpen = true;
  }
  function startTimer(detail: { minutes: number; fade: number }) {
    timerOpen = false;
    if (!fadeTimer) {
      fadeTimer = new FadeTimer({
        onTick: () => {},
        onFadeOut: (left) => {
          if (!engine) return;
          const v = Math.max(0, masterVol * (left / Math.max(1, detail.fade)));
          engine.setMasterVolume(v);
        },
        onFinish: () => {
          engine?.pause();
          playing = false;
          timerActive = false;
          engine?.setMasterVolume(masterVol); // restore
        },
      });
    }
    fadeTimer.set(detail.minutes, detail.fade);
    timerActive = true;
  }

  function openBell() {
    bellOpen = true;
  }
  function startBell(detail: {
    mode: "random" | "pomodoro";
    minGap: number;
    maxGap: number;
    work: number;
    rest: number;
  }) {
    bellOpen = false;
    if (!bell) {
      bell = new MeditationBell({
        onChime: (label) => {
          // Simple sine ping — good enough without bundling an audio file.
          if (!engine) return;
          const ctx = engine.ctx;
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "sine";
          o.frequency.value = label === "rest" ? 660 : 880;
          o.connect(g);
          g.connect(ctx.destination);
          const t0 = ctx.currentTime;
          g.gain.setValueAtTime(0, t0);
          g.gain.linearRampToValueAtTime(0.25, t0 + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.5);
          o.start(t0);
          o.stop(t0 + 2.6);
        },
      });
    }
    if (detail.mode === "random") bell.random(detail.minGap, detail.maxGap);
    else bell.pomodoro(detail.work, detail.rest);
    bellActive = true;
  }

  onMount(async () => {
    unbindKeys = bindShortcuts({
      play: () => togglePlay(),
      reset,
      slidersUp: () => adjustSliders(0.05),
      slidersDown: () => adjustSliders(-0.05),
      whiteNoise: () =>
        applyPreset({ values: [0.18, 0.21, 0.24, 0.27, 0.3, 0.34, 0.38, 0.42, 0.46, 0.5] }),
      pinkNoise: () => applyPreset({ values: new Array(10).fill(0.3) }),
      brownNoise: () =>
        applyPreset({ values: [0.5, 0.46, 0.42, 0.38, 0.34, 0.3, 0.27, 0.24, 0.21, 0.18] }),
      zero: () => applyPreset({ values: new Array(10).fill(0) }),
      toggleAnim,
      cycleAnimMode: () => {
        const modes: AnimMode[] = ["soft", "hard", "solo", "duo", "trio", "quad"];
        animMode = modes[(modes.indexOf(animMode) + 1) % modes.length];
        updateAnimConfig();
      },
      cycleAnimSpeed: () => {
        // Step through 0.5, 1, 2, 4, 8, 16 as coarse hotkey presets.
        // The Animation panel exposes the full 0.1..20 range.
        const steps = [0.5, 1, 2, 4, 8, 16];
        const idx = steps.findIndex((v) => v >= animSpeed);
        animSpeed = steps[(idx < 0 ? 0 : idx + 1) % steps.length];
        updateAnimConfig();
      },
      openTimer,
      resetTimer: () => {
        fadeTimer?.cancel();
        timerActive = false;
      },
      openBell,
      pomodoro: () => startBell({ mode: "pomodoro", minGap: 5, maxGap: 15, work: 25, rest: 5 }),
      help: () => window.alert("Hotkeys: p/space play · r reset · k/j ±volume · w/n/b white/pink/brown · z mute · a anim · d mode · s speed · t timer · l bell · o pomodoro · g library · , settings"),
      openMini: () => {},
      openLibrary: () => dispatch("back"),
      openSettings: () => {},
      stackAdd: () => {},
      stackClear: () => {},
      stackCommit: () => {},
    });
    await load(generatorUrl);
  });

  function toggleFavourite() {
    if (!meta) return;
    const url = meta.url;
    favourites.update((l) => (l.includes(url) ? l.filter((x) => x !== url) : [...l, url]));
  }

  /** rAF handle of the in-flight band ramp so a second click chains
   *  smoothly into the next ramp without snapping. */
  let bandRampHandle: number | null = null;

  /** Move every band gradually by `delta` in 0..1 space. The original
   *  mynoise.net K/J shortcuts and ↑/↓ buttons "slowly" pull all sliders
   *  up or down — a single press shouldn't slam to 0/1. We tween over
   *  ~700 ms so the sound morphs smoothly. */
  function adjustSliders(delta: number) {
    if (bandRampHandle) cancelAnimationFrame(bandRampHandle);
    const start = performance.now();
    const duration = 700;
    const initial = ($bands as number[]).slice();
    const targets = initial.map((v) => Math.min(1, Math.max(0, v + delta)));
    function step(now: number) {
      const t = Math.min(1, (now - start) / duration);
      // Cubic ease-out so the change feels weighty at the start and
      // settles into the new value rather than clipping to it.
      const eased = 1 - Math.pow(1 - t, 3);
      const next = initial.map(
        (from, i) => from + (targets[i] - from) * eased,
      );
      bands.set(next);
      for (let i = 0; i < 10; i++) engine?.setLevel(i, next[i]);
      if (t < 1) bandRampHandle = requestAnimationFrame(step);
      else bandRampHandle = null;
    }
    bandRampHandle = requestAnimationFrame(step);
  }

  $: if (generatorUrl && meta && generatorUrl !== meta.url) load(generatorUrl);

  // ----- Settings reactivity -----
  // Every external setting that the engine should react to gets its
  // own $: block so a settings change is applied immediately without
  // requiring the user to hit pause/play. Previously masterVolume
  // and stereoWidth were only flushed inside `load()`, leaving the
  // running engine on stale values until reload.
  $: if (engine) engine.setMasterVolume($settings.masterVolume);
  $: if (engine) engine.setTapeSpeed(tapeSpeed);
  $: if (engine) engine.setStereoWidth(stereoWidth);
  $: if (engine) engine.setTransposeSemitones(semitones);
  // Mirror the persisted master volume into the local UI state so the
  // ControlBar slider also reflects an external change (e.g. the user
  // dragged the Settings master-volume slider, or another Tauri window
  // restored a saved value).
  $: masterVol = $settings.masterVolume;

  onDestroy(() => {
    unbindKeys?.();
    animator?.stop();
    fadeTimer?.cancel();
    bell?.cancel();
    // Do NOT destroy the engine — it's the process-wide singleton and
    // keeps playing while the user navigates away. We simply detach
    // our listeners so stale UI doesn't receive them.
    engine?.removeEventListener("load:progress", onLoadProgress);
    engine?.removeEventListener("load:error", onLoadError);
  });
</script>

<div class="player">
  <!-- Centred title; the rail already owns Library + Settings entries so
       we drop the redundant "← Библиотека" back button. Favourite stays
       on the right as the one generator-scoped action. -->
  <header class="top">
    {#if meta}
      <div class="title-block glass-adapt">
        <div class="title">{meta.title}</div>
        {#if loading || errorMsg}
          <div class="status">
            {#if loading}
              {$t("status.loading")} {loadedCount}/20
            {:else if errorMsg}
              <span class="err">{$t("status.error")}: {errorMsg}</span>
            {/if}
          </div>
        {/if}
      </div>
      <button
        class="fav glass-adapt"
        class:on={$favourites.includes(meta.url)}
        on:click={toggleFavourite}
        aria-label="Избранное"
      >
        <Icon name={$favourites.includes(meta.url) ? "heart-filled" : "heart"} size={16} />
      </button>
    {/if}
  </header>

  <div class="rack-wrap">
    <EqRack
      values={$bands}
      labels={meta?.labels ?? new Array(10).fill("")}
      compensation={compensation}
      muted={mutedBands}
      on:change={(e) => setBand(e.detail.index, e.detail.value)}
      on:mute={(e) => toggleMute(e.detail.index, e.detail.muted)}
    />
  </div>

  <div class="controls">
    <ControlBar
      {playing}
      {loading}
      animation={animEnabled}
      {timerActive}
      {bellActive}
      {activePanel}
      volume={masterVol}
      on:action={(e) => {
        if (e.detail === "play") togglePlay();
        else if (e.detail === "reset") reset();
        else if (e.detail === "animation") toggleAnim();
        else if (e.detail === "timer") openTimer();
        else if (e.detail === "bell") openBell();
        else if (e.detail === "slidersUp") adjustSliders(0.05);
        else if (e.detail === "slidersDown") adjustSliders(-0.05);
      }}
      on:volume={(e) => setVolume(e.detail)}
      on:panel={(e) => { activePanel = activePanel === e.detail ? null : e.detail; }}
    />
  </div>

  <Sheet
    open={activePanel !== null}
    side="bottom"
    size={360}
    on:close={() => (activePanel = null)}
  >
    {#if activePanel === "presets" && meta}
      <PresetPanel {meta} currentValues={$bands} on:apply={(e) => applyPreset(e.detail)} />
    {:else if activePanel === "stereo"}
      <StereoPanel
        value={stereoWidth}
        on:change={(e) => {
          stereoWidth = e.detail;
          engine?.setStereoWidth(stereoWidth);
        }}
      />
    {:else if activePanel === "tape"}
      <TapePanel
        speed={tapeSpeed}
        {semitones}
        {remixActive}
        on:speed={(e) => {
          tapeSpeed = e.detail;
          engine?.setTapeSpeed(tapeSpeed);
        }}
        on:transpose={(e) => {
          semitones = e.detail;
          engine?.setTransposeSemitones(semitones);
          // Manual transpose overrides the random mix \u2014 the per-band
          // factors are uniform again, so the Reset state is gone.
          remixActive = false;
        }}
        on:remix={() => {
          engine?.remixPitches();
          remixActive = true;
        }}
        on:resetTape={() => {
          tapeSpeed = 1;
          semitones = 0;
          remixActive = false;
          engine?.resetPlaybackState();
        }}
      />
    {:else if activePanel === "animation"}
      <AnimationPanel
        enabled={animEnabled}
        mode={animMode}
        speed={animSpeed}
        on:enable={(e) => {
          animEnabled = e.detail;
          applyAnim();
        }}
        on:mode={(e) => {
          animMode = e.detail;
          updateAnimConfig();
        }}
        on:speed={(e) => {
          animSpeed = e.detail;
          updateAnimConfig();
        }}
      />
    {:else if activePanel === "save" && meta}
      <SavePanel
        {meta}
        values={$bands}
        {tapeSpeed}
        animation={{ enabled: animEnabled, mode: animMode, speed: animSpeed }}
        on:load={(e) => dispatch("open", e.detail)}
      />
    {:else if activePanel === "ieq"}
      <IeqPanel />
    {/if}
  </Sheet>

  <TimerDialog
    open={timerOpen}
    on:cancel={() => (timerOpen = false)}
    on:start={(e) => startTimer(e.detail)}
  />
  <BellDialog
    open={bellOpen}
    on:cancel={() => (bellOpen = false)}
    on:start={(e) => startBell(e.detail)}
  />
</div>

<style>
  .player {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: var(--page-max-width);
    margin-inline: auto;
    height: 100%;
    padding: 12px 18px 18px;
    gap: 14px;
    position: relative;
  }
  .top {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    min-height: 40px;
  }
  /* Adaptive pill: frosted glass whose children auto-invert against the
     backdrop via .glass-adapt. No drop shadow, no hard scrim. */
  .title-block {
    flex: 0 0 auto;
    margin: 0 auto;
    padding: 6px 16px;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    max-width: min(60vw, 520px);
  }
  .title {
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.005em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 100%;
  }
  .status {
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
  }
  .err {
    color: #ff6e7a;
  }
  .fav {
    position: absolute;
    right: 0;
    top: 50%;
    transform: translateY(-50%);
    appearance: none;
    width: 34px;
    height: 34px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.3s var(--spring-soft);
  }
  .fav:hover {
    transform: translateY(-50%) scale(1.08);
  }
  .fav.on {
    /* Accent only when toggled on; lives inside glass-adapt so the
       icon colour is shown via difference blend against backdrop. */
    color: #ff6577;
  }
  .rack-wrap {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: stretch;
    justify-content: center;
  }
  .controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding-bottom: 6px;
  }
</style>
