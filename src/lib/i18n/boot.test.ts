import { describe, expect, it } from "vitest";
import { LANG_BOOT_SCRIPT } from "./boot";

/** Runs the <head> boot script against a fake browser and returns the language it sets on <html>. */
function bootLang(saved: string | null, navLang: string): string {
  const documentElement = { lang: "en" };
  const run = new Function("localStorage", "navigator", "document", LANG_BOOT_SCRIPT);
  run({ getItem: () => saved }, { languages: [navLang], language: navLang }, { documentElement });
  return documentElement.lang;
}

describe("language boot script", () => {
  it("opens a Kazakh or Russian browser in its language, others in English", () => {
    expect(bootLang(null, "kk-KZ")).toBe("kk");
    expect(bootLang(null, "kk")).toBe("kk");
    expect(bootLang(null, "ru-RU")).toBe("ru");
    expect(bootLang(null, "en-US")).toBe("en");
    expect(bootLang(null, "rus")).toBe("en");
  });
  it("a saved choice wins", () => {
    expect(bootLang("en", "ru-RU")).toBe("en");
    expect(bootLang("kk", "en-US")).toBe("kk");
  });
});
