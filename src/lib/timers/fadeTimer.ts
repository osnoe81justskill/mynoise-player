/**
 * Fade Timer — gently ramps master volume to zero after N minutes, then
 * stops playback. Used for sleep timers and smooth alarm fade-outs.
 */

export interface FadeTimerInit {
  onTick: (secondsLeft: number) => void;
  onFadeOut: (remainingSec: number) => void;
  onFinish: () => void;
}

export class FadeTimer {
  private startedAt = 0;
  private totalSec = 0;
  private fadeDurationSec = 60; // final fade ramp
  private handle: number | null = null;
  private running = false;

  constructor(private readonly init: FadeTimerInit) {}

  /** Schedule a fade-out after `minutes`. 0 cancels. */
  set(minutes: number, fadeDurationSec = 60): void {
    this.cancel();
    if (minutes <= 0) return;
    this.totalSec = minutes * 60;
    this.fadeDurationSec = Math.min(fadeDurationSec, this.totalSec);
    this.startedAt = performance.now();
    this.running = true;
    this.tick();
  }

  cancel(): void {
    this.running = false;
    if (this.handle !== null) {
      clearTimeout(this.handle);
      this.handle = null;
    }
  }

  remainingSec(): number {
    if (!this.running) return 0;
    return Math.max(0, this.totalSec - (performance.now() - this.startedAt) / 1000);
  }

  private tick(): void {
    if (!this.running) return;
    const left = this.remainingSec();
    this.init.onTick(left);

    if (left <= this.fadeDurationSec) {
      this.init.onFadeOut(left);
    }
    if (left <= 0) {
      this.running = false;
      this.init.onFinish();
      return;
    }
    this.handle = window.setTimeout(() => this.tick(), 250);
  }
}
