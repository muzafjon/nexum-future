import { describe, expect, it } from "vitest";
import { generatePortfolio, pdOf, riskCat, score, simulateRescue, runStress, annuity, summarize } from "@/lib/portfolio";

describe("NEXUM risk engine", () => {
  const loans = generatePortfolio();
  it("generates a reproducible portfolio of 1,000+ loans", () => {
    expect(loans.length).toBeGreaterThanOrEqual(1000);
    expect(generatePortfolio()[5]).toEqual(loans[5]);
  });
  it("treats >90 days past due as default (NPL, PD 1)", () => {
    const l = { ...loans[0]!, dpd: 120 };
    expect(pdOf(l)).toBe(1);
    expect(score(l).npl).toBe(true);
  });
  it("categorises PD into Low/Medium/High/Critical", () => {
    expect(riskCat(0.02)).toBe("Low");
    expect(riskCat(0.1)).toBe("Medium");
    expect(riskCat(0.3)).toBe("High");
    expect(riskCat(0.6)).toBe("Critical");
  });
  it("higher DTI increases PD", () => {
    const l = { ...loans[0]!, dpd: 0 };
    expect(pdOf({ ...l, dti: 0.8 })).toBeGreaterThan(pdOf({ ...l, dti: 0.3 }));
  });
  it("longer tenor lowers payment and PD in rescue", () => {
    const l = { ...loans.find((x) => x.dpd === 0 && x.dti > 0.5)! };
    const r = simulateRescue(l, { tenorMonths: l.tenorMonths * 2, rate: l.rate, graceMonths: 0, extraCollateralPct: 0 });
    expect(r.payAfter).toBeLessThan(r.payBefore);
    expect(r.pdAfter).toBeLessThan(r.pdBefore);
  });
  it("annuity matches the standard formula", () => {
    expect(annuity(1200, 0, 12)).toBe(100);
    expect(annuity(100000, 12, 12)).toBeCloseTo(8884.88, 1);
  });
  it("devaluation shock raises NPL and lowers capital adequacy", () => {
    const r = runStress(loans, { devaluation: 30, rateHikeBp: 300, agriShock: 20, constShock: 20 });
    expect(r.stressed.nplRatio).toBeGreaterThan(r.base.nplRatio);
    expect(r.carStressed).toBeLessThan(r.carBase);
  });
  it("baseline NPL ratio is realistic", () => {
    const s = summarize(loans.map(score));
    expect(s.nplRatio).toBeGreaterThan(0.01);
    expect(s.nplRatio).toBeLessThan(0.15);
  });
});
