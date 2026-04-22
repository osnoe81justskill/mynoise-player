/**
 * Keyboard shortcuts — the myNoise hotkey set implemented via Mousetrap.
 * Used by Player.svelte.
 */

import Mousetrap from "mousetrap";

export interface ShortcutHandlers {
  play: () => void;
  reset: () => void;
  slidersUp: () => void;
  slidersDown: () => void;
  whiteNoise: () => void;
  pinkNoise: () => void;
  brownNoise: () => void;
  zero: () => void;
  toggleAnim: () => void;
  cycleAnimMode: () => void;
  cycleAnimSpeed: () => void;
  openTimer: () => void;
  resetTimer: () => void;
  openBell: () => void;
  pomodoro: () => void;
  help: () => void;
  openMini: () => void;
  openLibrary: () => void;
  openSettings: () => void;
  stackAdd: (n: number) => void;
  stackClear: () => void;
  stackCommit: () => void;
}

export function bindShortcuts(h: ShortcutHandlers): () => void {
  const mt = new Mousetrap();

  mt.bind(["p", "space"], (e) => {
    e.preventDefault();
    h.play();
  });
  mt.bind("r", () => h.reset());
  mt.bind("k", () => h.slidersUp());
  mt.bind("j", () => h.slidersDown());
  mt.bind("w", () => h.whiteNoise());
  mt.bind("n", () => h.pinkNoise());
  mt.bind("b", () => h.brownNoise());
  mt.bind("z", () => h.zero());
  mt.bind("a", () => h.toggleAnim());
  mt.bind("d", () => h.cycleAnimMode());
  mt.bind("s", () => h.cycleAnimSpeed());
  mt.bind("t", () => h.openTimer());
  mt.bind("shift+t", () => h.resetTimer());
  mt.bind("l", () => h.openBell());
  mt.bind("o", () => h.pomodoro());
  mt.bind("h", () => h.help());
  mt.bind("m", () => h.openMini());
  mt.bind(",", () => h.openSettings());
  mt.bind("g", () => h.openLibrary());

  for (let i = 0; i < 10; i++) {
    mt.bind(String(i), () => h.stackAdd(i));
  }
  mt.bind("shift+c", () => h.stackCommit());
  mt.bind("x c", () => h.stackClear());

  return () => mt.reset();
}
