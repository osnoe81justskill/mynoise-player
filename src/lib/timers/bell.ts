/**
 * Meditation bell. Two modes:
 *   - random interval: `5-15` → chime at a random gap each cycle
 *   - pomodoro: `25+5` → chime after 25 min work, 5 min rest, repeat
 */

export type BellMode = "random" | "pomodoro";

export interface BellInit {
  onChime: (label: string) => void;
}

export class MeditationBell {
  private handle: number | null = null;
  private running = false;

  constructor(private readonly init: BellInit) {}

  random(minMin: number, maxMin: number): void {
    this.cancel();
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      const min = Math.min(minMin, maxMin);
      const max = Math.max(minMin, maxMin);
      const ms = (min + Math.random() * (max - min)) * 60_000;
      this.handle = window.setTimeout(() => {
        if (!this.running) return;
        this.init.onChime("bell");
        loop();
      }, ms);
    };
    loop();
  }

  pomodoro(workMin: number, restMin: number): void {
    this.cancel();
    this.running = true;
    let phase: "work" | "rest" = "work";
    const loop = () => {
      if (!this.running) return;
      const ms = (phase === "work" ? workMin : restMin) * 60_000;
      this.handle = window.setTimeout(() => {
        if (!this.running) return;
        this.init.onChime(phase === "work" ? "rest" : "work");
        phase = phase === "work" ? "rest" : "work";
        loop();
      }, ms);
    };
    loop();
  }

  cancel(): void {
    this.running = false;
    if (this.handle !== null) {
      clearTimeout(this.handle);
      this.handle = null;
    }
  }
}
