/** Light / dark mode, kept per browser in the "theme" cookie. "system" follows the device. */
export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

/**
 * Runs before the page paints: applies "system" from the device, follows it live, and prints
 * in light mode whatever the screen shows (invoices and records go on white paper).
 */
export const themeScript = `(()=>{try{var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),t=(document.cookie.match(/(?:^|; )theme=(\\w+)/)||[])[1]||"light";var a=function(){var c=(document.cookie.match(/(?:^|; )theme=(\\w+)/)||[])[1]||"light";d.classList.toggle("dark",c==="dark"||(c==="system"&&m.matches))};a();m.addEventListener("change",a);var w;addEventListener("beforeprint",function(){w=d.classList.contains("dark");d.classList.remove("dark")});addEventListener("afterprint",function(){if(w)d.classList.add("dark")})}catch(e){}})()`;

export function applyTheme(t: Theme) {
  document.cookie = `theme=${t}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}
