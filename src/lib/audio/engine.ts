/**
 * Web Audio engine — a 1-to-1 re-implementation of myNoise's scheduler.
 *
 * Each generator has 10 bands, and each band has two decoded AudioBuffers
 * (A and B). The scheduler plays them alternately, offset by half the
 * buffer duration, giving a seamless non-repetitive loop. This mirrors
 * exactly what `nextA[] / nextB[] / interval[] / stretch[]` do on the
 * original site.
 */

import type { AudioStemUrls, GeneratorMeta } from "$lib/mynoise/parser";

export type StereoWidth = "mono" | "narrow" | "normal" | "wide";
const WIDTH_TO_PAN: Record<StereoWidth, number> = {
  mono: 0,
  narrow: 0.35,
  normal: 0.7,
  wide: 1.0,
};

export type EngineEventMap = {
  "load:progress": { loaded: number; total: number };
  "load:done": void;
  "load:error": string;
  "state": EngineState;
};
export type EngineState = "idle" | "loading" | "paused" | "playing";

export interface EngineInit {
  /** Injected fetcher for stem bytes. In Tauri we use the Rust command. */
  fetchBytes: (url: string) => Promise<ArrayBuffer>;
  /** Optional decoded-buffer provider. If present, `load()` uses this
      (so the buffer cache can return already-decoded stems instantly)
      instead of calling `fetchBytes` + `decodeAudioData`. */
  loadAudioBuffer?: (url: string, ctx: AudioContext) => Promise<AudioBuffer>;
}

export class NoiseEngine extends EventTarget {
  readonly ctx: AudioContext;
  private master: GainNode;
  private stereoMid: GainNode;
  private stereoSide: ChannelSplitterNode | null = null;
  // Per-band nodes
  private bandGains: GainNode[] = [];
  private bandPanners: StereoPannerNode[] = [];
  // Per-band buffers [A, B]
  private buffers: Array<[AudioBuffer | null, AudioBuffer | null]> = [];
  // Active sources (re-created each schedule)
  private currentA: (AudioBufferSourceNode | null)[] = [];
  private currentB: (AudioBufferSourceNode | null)[] = [];
  // Scheduler state
  private nextA: number[] = new Array(10).fill(0);
  private nextB: number[] = new Array(10).fill(0);
  private interval: number[] = new Array(10).fill(0);
  private stretch: number[] = new Array(10).fill(1.6);
  private playbackFactor: number[] = new Array(10).fill(1);
  private levels: number[] = new Array(10).fill(0.3);
  private tapeSpeed = 1;
  private stereoWidth: StereoWidth = "normal";
  private running = false;
  private schedulerHandle: number | null = null;
  private readonly SCHEDULE_LOOKAHEAD = 0.4; // sec
  private readonly SCHEDULE_INTERVAL_MS = 90;

  private fetchBytes: EngineInit["fetchBytes"];
  private loadAudioBuffer: EngineInit["loadAudioBuffer"];
  private _state: EngineState = "idle";

  constructor(init: EngineInit) {
    super();
    this.fetchBytes = init.fetchBytes;
    this.loadAudioBuffer = init.loadAudioBuffer;
    // Start suspended — unlocked by user gesture before playback.
    this.ctx = new AudioContext({ latencyHint: "interactive" });
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.stereoMid = this.ctx.createGain();
    this.stereoMid.connect(this.master);
    this.master.connect(this.ctx.destination);

    for (let i = 0; i < 10; i++) {
      const g = this.ctx.createGain();
      g.gain.value = 0;
      const p = this.ctx.createStereoPanner();
      p.pan.value = 0;
      g.connect(p);
      p.connect(this.stereoMid);
      this.bandGains.push(g);
      this.bandPanners.push(p);
      this.buffers.push([null, null]);
      this.currentA.push(null);
      this.currentB.push(null);
    }
  }

  get state(): EngineState {
    return this._state;
  }

  private setState(s: EngineState): void {
    if (this._state === s) return;
    this._state = s;
    this.dispatchEvent(new CustomEvent("state", { detail: s }));
  }

  /** Resume the underlying AudioContext (requires a user gesture on all
      browsers except Tauri on Windows, but we call this on any `play` anyway). */
  async unlock(): Promise<void> {
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
  }

  /** Reset audio-shaping state (tape speed, pitch, stereo). Called
   *  implicitly from `load` so that carrying the engine singleton across
   *  generators never leaks playback-rate / panning from a previous
   *  soundscape. Callers can also invoke this directly. */
  resetPlaybackState(): void {
    this.tapeSpeed = 1;
    this.playbackFactor = new Array(10).fill(1);
    this.setStereoWidth("normal");
    this.applyPlaybackFactorsToRunning();
  }

