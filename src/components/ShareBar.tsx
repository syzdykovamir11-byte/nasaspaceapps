"use client";

import { useState } from "react";
import { copy, useLang } from "@/lib/i18n/lang";
import styles from "./ShareBar.module.css";

const T = copy(
  {
    title: "For your agronomist",
    lead: "One page: place, season, sowing dates, rotations, what the tool does not know, sources.",
    print: "Print or PDF",
    copyLink: "Copy link",
    copied: "Copied. Opens this place, season and rotation.",
    copyFailed: "Could not copy. Copy the link below.",
  },
  {
    title: "Для агронома",
    lead: "Одна страница: место, сезон, сроки сева, севооборот, чего инструмент не знает, источники.",
    print: "Печать или PDF",
    copyLink: "Копировать ссылку",
    copied: "Скопировано. Откроет это место, сезон и севооборот.",
    copyFailed: "Не скопировалось. Скопируйте ссылку ниже.",
  },
  {
    title: "Агрономға",
    lead: "Бір бет: орын, маусым, себу мерзімі, ауыспалы егіс, құрал не білмейді, дереккөздер.",
    print: "Басып шығару немесе PDF",
    copyLink: "Сілтемені көшіру",
    copied: "Көшірілді. Осы орынды, маусымды және ауыспалы егісті ашады.",
    copyFailed: "Көшірілмеді. Төмендегі сілтемені көшіріңіз.",
  },
);

/** Print the agronomist sheet (see PrintSheet) or copy a link that reopens this view. */
export function ShareBar({ url }: { url: string }) {
  const lang = useLang();
  const t = T[lang];
  // Remembers which link the last copy was for, so the message disappears as soon as the view (and its link) changes.
  const [last, setLast] = useState<{ url: string; ok: boolean } | null>(null);
  const state = last?.url === url ? (last.ok ? "copied" : "failed") : "idle";
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setLast({ url, ok: true });
    } catch {
      setLast({ url, ok: false });
    }
  }
  return (
    <section className={`${styles.bar} no-print`} aria-label={t.title}>
      <h3 className={styles.title}>{t.title}</h3>
      <p className={styles.lead}>{t.lead}</p>
      <div className={styles.buttons}>
        <button type="button" className={styles.button} onClick={() => window.print()}>
          {t.print}
        </button>
        <button type="button" className={styles.button} onClick={copyLink}>
          {t.copyLink}
        </button>
      </div>
      <p className={styles.status} role="status">
        {state === "copied" ? t.copied : state === "failed" ? t.copyFailed : ""}
      </p>
      {state === "failed" && <input className={styles.url} readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label={t.copyLink} />}
    </section>
  );
}
