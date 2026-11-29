import { describe, expect, it } from "vitest";
import { cropName, dayMonth, daysWord, fullDate, monthNames, plural } from "./format";

describe("Kazakh formatting", () => {
  it("writes Kazakh months itself (browsers often lack them)", () => {
    expect(dayMonth("kk", new Date(Date.UTC(2001, 4, 30)))).toBe("30 мамыр");
    expect(fullDate("kk", "2026-11-28")).toBe("2026 ж. 28 қараша");
    expect(monthNames("kk")[6]).toBe("шіл");
  });
  it("keeps the noun singular after a number", () => {
    expect(daysWord("kk", 5)).toBe("күн");
    expect(plural("kk", 21, ["жыл"])).toBe("жыл");
  });
  it("names crops in Kazakh", () => {
    expect(cropName("kk", { id: "wheat", name: "Spring wheat" })).toBe("Жаздық бидай");
  });
});
