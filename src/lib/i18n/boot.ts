/** Plain module (no "use client"), so the server layout can read the boot script as a string. */
export const LANG_KEY = "ft:lang";

/**
 * Runs in <head> before the page paints, so <html lang> is right on first load.
 * A saved choice wins. With no saved choice, a Russian or Kazakh browser gets Russian
 * (the app is for northern Kazakhstan); every other browser keeps English (judges, rules).
 */
export const LANG_BOOT_SCRIPT = `try{var s=localStorage.getItem("${LANG_KEY}");var l=s||((navigator.languages&&navigator.languages[0])||navigator.language||"");if(s==="ru"||(!s&&/^(ru|kk)\\b/i.test(l)))document.documentElement.lang="ru"}catch(e){}`;
