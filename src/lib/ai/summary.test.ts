import { describe, expect, it } from "vitest";
import { buildFixedParts, checkSummary, joinDigitGroups, type SummaryFacts } from "./summary";
import { daysWord, plural } from "@/lib/i18n/format";

const facts: SummaryFacts = {
  language: "en",
  place: "Near Kostanay",
  weatherPeriod: "1981–2025",
  farmerPriority: "Improve soil",
  options: [
    {
      title: "Add a legume",
      cropsByYear: ["Spring wheat", "Field pea", "Fallow"],
      change: "Year 2: Spring wheat replaced by Field pea",
      yearsEveryCropFitsBetweenFrosts: "41 of 45 years, limited by Spring wheat",
      changedCropFit: "Field pea 45 of 45 years, Spring wheat 41 of 45 years",
      faoWaterNeedVsCurrent: "less",
      faoWaterNeedRanges: ["Field pea 350-500 mm", "Spring wheat 450-650 mm"],
      includesNitrogenFixingLegume: true,
      unknowns: [],
      plain: { whatChanges: "In year 2, field pea goes in instead of spring wheat.", frost: null, water: null, nitrogen: null },
    },
  ],
  ...buildFixedParts(),
};

describe("checkSummary", () => {
  it("passes a summary that only reuses numbers and sources from the facts", () => {
    expect(checkSummary("- Add a legume: fits in 41 of 45 years [NASA POWER]. Field pea needs 350-500 mm [C1].", facts)).toEqual([]);
  });
  it("accepts several known sources in one bracket", () => {
    expect(checkSummary("Water values [C1, C3; NASA POWER].", facts)).toEqual([]);
  });
  it("rejects a new number", () => {
    expect(checkSummary("- Add a legume: yield up 15%.", facts)[0]).toMatch(/numbers not in the facts: 15/);
  });
  it("rejects an unknown source and a link", () => {
    const p = checkSummary("See [Wikipedia] and https://example.com", facts);
    expect(p.join(" ")).toMatch(/web link/);
    expect(p.join(" ")).toMatch(/unknown sources: Wikipedia/);
  });
  it("rejects an empty answer", () => {
    expect(checkSummary("  ", facts)).toContain("empty");
  });
});

describe("Russian summaries", () => {
  it("joins digit groups written with a space, so 1 000 counts as 1000", () => {
    expect(joinDigitGroups("600-1 000 мм")).toBe("600-1000 мм");
    expect(joinDigitGroups("41 из 45 лет")).toBe("41 из 45 лет");
  });
  it("accepts a Russian line that reuses the facts' numbers and tags", () => {
    const ru: SummaryFacts = { ...facts, language: "ru", ...buildFixedParts("ru") };
    expect(checkSummary("- Добавить бобовую: подходит в 41 из 45 лет [NASA POWER]. Горох: 350-500 мм [C1].", ru)).toEqual([]);
  });
  it("keeps the source tags the same in both languages", () => {
    expect(buildFixedParts("ru").sources).toEqual(buildFixedParts("en").sources);
  });
});

describe("plural", () => {
  it("picks Russian forms by the last digits", () => {
    expect([1, 2, 5, 11, 21, 22, 25].map((n) => daysWord("ru", n))).toEqual(["день", "дня", "дней", "дней", "день", "дня", "дней"]);
    expect(plural("en", 1, ["year", "years"])).toBe("year");
    expect(plural("en", 2, ["year", "years"])).toBe("years");
  });
});
