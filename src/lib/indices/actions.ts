import type { ThreatId } from "./threats";

/**
 * What a farmer can do about each threat. Every line paraphrases a source that was opened and read in full
 * on 2026-11-14; the exact quoted words are kept in `quote` so the paraphrase can be checked.
 */
export type ActionSourceTag = "A1" | "A2";

export const ACTION_SOURCES: Record<ActionSourceTag, { title: string; url: string; read: string }> = {
  A1: {
    title: "FAO, Conservation Agriculture: Soil organic cover",
    url: "https://www.fao.org/conservation-agriculture/in-practice/soil-organic-cover/en",
    read: "2026-11-14",
  },
  A2: {
    title: "FAO, Frost Protection: fundamentals, practice and economics, Chapter 8: Appropriate technologies",
    url: "https://www.fao.org/4/y7223e/y7223e0e.htm",
    read: "2026-11-14",
  },
};

export interface SourcedLine {
  text: string;
  /** The same line in Russian, translated from `text` (not from the source). */
  textRu: string;
  source: ActionSourceTag;
  quote: string;
}

/*
 * dry.doNow[0] and soil.doNow[0] are the same line on purpose (same A1 quote, same text): ActionsNow shows it once
 * when both rows are worse than usual.
 */

export const ACTIONS: Record<ThreatId, { doNow: SourcedLine[]; askAgronomist: SourcedLine[] }> = {
  dry: {
    doNow: [
      {
        text: "Leave straw and stubble on the field so the soil stays covered. Then less moisture evaporates from the soil.",
        textRu: "Оставляйте солому и стерню на поле, чтобы почва была укрыта. Так из почвы испаряется меньше влаги.",
        source: "A1",
        quote: "inhibits the evaporation of soil moisture",
      },
      {
        text: "The better the soil is covered, the more rain soaks in instead of running off.",
        textRu: "Чем лучше почва укрыта, тем больше дождя впитывается в неё, а не стекает.",
        source: "A1",
        quote: "The percentage of rainwater that infiltrates the soil depends on the amount of soil cover provided.",
      },
    ],
    askAgronomist: [
      {
        text: "Cover crops between harvest and the next crop use the moisture left in the soil. Is that a good trade on your farm in dry years?",
        textRu: "Покровные культуры между уборкой и следующим посевом расходуют оставшуюся в почве влагу. Выгодно ли это в вашем хозяйстве в сухие годы?",
        source: "A1",
        quote: "Cover crops are grown during fallow periods, between harvest and planting of commercial crops",
      },
    ],
  },
  soil: {
    doNow: [
      {
        text: "Leave straw and stubble on the field so the soil stays covered. Then less moisture evaporates from the soil.",
        textRu: "Оставляйте солому и стерню на поле, чтобы почва была укрыта. Так из почвы испаряется меньше влаги.",
        source: "A1",
        quote: "inhibits the evaporation of soil moisture",
      },
    ],
    askAgronomist: [
      {
        text: "Cover crops between harvest and the next crop use the moisture left in the soil. Is that a good trade on your farm when the soil is dry?",
        textRu: "Покровные культуры между уборкой и следующим посевом расходуют оставшуюся в почве влагу. Выгодно ли это в вашем хозяйстве, когда почва сухая?",
        source: "A1",
        quote: "Cover crops are grown during fallow periods, between harvest and planting of commercial crops",
      },
    ],
  },
  frost: {
    doNow: [
      {
        text: "Sow annual crops after the chance of spring frost has dropped. The usual frost dates here are in the “Frost days” row above.",
        textRu: "Сейте однолетние культуры, когда риск весенних заморозков уже снизился. Обычные даты заморозков здесь — в строке «Дни с заморозком» выше.",
        source: "A2",
        quote: "planting annual crops after the probability of frost has diminished in the spring",
      },
      {
        text: "Choose frost-tolerant varieties.",
        textRu: "Выбирайте морозоустойчивые сорта.",
        source: "A2",
        quote: "selecting varieties that are frost tolerant",
      },
      {
        text: "Prefer higher ground (upper slopes) and remove obstacles that trap cold air.",
        textRu: "Выбирайте более высокие участки (верхние части склонов) и убирайте препятствия, в которых застаивается холодный воздух.",
        source: "A2",
        quote:
          "Site selection of frost-free sites (e.g. upper hill slopes are better). / Removing obstacles that cause ponding of cold air is usually also cost-effective.",
      },
    ],
    askAgronomist: [
      {
        text: "Which local varieties tolerate frost, and how late can you sow them and still harvest before autumn frost?",
        textRu: "Какие местные сорта переносят заморозки и как поздно их можно посеять, чтобы успеть убрать до осенних заморозков?",
        source: "A2",
        quote: "Late planting to avoid sensitive stages during frost periods",
      },
    ],
  },
};
