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
  /** 1 (slow) .. 8 (fast). Controls pick-new-target frequency. */
  speed: number;
  /** 10 floats: lower bound profile. */
  low: number[];
  /** 10 floats: upper bound profile. */
  high: number[];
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
    // Speed 1..8 → 12s..1.5s between target changes.
    const s = clamp(this.cfg.speed, 1, 8);
    return 12000 / Math.pow(1.35, s);
  }

  private pickNewTargets(): void {
    const n = 10;
    const { mode, low, high } = this.cfg;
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

    // Solo/Duo/Trio/Quad: at most N bands at high, others at low.
    if (maxOnes < n) {
      const order = [...Array(n).keys()].sort(() => Math.random() - 0.5);
      const active = new Set(order.slice(0, maxOnes));
      for (let i = 0; i < n; i++) {
        sampled[i] = active.has(i) ? high[i] ?? 0.5 : low[i] ?? 0;
      }
    }

    for (let i = 0; i < n; i++) this.targets[i] = clamp(sampled[i], 0, 1);
  }

  private stepLoop(): void {
    if (!this.running) return;

    // Ease toward targets with a smoothing factor dependent on speed.
    const k = 0.025 * this.cfg.speed;
    for (let i = 0; i < 10; i++) {
      const cur = this.getLevel(i);
      const next = cur + (this.targets[i] - cur) * k;
      this.setLevel(i, next);
    }

    // Every "beat" pick new targets.
    if (Math.random() < 0.04) this.pickNewTargets();

    this.timer = window.setTimeout(() => this.stepLoop(), 50);
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
