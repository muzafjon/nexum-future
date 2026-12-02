// Domain layer: deterministic synthetic portfolio + transparent risk models. No UI imports.
export const FX_USD_UZS = 12_700;
export const SECTORS = ["agriculture", "construction", "manufacturing", "trade", "transport", "energy", "services", "realestate", "retail"] as const;
export type Sector = (typeof SECTORS)[number];
export type RiskCat = "Low" | "Medium" | "High" | "Critical";
export const RISK_CATS: RiskCat[] = ["Low", "Medium", "High", "Critical"];

/** Industry risk score 0..1 used by the scorecard. */
export const INDUSTRY_RISK: Record<Sector, number> = {
  agriculture: 0.75, construction: 0.8, manufacturing: 0.5, trade: 0.45, transport: 0.55,
  energy: 0.3, services: 0.4, realestate: 0.7, retail: 0.5,
};

export interface Loan {
  id: string; borrower: string; sector: Sector; region: string;
  currency: "UZS" | "USD"; amount: number; amountUZS: number;
  rate: number; tenorMonths: number; dti: number; liquidity: number;
  collateral: number; paymentHistory: number; dpd: number;
  cashFlowChange: number; supplierDelay: number; dscr: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REGIONS = ["Toshkent", "Samarqand", "Farg'ona", "Andijon", "Namangan", "Buxoro", "Qashqadaryo", "Xorazm", "Navoiy", "Surxondaryo"];
const FIRST = ["Aziz", "Dilnoza", "Sardor", "Malika", "Bekzod", "Gulnora", "Jasur", "Nodira", "Otabek", "Shahlo", "Rustam", "Zarina"];
const LAST = ["Karimov", "Rashidova", "Yusupov", "Tursunova", "Aliyev", "Ergasheva", "Nazarov", "Sobirova", "Qodirov", "Ismoilova"];
const CO1 = ["Agro", "Navo", "Silk", "Turon", "Zarafshon", "Orient", "Baraka", "Samo", "Yangi", "Oltin", "Buyuk", "Ipak"];
const CO2: Record<Sector, string[]> = {
  agriculture: ["Agro Klaster", "Fermer", "Paxta Invest"], construction: ["Qurilish", "Build Group", "Stroy"],
  manufacturing: ["Textile", "Zavod", "Industrial"], trade: ["Savdo", "Trade House", "Market"],
  transport: ["Logistics", "Trans", "Cargo"], energy: ["Energo", "Solar", "Power"],
  services: ["Servis", "Consult", "Tech"], realestate: ["Development", "Estate", "Residence"], retail: [""],
};

export const DEFAULT_SEED = 20260;
export const LOAN_COUNT = 1200;

export function generatePortfolio(seed = DEFAULT_SEED, n = LOAN_COUNT): Loan[] {
  const r = mulberry32(seed);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
  const weights: [Sector, number][] = [["agriculture", 14], ["construction", 13], ["manufacturing", 14], ["trade", 15], ["transport", 8], ["energy", 6], ["services", 10], ["realestate", 7], ["retail", 13]];
  const totalW = weights.reduce((s, w) => s + w[1], 0);
  const pickSector = (): Sector => {
    let x = r() * totalW;
    for (const [s, w] of weights) { x -= w; if (x <= 0) return s; }
    return "trade";
  };
  const loans: Loan[] = [];
  for (let i = 0; i < n; i++) {
    const sector = pickSector();
    const ir = INDUSTRY_RISK[sector];
    const stress = r() * 0.6 + ir * 0.4 * r(); // latent borrower stress 0..1
    const isRetail = sector === "retail";
    const borrower = isRetail ? `${pick(FIRST)} ${pick(LAST)}` : `${pick(CO1)} ${pick(CO2[sector])} MChJ`;
    const usd = !isRetail && r() < 0.28;
    const baseUZS = isRetail ? 15e6 + r() ** 2 * 400e6 : 500e6 + r() ** 3 * 60e9;
    const amount = usd ? Math.round(baseUZS / FX_USD_UZS / 1000) * 1000 : Math.round(baseUZS / 1e6) * 1e6;
    const amountUZS = usd ? amount * FX_USD_UZS : amount;
    const dpdRoll = r();
    const dpd = stress > 0.62 ? (dpdRoll < 0.35 ? Math.round(91 + r() * 270) : Math.round(r() * 90)) : stress > 0.45 && dpdRoll < 0.3 ? Math.round(r() * 60) : 0;
    loans.push({
      id: `NX-${String(100000 + i * 7 + Math.floor(r() * 7)).padStart(6, "0")}`,
      borrower, sector, region: pick(REGIONS), currency: usd ? "USD" : "UZS", amount, amountUZS,
      rate: usd ? +(7 + r() * 6).toFixed(1) : +(18 + r() * 12).toFixed(1),
      tenorMonths: pick([12, 24, 36, 48, 60, 84, 120]),
      dti: +(0.15 + stress * 0.55 + r() * 0.1).toFixed(2),
      liquidity: +Math.max(0.4, 2.1 - stress * 1.5 + (r() - 0.5) * 0.4).toFixed(2),
      collateral: +Math.max(0.2, 1.6 - stress * 0.8 + (r() - 0.5) * 0.5).toFixed(2),
      paymentHistory: +Math.min(1, Math.max(0.3, 1 - stress * 0.55 + (r() - 0.5) * 0.1)).toFixed(2),
      dpd,
      cashFlowChange: +((0.15 - stress * 0.6 + (r() - 0.5) * 0.15) * 100).toFixed(1),
      supplierDelay: Math.max(0, Math.round(stress * 75 - 20 + (r() - 0.5) * 20)),
      dscr: +Math.max(0.4, 2.2 - stress * 1.8 + (r() - 0.5) * 0.3).toFixed(2),
    });
  }
  return loans;
}

// ---------- Scorecard (explainable logistic model) ----------
export type FactorKey = "fDti" | "fLiquidity" | "fIndustry" | "fHistory" | "fDpd" | "fCollateral";
export const INTERCEPT = -3.1;
export interface Factor { key: FactorKey; value: number; contribution: number }

export function factors(l: Pick<Loan, "dti" | "liquidity" | "sector" | "paymentHistory" | "dpd" | "collateral">): Factor[] {
  return [
    { key: "fDti", value: l.dti, contribution: 4 * (l.dti - 0.35) },
    { key: "fLiquidity", value: l.liquidity, contribution: -1.1 * (l.liquidity - 1.3) },
    { key: "fIndustry", value: INDUSTRY_RISK[l.sector], contribution: 1.6 * (INDUSTRY_RISK[l.sector] - 0.5) },
    { key: "fHistory", value: l.paymentHistory, contribution: -4 * (l.paymentHistory - 0.85) },
    { key: "fDpd", value: l.dpd, contribution: Math.min(l.dpd, 120) * 0.035 },
    { key: "fCollateral", value: l.collateral, contribution: -0.7 * (Math.min(l.collateral, 2) - 1) },
  ];
}
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
export function pdOf(l: Parameters<typeof factors>[0]): number {
  if (l.dpd > 90) return 1;
  const z = INTERCEPT + factors(l).reduce((s, f) => s + f.contribution, 0);
  return Math.min(0.999, Math.max(0.001, sigmoid(z)));
}
export function lgdOf(collateral: number): number {
  return Math.max(0.1, 0.75 - 0.35 * Math.min(collateral, 1.8));
}
export function stageOf(l: Pick<Loan, "dpd">, pd: number): 1 | 2 | 3 {
  if (l.dpd > 90) return 3;
  if (l.dpd > 30 || pd > 0.2) return 2;
  return 1;
}
/** IFRS 9 style ECL: stage 1 = 12-month PD, stage 2/3 = lifetime PD. */
export function eclOf(l: Loan, pd = pdOf(l), ead = l.amountUZS): number {
  const st = stageOf(l, pd);
  const years = l.tenorMonths / 12;
  const pdUse = st === 1 ? pd : st === 3 ? 1 : 1 - (1 - pd) ** Math.max(1, years);
  return pdUse * lgdOf(l.collateral) * ead;
}
export function riskCat(pd: number): RiskCat {
  if (pd < 0.05) return "Low";
  if (pd < 0.15) return "Medium";
  if (pd < 0.4) return "High";
  return "Critical";
}
export const isNpl = (l: Pick<Loan, "dpd">) => l.dpd > 90;

export interface Scored extends Loan { pd: number; ecl: number; stage: 1 | 2 | 3; cat: RiskCat; npl: boolean }
export function score(l: Loan): Scored {
  const pd = pdOf(l);
  return { ...l, pd, ecl: eclOf(l, pd), stage: stageOf(l, pd), cat: riskCat(pd), npl: isNpl(l) };
}

export interface Summary { exposure: number; nplVolume: number; nplRatio: number; ecl: number; avgPd: number; count: number; byCat: Record<RiskCat, number> }
export function summarize(ls: Scored[]): Summary {
  const exposure = ls.reduce((s, l) => s + l.amountUZS, 0);
  const nplVolume = ls.reduce((s, l) => s + (l.npl ? l.amountUZS : 0), 0);
  const byCat: Record<RiskCat, number> = { Low: 0, Medium: 0, High: 0, Critical: 0 };
  ls.forEach((l) => (byCat[l.cat] += 1));
  return {
    exposure, nplVolume, nplRatio: exposure ? nplVolume / exposure : 0,
    ecl: ls.reduce((s, l) => s + l.ecl, 0),
    avgPd: exposure ? ls.reduce((s, l) => s + l.pd * l.amountUZS, 0) / exposure : 0,
    count: ls.length, byCat,
  };
}

// ---------- Early warning ----------
export type SignalKey = "sigCashflow" | "sigSupplier" | "sigDebt" | "sigDpd";
export type Severity = "Medium" | "High" | "Critical";
export interface Signal { key: SignalKey; severity: Severity; trigger: string }
export function signalsOf(l: Loan): Signal[] {
  const s: Signal[] = [];
  if (l.cashFlowChange <= -15) s.push({ key: "sigCashflow", severity: l.cashFlowChange <= -35 ? "Critical" : l.cashFlowChange <= -25 ? "High" : "Medium", trigger: `${l.cashFlowChange}% QoQ` });
  if (l.supplierDelay >= 25) s.push({ key: "sigSupplier", severity: l.supplierDelay >= 50 ? "Critical" : l.supplierDelay >= 35 ? "High" : "Medium", trigger: `+${l.supplierDelay}d` });
  if (l.dscr < 1.2) s.push({ key: "sigDebt", severity: l.dscr < 0.8 ? "Critical" : l.dscr < 1 ? "High" : "Medium", trigger: `DSCR ${l.dscr.toFixed(2)}` });
  if (l.dpd > 0 && l.dpd <= 90) s.push({ key: "sigDpd", severity: l.dpd > 60 ? "Critical" : l.dpd > 30 ? "High" : "Medium", trigger: `${l.dpd} DPD` });
  return s;
}
export function recommendedAction(sigs: Signal[]): "actMonitor" | "actContact" | "actRestructure" | "actWorkout" {
  const crit = sigs.filter((x) => x.severity === "Critical").length;
  if (crit >= 2) return "actWorkout";
  if (crit === 1 || sigs.length >= 3) return "actRestructure";
  if (sigs.some((x) => x.severity === "High")) return "actContact";
  return "actMonitor";
}

// ---------- Loan rescue ----------
export function annuity(principal: number, annualRatePct: number, months: number): number {
  const i = annualRatePct / 100 / 12;
  if (months <= 0) return principal;
  if (i === 0) return principal / months;
  return (principal * i) / (1 - (1 + i) ** -months);
}
export interface RescueInput { tenorMonths: number; rate: number; graceMonths: number; extraCollateralPct: number }
export interface RescueResult { pdBefore: number; pdAfter: number; eclBefore: number; eclAfter: number; payBefore: number; payAfter: number; lossReduction: number; newLoan: Loan; interestDelta: number }
export function simulateRescue(l: Loan, inp: RescueInput): RescueResult {
  const payBefore = annuity(l.amountUZS, l.rate, l.tenorMonths);
  const amortMonths = Math.max(1, inp.tenorMonths - inp.graceMonths);
  const payAfter = annuity(l.amountUZS, inp.rate, amortMonths);
  const dti = +(l.dti * (payAfter / payBefore)).toFixed(4);
  const liquidity = l.liquidity + Math.min(0.5, inp.graceMonths * 0.04);
  const collateral = l.collateral + inp.extraCollateralPct / 100;
  // Restructuring cures arrears (dpd reset), but the history factor is penalised slightly.
  const newLoan: Loan = { ...l, tenorMonths: inp.tenorMonths, rate: inp.rate, dti, liquidity, collateral, dpd: 0, paymentHistory: Math.max(0.3, l.paymentHistory - 0.05) };
  const pdBefore = pdOf(l), pdAfter = pdOf(newLoan);
  const eclBefore = eclOf(l, pdBefore), eclAfter = eclOf(newLoan, pdAfter);
  const interestDelta = payAfter * amortMonths - payBefore * l.tenorMonths;
  return { pdBefore, pdAfter, eclBefore, eclAfter, payBefore, payAfter, lossReduction: eclBefore - eclAfter, newLoan, interestDelta };
}

// ---------- Stress testing ----------
export interface Shock { devaluation: number; rateHikeBp: number; agriShock: number; constShock: number }
export const BASE_CAR = 0.175;
export function stressLoan(l: Loan, s: Shock): Loan {
  let dti = l.dti, liquidity = l.liquidity, amountUZS = l.amountUZS, dpd = l.dpd;
  if (l.currency === "USD") { amountUZS *= 1 + s.devaluation / 100; dti *= 1 + s.devaluation / 100; }
  else if (l.sector === "retail") dti *= 1 + s.devaluation / 300; // imported inflation
  dti *= 1 + (s.rateHikeBp / 10000) * 3;
  const sec = l.sector === "agriculture" ? s.agriShock : l.sector === "construction" || l.sector === "realestate" ? s.constShock * (l.sector === "realestate" ? 0.6 : 1) : 0;
  if (sec) { liquidity *= 1 - sec / 100; dti *= 1 + sec / 100; }
  const pd = pdOf({ ...l, dti, liquidity });
  if (dpd <= 90 && pd > 0.55) dpd = 91; // migrates to default
  return { ...l, dti, liquidity, amountUZS, dpd };
}
export interface StressResult { base: Summary; stressed: Summary; carBase: number; carStressed: number; bySector: { sector: Sector; base: number; stressed: number }[] }
export function runStress(loans: Loan[], s: Shock): StressResult {
  const baseS = loans.map(score);
  const strS = loans.map((l) => score(stressLoan(l, s)));
  const base = summarize(baseS), stressed = summarize(strS);
  const rwa = base.exposure * 0.85;
  const capital = BASE_CAR * rwa;
  const rwaStressed = stressed.exposure * 0.85;
  const carStressed = Math.max(0, (capital - (stressed.ecl - base.ecl)) / rwaStressed);
  const bySector = SECTORS.map((sector) => {
    const b = summarize(baseS.filter((l) => l.sector === sector));
    const t = summarize(strS.filter((l) => l.sector === sector));
    return { sector, base: b.nplRatio, stressed: t.nplRatio };
  });
  return { base, stressed, carBase: BASE_CAR, carStressed, bySector };
}

/** Deterministic 12-month NPL trend leading to today's ratio (synthetic history). */
export function nplTrend(current: number): { m: string; npl: number }[] {
  const out: { m: string; npl: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const factor = 1 - i * 0.045 + Math.sin(i * 1.3) * 0.015;
    const d = new Date(2026, 11 - i, 1);
    out.push({ m: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, npl: current * factor });
  }
  return out;
}

// ---------- Audit hash chain ----------
export function fnv1a(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, "0");
}
