import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { idSearch } from "@/lib/search";
import { money, pct } from "@/lib/format";
import { riskCat, simulateRescue } from "@/lib/portfolio";
import { PageHeader, Panel, RiskBadge } from "@/components/nexum/ui";
import { LoanPicker, useDefaultLoanId } from "@/components/nexum/LoanPicker";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

export const Route = createFileRoute("/rescue")({
  validateSearch: idSearch,
  head: () => pageHead("Loan Rescue AI", "Simulate tenor, rate, grace period and collateral changes and see PD and loss reduction."),
  component: RescuePage,
});

function Row({ label, a, b, good }: { label: string; a: string; b: string; good: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 border-b border-border/60 py-2 text-sm">
      <span className="min-w-0 truncate text-muted-foreground">{label}</span><span className="font-mono">{a}</span><span className={`font-mono font-semibold ${good ? "text-success" : "text-destructive"}`}>{b}</span>
    </div>
  );
}

function RescuePage() {
  const { t, lang, loans, logDecision } = useApp();
  const search = Route.useSearch(); const nav = Route.useNavigate();
  const def = useDefaultLoanId();
  const loan = loans.find((l) => l.id === (search.id ?? def));
  const [tenor, setTenor] = useState(36); const [rate, setRate] = useState(20); const [grace, setGrace] = useState(0); const [coll, setColl] = useState(0);
  useEffect(() => { if (loan) { setTenor(Math.min(180, loan.tenorMonths + 24)); setRate(loan.rate); setGrace(3); setColl(0); } }, [loan?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const r = useMemo(() => loan ? simulateRescue(loan, { tenorMonths: tenor, rate, graceMonths: Math.min(grace, tenor - 1), extraCollateralPct: coll }) : null, [loan, tenor, rate, grace, coll]);
  if (!loan || !r) return <PageHeader title={t("navRescue")} sub={t("noResults")} />;
  const ctl = (label: string, v: number, set: (n: number) => void, min: number, max: number, step: number, unit: string) => (
    <div>
      <div className="mb-2 flex justify-between text-sm"><span>{label}</span><span className="font-mono text-primary">{v}{unit}</span></div>
      <Slider value={[v]} min={min} max={max} step={step} onValueChange={(x) => set(x[0] ?? v)} aria-label={label} />
    </div>
  );
  return (
    <>
      <PageHeader title={t("rescueTitle")} sub={`${loan.borrower} · ${t(loan.sector)} · ${money(loan.amountUZS, lang)}`} actions={<LoanPicker value={loan.id} onChange={(v) => nav({ search: { id: v } })} />} />
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title={t("rescueTitle")}>
          <div className="space-y-6 py-2">
            {ctl(t("newTenor"), tenor, setTenor, 6, 180, 6, "")}
            {ctl(t("newRate"), rate, setRate, 0, 40, 0.5, "%")}
            {ctl(t("grace"), grace, setGrace, 0, 12, 1, "")}
            {ctl(t("addCollateral"), coll, setColl, 0, 100, 5, "%")}
          </div>
        </Panel>
        <Panel title={`${t("before")} → ${t("after")}`}>
          <Row label={t("pd")} a={pct(r.pdBefore)} b={pct(r.pdAfter)} good={r.pdAfter <= r.pdBefore} />
          <Row label={t("risk")} a={t(riskCat(r.pdBefore))} b={t(riskCat(r.pdAfter))} good={r.pdAfter <= r.pdBefore} />
          <Row label={t("ecl")} a={money(r.eclBefore, lang)} b={money(r.eclAfter, lang)} good={r.eclAfter <= r.eclBefore} />
          <Row label={t("monthlyPayment")} a={money(r.payBefore, lang)} b={money(r.payAfter, lang)} good={r.payAfter <= r.payBefore} />
          <Row label={t("dti")} a={pct(loan.dti, 0)} b={pct(r.newLoan.dti, 0)} good={r.newLoan.dti <= loan.dti} />
          <Row label={t("interestImpact")} a="" b={money(r.interestDelta, lang)} good={r.interestDelta >= 0} />
          <div className={`mt-4 rounded-md p-4 ${r.lossReduction > 0 ? "bg-success/10" : "bg-destructive/10"}`}>
            <div className="text-xs text-muted-foreground">{t("lossReduction")}</div>
            <div className={`font-mono text-2xl font-semibold ${r.lossReduction > 0 ? "text-success" : "text-destructive"}`}>{money(r.lossReduction, lang)}</div>
            <div className="mt-1 flex items-center gap-2 text-xs"><RiskBadge cat={riskCat(r.pdBefore)} />→<RiskBadge cat={riskCat(r.pdAfter)} /></div>
          </div>
          <Button className="mt-4 w-full" onClick={() => { logDecision({ type: "tRestructure", loanId: loan.id, details: `${t("tenor")} ${loan.tenorMonths}→${tenor}, ${t("rate")} ${loan.rate}→${rate}%, ${t("grace")} ${grace}, +${coll}% · PD ${pct(r.pdBefore)}→${pct(r.pdAfter)}`, impactUZS: Math.round(r.lossReduction) }); toast.success(t("logged")); }}>
            <Send className="size-4" />{t("propose")}
          </Button>
        </Panel>
      </div>
    </>
  );
}
