/** Plain module (no "use client"), so the server layout can read the boot script as a string. */
export const LANG_KEY = "ft:lang";

/** Runs in <head> before the page paints, so <html lang> is right for a saved Russian choice. */
export const LANG_BOOT_SCRIPT = `try{if(localStorage.getItem("${LANG_KEY}")==="ru")document.documentElement.lang="ru"}catch(e){}`;
