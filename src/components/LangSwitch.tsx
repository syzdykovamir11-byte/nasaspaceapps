"use client";

import { setLang, useLang, type Lang } from "@/lib/i18n/lang";
import styles from "./ThemeSwitch.module.css";

const OPTIONS: { value: Lang; label: string; name: string }[] = [
  { value: "en", label: "EN", name: "English" },
  { value: "ru", label: "RU", name: "Русский" },
  { value: "kk", label: "KZ", name: "Қазақша" },
];

/** EN | RU | KZ switch with the same clear-glass knob as the theme switch. */
export function LangSwitch() {
  const lang = useLang();
  const index = OPTIONS.findIndex((o) => o.value === lang);
  return (
    <div
      role="radiogroup"
      aria-label={lang === "ru" ? "Язык" : lang === "kk" ? "Тіл" : "Language"}
      className={styles.track}
      data-three=""
      style={{ gridTemplateColumns: `repeat(${OPTIONS.length}, var(--knob))` }}
    >
      <span className={styles.knob} aria-hidden="true" style={{ transform: `translateX(calc(var(--knob) * ${index}))` }} />
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={lang === o.value}
          aria-label={`${o.label}, ${o.name}`}
          lang={o.value}
          className={`${styles.icon} ${styles.langOption}`}
          onClick={() => setLang(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
