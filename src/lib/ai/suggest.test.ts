import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildOptions } from "@/lib/crops/rotation";
import { frostFreeByYear } from "@/lib/crops/frost";
import type { PowerSeries } from "@/lib/power/types";
import { buildFacts, pickSuggestion } from "./summary";

const series = JSON.parse(readFileSync("public/data/kostanay.json", "utf8")) as PowerSeries;
const ffy = frostFreeByYear(series);

describe("advice line facts (team rule, chosen in code)", () => {
  it("soil priority points to an option that can add nitrogen", () => {
    const opts = buildOptions(["wheat", "wheat", "barley"], "soil", ffy, {});
    const i = pickSuggestion(opts, "soil");
    expect(i).not.toBeNull();
    expect(opts[i!]!.evaluation.legumes.length).toBeGreaterThan(0);
    const f = buildFacts(opts, "1981–2025", "Kostanay", "soil", "en", "kostanay");
    expect(f.suggestion?.option).toBe(f.options[i!]!.title);
    expect(f.suggestion?.reasons).toContain("can add nitrogen to the soil");
  });
  it("water priority only points to an option that needs less water", () => {
    const opts = buildOptions(["wheat", "wheat", "barley"], "water", ffy, {});
    const i = pickSuggestion(opts, "water");
    if (i !== null) expect(opts[i]!.water).toBe("less");
  });
  it("never suggests the current rotation", () => {
    for (const p of ["soil", "water"] as const) {
      const opts = buildOptions(["pea", "wheat", "barley"], p, ffy, {});
      const i = pickSuggestion(opts, p);
      if (i !== null) expect(opts[i]!.kind).not.toBe("current");
    }
  });
});
