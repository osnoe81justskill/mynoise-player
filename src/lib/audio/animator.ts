/**
 * Slider animator — replicates myNoise's Soft/Hard/Solo/Duo/Trio/Quad
 * modes. Picks targets on an interval and interpolates each band's level
 * toward them, giving the soundscape a living, evolving quality.
 */

export type AnimMode = "soft" | "hard" | "solo" | "duo" | "trio" | "quad";

export interface AnimatorInit {
  /** Called with the new target level for a band (0..1). */
  setLevel: (band: number, value: number) => void;
  /** Returns the current level of a band. */
  getLevel: (band: number) => number;
}

export interface AnimatorConfig {
  mode: AnimMode;
  /** 0.1 (glacially slow) .. 20 (frenetic). Controls pick-new-target
   *  frequency and per-frame smoothing. Floating-point so the numeric
   *  input in the UI can hit any value precisely. */
  speed: number;
  /** 10 floats: lower bound profile. */
  low: number[];
  /** 10 floats: upper bound profile. */
  high: number[];
  /** Bands that are switched off. They stay at 0 and are never chosen
   *  as an "active" target in Solo/Duo/Trio/Quad modes. */
  muted?: boolean[];
}

export class SliderAnimator {
  private timer: number | null = null;
  private running = false;
  private targets: number[] = new Array(10).fill(0);
  private cfg: AnimatorConfig = {
    mode: "soft",
    speed: 2,
    low: new Array(10).fill(0),
    high: new Array(10).fill(0.5),
    muted: new Array(10).fill(false),
  };
  private readonly setLevel: AnimatorInit["setLevel"];
  private readonly getLevel: AnimatorInit["getLevel"];

  constructor(init: AnimatorInit) {
    this.setLevel = init.setLevel;
    this.getLevel = init.getLevel;
  }

  start(cfg: Partial<AnimatorConfig> = {}): void {
    this.cfg = { ...this.cfg, ...cfg };
    this.running = true;
    for (let i = 0; i < 10; i++) this.targets[i] = this.getLevel(i);
    this.pickNewTargets();
    this.stepLoop();
  }

  update(cfg: Partial<AnimatorConfig>): void {
    this.cfg = { ...this.cfg, ...cfg };
  }

  stop(): void {
    this.running = false;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private baseIntervalMs(): number {
    // Speed is a floating-point dial in [0.1 .. 20].
    // At ×1 a full target-change cycle lands around ~11 minutes
    // (900 000 / 1.35 ≈ 666 s) — genuinely meditative, drifting so
    // slowly the listener forgets the bars are moving at all. The
    // exponential 1.35-base curve keeps myNoise's feel; the extra
    // 10× absolute stretch vs v0.2.1 is what the user asked for.
    const s = clamp(this.cfg.speed, 0.1, 20);
    return 900000 / Math.pow(1.35, s);
  }

  private pickNewTargets(): void {
    const n = 10;
    const { mode, low, high, muted } = this.cfg;
    const mut = muted ?? new Array(n).fill(false);
    const maxOnes =
      mode === "solo" ? 1 : mode === "duo" ? 2 : mode === "trio" ? 3 : mode === "quad" ? 4 : n;

    // First, sample per-band target within [low, high].
    const sampled: number[] = new Array(n);
    for (let i = 0; i < n; i++) {
      const lo = clamp(low[i] ?? 0, 0, 1);
      const hi = clamp(high[i] ?? 0.5, 0, 1);
      sampled[i] = lo + Math.random() * Math.max(0, hi - lo);
    }

    // Hard mode flips bands to their extreme.
    if (mode === "hard") {
      for (let i = 0; i < n; i++) {
        sampled[i] = Math.random() < 0.5 ? low[i] ?? 0 : high[i] ?? 0.5;
      }
    }

    // Solo/Duo/Trio/Quad: at most N bands at high, others at low — pulled
    // from the set of *non-muted* bands only.
    if (maxOnes < n) {
      const available = [...Array(n).keys()].filter((i) => !mut[i]);
      const order = available.sort(() => Math.random() - 0.5);
      const active = new Set(order.slice(0, Math.min(maxOnes, order.length)));
      for (let i = 0; i < n; i++) {
        sampled[i] = active.has(i) ? high[i] ?? 0.5 : low[i] ?? 0;
      }
    }

    // Muted bands are pinned to 0.
    for (let i = 0; i < n; i++) {
      this.targets[i] = mut[i] ? 0 : clamp(sampled[i], 0, 1);
    }
  }

  private stepLoop(): void {
    if (!this.running) return;

    // Ease toward targets with a smoothing factor dependent on speed.
    // Tenth-sized vs v0.2.1 — at ×1 a bar takes ~40 s to traverse its
    // full range, which matches the 11-minute retarget cadence.
    const k = 0.0004 * clamp(this.cfg.speed, 0.1, 20);
    const mut = this.cfg.muted ?? new Array(10).fill(false);
    for (let i = 0; i < 10; i++) {
      if (mut[i]) {
        // Muted band: snap to 0 without any gradual glide.
        if (this.getLevel(i) !== 0) this.setLevel(i, 0);
        continue;
      }
      const cur = this.getLevel(i);
      const next = cur + (this.targets[i] - cur) * k;
      this.setLevel(i, next);
    }

    // Occasionally pick new targets. Probability scales with the
    // (now 2.5× longer) base interval.
    const stepMs = 50;
    const retargetProb = stepMs / this.baseIntervalMs();
    if (Math.random() < retargetProb) this.pickNewTargets();

    this.timer = window.setTimeout(() => this.stepLoop(), stepMs);
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
