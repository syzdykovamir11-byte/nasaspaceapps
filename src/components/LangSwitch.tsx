"use client";

import { setLang, useLang, type Lang } from "@/lib/i18n/lang";
import styles from "./ThemeSwitch.module.css";

const OPTIONS: { value: Lang; label: string; name: string }[] = [
  { value: "en", label: "EN", name: "English" },
  { value: "ru", label: "RU", name: "Русский" },
];

/** EN | RU switch with the same clear-glass knob as the theme switch. */
export function LangSwitch() {
  const lang = useLang();
  return (
    <div role="radiogroup" aria-label={lang === "ru" ? "Язык" : "Language"} className={styles.track} data-on={lang === "ru" || undefined}>
      <span className={styles.knob} aria-hidden="true" />
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={lang === o.value}
          aria-label={o.name}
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