  /** Load a generator: fetch 20 stems, decode, and stash in buffers. */
  async load(meta: GeneratorMeta, urls: AudioStemUrls): Promise<void> {
    this.setState("loading");
    this.stop();
    this.resetPlaybackState();
    this.stretch = meta.stretch.slice();

    const total = 20;
    let loaded = 0;

    const decodeOne = async (url: string): Promise<AudioBuffer> => {
      if (this.loadAudioBuffer) return this.loadAudioBuffer(url, this.ctx);
      const bytes = await this.fetchBytes(url);
      // Web Audio decodes its own copy; buffer is detached so use slice.
      return await this.ctx.decodeAudioData(bytes.slice(0));
    };

    try {
      await Promise.all(
        urls.stems.map(async (pair, i) => {
          const [a, b] = await Promise.all([decodeOne(pair.a), decodeOne(pair.b)]);
          this.buffers[i] = [a, b];
          loaded += 2;
          this.dispatchEvent(
            new CustomEvent("load:progress", { detail: { loaded, total } }),
          );
        }),
      );
      this.dispatchEvent(new CustomEvent("load:done"));
      this.setState("paused");
    } catch (err) {
      this.dispatchEvent(
        new CustomEvent("load:error", {
          detail: err instanceof Error ? err.message : String(err),
        }),
      );
      this.setState("idle");
      throw err;
    }
  }

  play(): void {
    if (this._state === "loading" || this._state === "idle") return;
    this.running = true;
    const now = this.ctx.currentTime + 0.05;

    for (let i = 0; i < 10; i++) {
      const [a, b] = this.buffers[i];
      if (!a || !b) continue;
      // Reset active sources.
      this.stopSource(this.currentA[i]);
      this.stopSource(this.currentB[i]);
      this.currentA[i] = null;
      this.currentB[i] = null;

      // Looping (stretch=0) tracks just loop the A stem at the band gain.
      if (this.stretch[i] === 0) {
        const s = this.ctx.createBufferSource();
        s.buffer = a;
        s.loop = true;
        s.playbackRate.value = this.playbackFactor[i] * this.tapeSpeed;
        s.connect(this.bandGains[i]);
        s.start(now);
        this.currentA[i] = s;
        continue;
      }

      // Otherwise schedule A at `now` and B half a cycle later.
      const factor = this.playbackFactor[i] * this.tapeSpeed;
      const durA = a.duration / factor;
      const durB = b.duration / factor;
      this.interval[i] = ((durA + durB) / 2) * this.stretch[i];
      this.nextA[i] = now;
      this.nextB[i] = now + durA * 0.5 * this.stretch[i];
    }

    this.startScheduler();
    this.setState("playing");
  }

  pause(): void {
    this.running = false;
    this.stopScheduler();
    for (let i = 0; i < 10; i++) {
      this.stopSource(this.currentA[i]);
      this.stopSource(this.currentB[i]);
      this.currentA[i] = null;
      this.currentB[i] = null;
    }
    this.setState(this._state === "idle" ? "idle" : "paused");
  }

  stop(): void {
    this.pause();
  }

  destroy(): void {
    this.pause();
    this.ctx.close().catch(() => {});
  }

  setLevel(band: number, value: number): void {
    value = clamp(value, 0, 1);
    this.levels[band] = value;
    const g = this.bandGains[band];
    // Perceptual gain: x^2 so sliders feel linear.
    g.gain.setTargetAtTime(value * value, this.ctx.currentTime, 0.025);
  }

  getLevel(band: number): number {
    return this.levels[band];
  }

  setMasterVolume(v: number): void {
    this.master.gain.setTargetAtTime(clamp(v, 0, 1), this.ctx.currentTime, 0.025);
  }

  setStereoWidth(w: StereoWidth): void {
    this.stereoWidth = w;
    const pan = WIDTH_TO_PAN[w];
    // Re-distribute band pans: alternate left/right around the center.
    for (let i = 0; i < 10; i++) {
      const sign = i % 2 === 0 ? -1 : 1;
      const magnitude = w === "wide" ? pan : pan * (1 - 0.05 * (5 - Math.abs(i - 4.5)));
      this.bandPanners[i].pan.setTargetAtTime(
        sign * magnitude,
        this.ctx.currentTime,
        0.05,
      );
    }
  }

