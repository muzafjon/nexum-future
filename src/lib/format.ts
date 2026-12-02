import { translate, type Lang } from "./i18n-dict";
export function money(v: number, lang: Lang, cur = "UZS"): string {
  const a = Math.abs(v), sign = v < 0 ? "-" : "";
  const f = (n: number) => n.toLocaleString(lang === "en" ? "en-US" : "ru-RU", { maximumFractionDigits: n >= 100 ? 0 : 1 });
  if (a >= 1e12) return `${sign}${f(a / 1e12)} ${translate(lang, "tn")} ${cur}`;
  if (a >= 1e9) return `${sign}${f(a / 1e9)} ${translate(lang, "bn")} ${cur}`;
  if (a >= 1e6) return `${sign}${f(a / 1e6)} ${translate(lang, "mn")} ${cur}`;
  return `${sign}${f(a)} ${cur}`;
}
export const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)}%`;
export function num(v: number, lang: Lang) { return v.toLocaleString(lang === "en" ? "en-US" : "ru-RU"); }
