import { describe, expect, it } from "vitest";
import { norm, searchSettlements, type Settlement } from "./search";

const P = (en: string, ru: string, kk = ru, alt?: string[]): Settlement => ({ id: en.length, en, ru, kk, lat: 53, lon: 63, region: "kostanay", ...(alt ? { alt } : {}) });

describe("place search", () => {
  const places = [P("Kostanay", "Костанай", "Қостанай", ["Kustanay"]), P("Sarykol", "Сарыколь", "Сарыкөл"), P("Fedorovka", "Фёдоровка")];
  it("normalises ё, apostrophes and accents", () => {
    expect(norm("Фёдоровка")).toBe("федоровка");
    expect(norm("Sarykol’")).toBe("sarykol");
  });
  it("finds by Russian, Latin, Kazakh and old names", () => {
    expect(searchSettlements(places, "кост")[0]?.en).toBe("Kostanay");
    expect(searchSettlements(places, "kustan")[0]?.en).toBe("Kostanay");
    expect(searchSettlements(places, "федор")[0]?.en).toBe("Fedorovka");
    expect(searchSettlements(places, "sarykol'")[0]?.en).toBe("Sarykol");
  });
  it("needs at least 2 letters", () => {
    expect(searchSettlements(places, "к")).toEqual([]);
  });
});