  /** Set the global tape speed factor (0.25..4). */
  setTapeSpeed(factor: number): void {
    factor = clamp(factor, 0.25, 4);
    this.tapeSpeed = factor;
    // Update running sources & recompute intervals.
    for (let i = 0; i < 10; i++) {
      const total = this.playbackFactor[i] * factor;
      this.currentA[i]?.playbackRate.setTargetAtTime(total, this.ctx.currentTime, 0.05);
      this.currentB[i]?.playbackRate.setTargetAtTime(total, this.ctx.currentTime, 0.05);
      const [a, b] = this.buffers[i];
      if (a && b && this.stretch[i] !== 0) {
        const durA = a.duration / total;
        const durB = b.duration / total;
        this.interval[i] = ((durA + durB) / 2) * this.stretch[i];
      }
    }
  }

  /** Set transpose in semitones for all bands (musical generators). */
  setTransposeSemitones(n: number): void {
    const factor = Math.pow(2, n / 12);
    for (let i = 0; i < 10; i++) this.playbackFactor[i] = factor;
    this.applyPlaybackFactorsToRunning();
  }

  /** Randomize per-band pitch factors — "Alternate/Remix" button. */
  remixPitches(): void {
    const table = [0.5, 0.5, 0.5, 0.707, 1.0, 1.0, 1.0, 1.414, 2.0];
    for (let i = 0; i < 10; i++) {
      this.playbackFactor[i] = table[Math.floor(Math.random() * table.length)];
    }
    this.applyPlaybackFactorsToRunning();
  }

  private applyPlaybackFactorsToRunning(): void {
    for (let i = 0; i < 10; i++) {
      const total = this.playbackFactor[i] * this.tapeSpeed;
      this.currentA[i]?.playbackRate.setTargetAtTime(total, this.ctx.currentTime, 0.05);
      this.currentB[i]?.playbackRate.setTargetAtTime(total, this.ctx.currentTime, 0.05);
      const [a, b] = this.buffers[i];
      if (a && b && this.stretch[i] !== 0) {
        const durA = a.duration / total;
        const durB = b.duration / total;
        this.interval[i] = ((durA + durB) / 2) * this.stretch[i];
      }
    }
  }

  private startScheduler(): void {
    if (this.schedulerHandle !== null) return;
    const tick = () => {
      if (!this.running) return;
      this.scheduleBandsAhead();
      this.schedulerHandle = window.setTimeout(tick, this.SCHEDULE_INTERVAL_MS);
    };
    this.schedulerHandle = window.setTimeout(tick, 0);
  }

  private stopScheduler(): void {
    if (this.schedulerHandle !== null) {
      clearTimeout(this.schedulerHandle);
      this.schedulerHandle = null;
    }
  }

  private scheduleBandsAhead(): void {
    const now = this.ctx.currentTime;
    for (let i = 0; i < 10; i++) {
      if (this.stretch[i] === 0) continue; // looping stems don't need scheduling
      const [a, b] = this.buffers[i];
      if (!a || !b) continue;
      while (this.nextA[i] < now + this.SCHEDULE_LOOKAHEAD) {
        this.fireA(i, Math.max(this.nextA[i], now));
        this.nextA[i] += this.interval[i];
      }
      while (this.nextB[i] < now + this.SCHEDULE_LOOKAHEAD) {
        this.fireB(i, Math.max(this.nextB[i], now));
        this.nextB[i] += this.interval[i];
      }
    }
  }

  private fireA(i: number, at: number): void {
    const buf = this.buffers[i][0];
    if (!buf) return;
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = this.playbackFactor[i] * this.tapeSpeed;
    s.connect(this.bandGains[i]);
    s.start(at);
    this.currentA[i] = s;
  }

  private fireB(i: number, at: number): void {
    const buf = this.buffers[i][1];
    if (!buf) return;
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = this.playbackFactor[i] * this.tapeSpeed;
    s.connect(this.bandGains[i]);
    s.start(at);
    this.currentB[i] = s;
  }

  private stopSource(s: AudioBufferSourceNode | null): void {
    if (!s) return;
    try {
      s.stop();
    } catch {
      /* noop */
    }
    try {
      s.disconnect();
    } catch {
      /* noop */
    }
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Compute the length of the interval between two consecutive A (or B)
    scheduling events, given buffer durations and scheduler params. Exposed
    for unit-testing the math. */
export function computeInterval(
  durA: number,
  durB: number,
  stretch: number,
  playbackFactor: number,
): number {
  return ((durA / playbackFactor + durB / playbackFactor) / 2) * stretch;
}
