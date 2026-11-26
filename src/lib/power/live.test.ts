import { afterEach, describe, expect, it, vi } from "vitest";
import { parsePowerResponse } from "./parse";
import { todayKey, topUpSeries } from "./live";
import type { PowerSeries } from "./types";

/** A small POWER-shaped response; -999 is the fill value for days NASA has not published yet. */
function raw(days: Record<string, [number, number, number]>) {
  const p = (i: number) => Object.fromEntries(Object.entries(days).map(([k, v]) => [k, v[i]!]));
  return {
    geometry: { coordinates: [71.43, 51.17, 350] },
    header: { fill_value: -999, sources: ["GEOSIT", "POWER"] },
    parameters: { T2M_MAX: { units: "C" }, T2M_MIN: { units: "C" }, PRECTOTCORR: { units: "mm/day" } },
    properties: { parameter: { T2M_MAX: p(0), T2M_MIN: p(1), PRECTOTCORR: p(2) } },
  };
}
const meta = { id: "astana", label: "Near Astana", region: "Akmola", downloaded: "2026-11-26", requestUrl: "u" };

afterEach(() => vi.unstubAllGlobals());

describe("not yet published days", () => {
  it("are cut off the end of a response", () => {
    const s = parsePowerResponse(raw({ "20261122": [1, -5, 0], "20261123": [2, -4, 0.3], "20261124": [-999, -999, -999], "20261125": [-999, -999, -999] }), meta);
    expect(s.end).toBe("2026-11-23");
    expect(s.tmax).toEqual([1, 2]);
  });
  it("leave a real missing value in the middle as null", () => {
    const s = parsePowerResponse(raw({ "20261122": [1, -5, 0], "20261123": [-999, -999, -999], "20261124": [3, -2, 0] }), meta);
    expect(s.end).toBe("2026-11-24");
    expect(s.tmax).toEqual([1, null, 3]);
  });
});

describe("topUpSeries", () => {
  const saved: PowerSeries = {
    ...parsePowerResponse(raw({ "20261030": [5, -1, 0], "20261031": [4, -2, 1] }), meta),
  };
  it("appends only the days after the saved copy and records where they came from", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(raw({ "20261101": [3, -3, 0], "20261102": [-999, -999, -999] })))));
    const s = await topUpSeries(saved);
    expect(s.end).toBe("2026-11-01");
    expect(s.tmax).toEqual([5, 4, 3]);
    expect(s.liveUpdate).toMatchObject({ snapshotEnd: "2026-10-31", start: "2026-11-01", end: "2026-11-01", sources: ["GEOSIT", "POWER"] });
    const url = String((fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]![0]);
    expect(url).toContain("start=20261101");
    expect(url).toContain(`end=${todayKey()}`);
  });
  it("keeps the saved copy when offline", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    expect(await topUpSeries(saved)).toBe(saved);
  });
  it("never joins data with a gap", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(raw({ "20261105": [3, -3, 0] })))));
    expect(await topUpSeries(saved)).toBe(saved);
  });
});
