"use client";

import { useEffect, useId, useRef, useState } from "react";
import { GLOSSARY, type Term } from "@/lib/i18n/glossary";
import { copy, useLang } from "@/lib/i18n/lang";
import styles from "./Hint.module.css";

const T = copy(
  { what: (w: string) => `What is “${w}”?`, close: "Close" },
  { what: (w: string) => `Что такое «${w}»?`, close: "Закрыть" },
  { what: (w: string) => `«${w}» деген не?`, close: "Жабу" },
);

/** A small "?" button next to an unfamiliar word; opens a one-sentence explanation. Escape or a click outside closes it. */
export function Hint({ term }: { term: Term }) {
  const lang = useLang();
  const g = GLOSSARY[lang][term];
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={box} className={styles.wrap}>
      <button
        ref={btn}
        type="button"
        className={styles.q}
        aria-expanded={open}
        aria-controls={id}
        aria-label={T[lang].what(g.word)}
        onClick={(e) => {
          // Inside a <summary> the click would also open or close the card.
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        ?
      </button>
      {open && (
        <span id={id} role="note" className={styles.pop}>
          <strong>{g.word}.</strong> {g.text}
        </span>
      )}
    </span>
  );
}
