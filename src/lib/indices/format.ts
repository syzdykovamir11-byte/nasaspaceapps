import type { SeasonWindow } from "./season";
import { dayMonth, type Lang } from "@/lib/i18n/format";

/** "1 Apr – 30 Sep" (or "1 апреля – 30 сентября") from the season window. Non-breaking spaces keep each date whole. */
export function formatWindow(win: SeasonWindow, lang: Lang = "en"): string {
  const a = dayMonth(lang, new Date(Date.UTC(2001, win.startMonth - 1, win.startDay)));
  const b = dayMonth(lang, new Date(Date.UTC(2001, win.endMonth - 1, win.endDay)));
  const nb = (d: string) => d.replace(/ /g, " ");
  return `${nb(a)} – ${nb(b)}`;
}
