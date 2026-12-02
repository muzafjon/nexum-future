import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BellRing, ClipboardPlus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { money, pct } from "@/lib/format";
import { recommendedAction, signalsOf, type Severity, type SignalKey } from "@/lib/portfolio";
import { PageHeader, Panel, RiskBadge, Stat } from "@/components/nexum/ui";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/early-warning")({
  head: () => pageHead("Early Warning Engine", "Cash flow, supplier payment and debt service stress signals with recommended actions."),
  component: EwsPage,
});
const SEV: Record<Severity, string> = { Medium: "bg-info/15 text-info", High: "bg-warning/15 text-warning", Critical: "bg-destructive/15 text-destructive" };
const KEYS: SignalKey[] = ["sigCashflow", "sigSupplier", "sigDebt", "sigDpd"];

function EwsPage() {
  const { t, lang, loans, logDecision } = useApp();
  const [filter, setFilter] = useState<SignalKey | "all">("all");
  const [limit, setLimit] = useState(30);
  const items = useMemo(() => loans.filter((l) => !l.npl).map((l) => ({ l, sigs: signalsOf(l) })).filter((x) => x.sigs.length > 0)
    .map((x) => ({ ...x, score: x.sigs.reduce((s, g) => s + (g.severity === "Critical" ? 3 : g.severity === "High" ? 2 : 1), 0) }))
    .sort((a, b) => b.score - a.score || b.l.amountUZS - a.l.amountUZS), [loans]);
  const counts = KEYS.map((k) => ({ k, n: items.filter((x) => x.sigs.some((s) => s.key === k)).length }));
  const shown = items.filter((x) => filter === "all" || x.sigs.some((s) => s.key === filter));
  return (
    <>
      <PageHeader title={t("ewsTitle")} sub={`${items.length} ${t("signalsCount").toLowerCase()}`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {counts.map((c) => (
          <button key={c.k} onClick={() => setFilter(filter === c.k ? "all" : c.k)} className={`text-left rounded-lg ${filter === c.k ? "ring-2 ring-primary" : ""}`}>
            <Stat label={t(c.k)} value={String(c.n)} icon={BellRing} tone="warning" />
          </button>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        {shown.slice(0, limit).map(({ l, sigs }) => {
          const act = recommendedAction(sigs);
          return (
            <Panel key={l.id}>
              <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)_minmax(0,1.2fr)]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2"><span className="font-mono text-xs text-muted-foreground">{l.id}</span><RiskBadge cat={l.cat} /></div>
                  <div className="mt-1 truncate font-medium">{l.borrower}</div>
                  <div className="text-xs text-muted-foreground">{t(l.sector)} · {money(l.amountUZS, lang)} · PD {pct(l.pd)}</div>
                </div>
                <div className="flex flex-wrap content-start gap-1.5">
                  {sigs.map((s) => (
                    <span key={s.key} className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-xs ${SEV[s.severity]}`}>
                      <b className="font-medium">{t(s.key)}</b><span className="font-mono opacity-80">{s.trigger}</span><span className="opacity-70">· {t(s.severity)}</span>
                    </span>
                  ))}
                </div>
                <div className="flex flex-col gap-2 lg:items-end">
                  <div className="text-xs text-muted-foreground">{t("action")}</div>
                  <div className="text-sm font-medium lg:text-right">{t(act)}</div>
                  <div className="flex gap-2">
                    {act === "actRestructure" && <Button asChild size="sm" variant="secondary"><Link to="/rescue" search={{ id: l.id }}>{t("navRescue")}</Link></Button>}
                    <Button size="sm" variant="outline" onClick={() => { logDecision({ type: "tEws", loanId: l.id, details: `${t(act)} — ${sigs.map((s) => t(s.key)).join(", ")}`, impactUZS: 0 }); toast.success(t("logged")); }}>
                      <ClipboardPlus className="size-3.5" />{t("logAction")}
                    </Button>
                  </div>
                </div>
              </div>
            </Panel>
          );
        })}
        {shown.length > limit && <div className="text-center"><Button variant="ghost" onClick={() => setLimit(limit + 30)}>{t("viewAll")} ({shown.length - limit})</Button></div>}
      </div>
    </>
  );
}
