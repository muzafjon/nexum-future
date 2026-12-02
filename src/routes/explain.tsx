import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { idSearch } from "@/lib/search";
import { money, pct } from "@/lib/format";
import { factors, INTERCEPT, RISK_CATS, signalsOf, type RiskCat } from "@/lib/portfolio";
import { CHART, PageHeader, Panel, RiskBadge, Stat, tooltipStyle } from "@/components/nexum/ui";
import { LoanPicker, useDefaultLoanId } from "@/components/nexum/LoanPicker";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/explain")({
  validateSearch: idSearch,
  head: () => pageHead("Explainable AI", "Feature contributions behind each probability-of-default score."),
  component: ExplainPage,
});

function ExplainPage() {
  const { t, lang, loans, overrides, setOverride, logDecision } = useApp();
  const search = Route.useSearch(); const nav = Route.useNavigate();
  const def = useDefaultLoanId();
  const id = search.id ?? def;
  const loan = loans.find((l) => l.id === id);
  const [ovCat, setOvCat] = useState<RiskCat>("High"); const [reason, setReason] = useState("");
  if (!loan) return <PageHeader title={t("navXai")} sub={t("noResults")} />;
  const fs = factors(loan).map((f) => ({ ...f, name: t(f.key), c: +f.contribution.toFixed(3) })).sort((a, b) => Math.abs(b.c) - Math.abs(a.c));
  const ov = overrides[loan.id];
  return (
    <>
      <PageHeader title={t("xaiTitle")} sub={t("xaiNote")} actions={<LoanPicker value={loan.id} onChange={(v) => nav({ search: { id: v } })} />} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("borrower")} value={loan.id} sub={`${loan.borrower} · ${t(loan.sector)}`} />
        <Stat label={t("pd")} value={pct(loan.pd)} sub={<span className="inline-flex gap-1"><RiskBadge cat={loan.cat} />{ov && <>→ <RiskBadge cat={ov.cat} /></>}</span>} tone="danger" />
        <Stat label={t("ecl")} value={money(loan.ecl, lang)} sub={`${t("stage")} ${loan.stage}`} tone="warning" />
        <Stat label={t("amount")} value={money(loan.amountUZS, lang)} sub={`${loan.rate}% · ${loan.tenorMonths} ${t("months")}`} />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel title={t("contribution")} className="lg:col-span-2">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={fs} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid stroke={CHART.grid} horizontal={false} />
                <XAxis type="number" stroke={CHART.axis} fontSize={11} />
                <YAxis type="category" dataKey="name" stroke={CHART.axis} fontSize={11} width={150} />
                <ReferenceLine x={0} stroke={CHART.axis} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="c" name={t("contribution")} radius={3}>{fs.map((f) => <Cell key={f.key} fill={f.c > 0 ? "var(--destructive)" : "var(--success)"} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex gap-4 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-destructive" />{t("increasesRisk")}</span><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-success" />{t("decreasesRisk")}</span><span>{t("baseline")}: {INTERCEPT}</span></div>
        </Panel>
        <Panel title={t("details")}>
          <ul className="space-y-2 text-sm">
            {fs.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                <span className="min-w-0 truncate">{f.name}</span>
                <span className="font-mono text-xs text-muted-foreground">{f.key === "fDpd" ? f.value : f.value.toFixed(2)}</span>
                <span className={`w-16 text-right font-mono text-xs ${f.c > 0 ? "text-destructive" : "text-success"}`}>{f.c > 0 ? "+" : ""}{f.c.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 text-xs text-muted-foreground">EWS: {signalsOf(loan).map((s) => t(s.key)).join(", ") || "—"}</div>
        </Panel>
      </div>
      <Panel title={t("override")} className="mt-3">
        <form className="grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)_auto]" onSubmit={(e) => {
          e.preventDefault();
          if (reason.trim().length < 5) { toast.error(`${t("overrideReason")}: min 5`); return; }
          setOverride(loan.id, { cat: ovCat, reason: reason.trim() });
          logDecision({ type: "tOverride", loanId: loan.id, details: `${t(loan.cat)} → ${t(ovCat)}: ${reason.trim().slice(0, 200)}`, impactUZS: 0 });
          setReason(""); toast.success(t("logged"));
        }}>
          <Select value={ovCat} onValueChange={(v) => setOvCat(v as RiskCat)}><SelectTrigger aria-label={t("risk")}><SelectValue /></SelectTrigger><SelectContent>{RISK_CATS.map((c) => <SelectItem key={c} value={c}>{t(c)}</SelectItem>)}</SelectContent></Select>
          <Input placeholder={t("overrideReason")} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
          <Button type="submit">{t("save")}</Button>
        </form>
      </Panel>
    </>
  );
}
