"use client";

import { useSyncExternalStore } from "react";

import type { Lang } from "./format";

/** Interface language. English by default, Russian for a ru/kk browser (see boot.ts); a choice is remembered in this browser (same pattern as the theme). */
export type { Lang };

import { LANG_KEY } from "./boot";

export { LANG_KEY };
export const LANG_EVENT = "ft-langchange";


export function currentLang(): Lang {
  return typeof document !== "undefined" && document.documentElement.lang === "ru" ? "ru" : "en";
}

export function setLang(lang: Lang): void {
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Storage can be blocked (private mode); the language still applies for this visit.
  }
  window.dispatchEvent(new Event(LANG_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(LANG_EVENT, onChange);
  return () => window.removeEventListener(LANG_EVENT, onChange);
}

/** The current language; "en" on the server and during hydration, the saved choice right after. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, currentLang, () => "en" as Lang);
}

/** Copy for both languages; the Russian object must have exactly the English shape. */
export function copy<T>(en: T, ru: NoInfer<T>): Record<Lang, T> {
  return { en, ru };
}
