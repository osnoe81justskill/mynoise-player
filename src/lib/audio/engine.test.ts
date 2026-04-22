import { describe, it, expect } from "vitest";
import { computeInterval } from "./engine";

describe("audio scheduler math", () => {
  it("uses average duration scaled by stretch", () => {
    // 10s + 12s halved = 11, * 1.6 = 17.6
    expect(computeInterval(10, 12, 1.6, 1)).toBeCloseTo(17.6);
  });

  it("slows down when playbackFactor > 1 speeds playback (shorter interval)", () => {
    const slow = computeInterval(10, 12, 1.6, 0.5); // half-speed → 22 * 1.6 = 35.2
    const fast = computeInterval(10, 12, 1.6, 2); // double-speed → 5.5 * 1.6 = 8.8
    expect(slow).toBeGreaterThan(fast);
  });

  it("zero stretch yields zero interval (looped stem)", () => {
    expect(computeInterval(10, 10, 0, 1)).toBe(0);
  });
});
