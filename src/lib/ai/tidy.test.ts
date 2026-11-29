import { describe, expect, it } from "vitest";
import { tidySummary } from "./summary";

describe("tidySummary", () => {
  it("drops a repeated source bracket and keeps everything else", () => {
    expect(tidySummary("- A: хватает 41 из 45 лет [NASA POWER, C1]. [NASA POWER, C1]\n- B: ок [C1]")).toBe(
      "- A: хватает 41 из 45 лет [NASA POWER, C1].\n- B: ок [C1]",
    );
  });
  it("keeps different brackets", () => {
    expect(tidySummary("x [C1] y [L1]")).toBe("x [C1] y [L1]");
  });
});

describe("tidySummary advice line", () => {
  it("drops a source bracket from the advice line only", () => {
    expect(tidySummary("- A: x [C1]\nКеңес: бір алқапта сынап көріңіз. [L1]")).toBe("- A: x [C1]\nКеңес: бір алқапта сынап көріңіз.");
  });
});
