import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { translate, type Lang, type TKey } from "./i18n-dict";
import { DEFAULT_SEED, fnv1a, generatePortfolio, score, type RiskCat, type Scored } from "./portfolio";

export type DecisionType = "tRestructure" | "tOverride" | "tEws" | "tStress";
export type Outcome = "oPending" | "oApproved" | "oRejected";
export interface Decision {
  id: string; ts: string; user: string; type: DecisionType; loanId?: string;
  details: string; impactUZS: number; outcome: Outcome; prevHash: string; hash: string;
}
interface Override { cat: RiskCat; reason: string }

interface Ctx {
  lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string;
  theme: "dark" | "light"; toggleTheme: () => void;
  loans: Scored[]; overrides: Record<string, Override>;
  setOverride: (id: string, o: Override) => void;
  decisions: Decision[]; logDecision: (d: Omit<Decision, "id" | "ts" | "user" | "prevHash" | "hash" | "outcome"> & { outcome?: Outcome }) => void;
  setOutcome: (id: string, o: Outcome) => void;
  resetDemo: () => void; chainValid: boolean;
}
const C = createContext<Ctx | null>(null);
const LS = "nexum.v3";

export function hashDecision(d: Omit<Decision, "hash">): string {
  return fnv1a([d.prevHash, d.id, d.ts, d.user, d.type, d.loanId ?? "", d.details, d.impactUZS].join("|"));
}

let cache: Scored[] | null = null;
function getLoans() { return (cache ??= generatePortfolio(DEFAULT_SEED).map(score)); }

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("uz");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const [overrides, setOverrides] = useState<Record<string, Override>>({});
  const [ready, setReady] = useState(false);
  const loans = useMemo(getLoans, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS);
      if (raw) {
        const p = JSON.parse(raw) as Partial<{ lang: Lang; theme: "dark" | "light"; decisions: Decision[]; overrides: Record<string, Override> }>;
        if (p.lang) setLang(p.lang);
        if (p.theme) setTheme(p.theme);
        if (p.decisions) setDecisions(p.decisions);
        if (p.overrides) setOverrides(p.overrides);
      }
    } catch { /* ignore corrupt storage */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(LS, JSON.stringify({ lang, theme, decisions, overrides }));
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.lang = lang;
  }, [lang, theme, decisions, overrides, ready]);

  const logDecision: Ctx["logDecision"] = useCallback((d) => {
    setDecisions((prev) => {
      const prevHash = prev[0]?.hash ?? "00000000";
      const base = { ...d, outcome: d.outcome ?? "oPending", id: `DEC-${String(prev.length + 1).padStart(4, "0")}`, ts: new Date().toISOString(), user: "demo.analyst", prevHash } as Omit<Decision, "hash">;
      return [{ ...base, hash: hashDecision(base) }, ...prev];
    });
  }, []);
  const chainValid = useMemo(() => decisions.every((d, i) => d.hash === hashDecision(d) && d.prevHash === (decisions[i + 1]?.hash ?? "00000000")), [decisions]);

  const value: Ctx = {
    lang, setLang, t: (k) => translate(lang, k),
    theme, toggleTheme: () => setTheme((x) => (x === "dark" ? "light" : "dark")),
    loans, overrides,
    setOverride: (id, o) => setOverrides((p) => ({ ...p, [id]: o })),
    decisions, logDecision,
    setOutcome: (id, o) => setDecisions((p) => p.map((d) => (d.id === id ? { ...d, outcome: o } : d))),
    resetDemo: () => { setDecisions([]); setOverrides({}); },
    chainValid,
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
export function useApp() {
  const c = useContext(C);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
