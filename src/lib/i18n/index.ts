import { writable, derived, get } from "svelte/store";
import { en } from "./en";
import { ru } from "./ru";

export type Lang = "en" | "ru";

const STORE: Record<Lang, Record<string, string>> = { en, ru };

function detectLang(): Lang {
  try {
    const n = (navigator.language || "en").toLowerCase();
    if (n.startsWith("ru")) return "ru";
  } catch {
    /* ignore */
  }
  return "en";
}

export const lang = writable<Lang>(detectLang());

export const t = derived(lang, ($lang) => {
  return (key: string, fallback?: string) => STORE[$lang][key] ?? fallback ?? key;
});

export function setLang(l: Lang): void {
  lang.set(l);
}

export function currentLang(): Lang {
  return get(lang);
}
