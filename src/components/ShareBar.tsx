"use client";

import { useState } from "react";
import { copy, useLang } from "@/lib/i18n/lang";
import styles from "./ShareBar.module.css";

const T = copy(
  {
    title: "For your agronomist",
    lead: "One page for your agronomist: the place, the season, sowing dates, crop rotations, what this tool does not know, and the sources. Print it or send a link.",
    print: "Print or save as PDF",
    copyLink: "Copy link",
    copied: "Link copied. It opens this place, season and rotation.",
    copyFailed: "Could not copy. Select the link below and copy it.",
  },
  {
    title: "Для агронома",
    lead: "Одна страница для агронома: место, сезон, сроки сева, севооборот, чего этот инструмент не знает, и источники. Распечатайте или отправьте ссылку.",
    print: "Печать или PDF",
    copyLink: "Скопировать ссылку",
    copied: "Ссылка скопирована. Она открывает это место, сезон и севооборот.",
    copyFailed: "Не удалось скопировать. Выделите ссылку ниже и скопируйте её.",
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
