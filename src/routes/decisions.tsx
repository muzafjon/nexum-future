import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck, ShieldX } from "lucide-react";
import { useApp, type Outcome } from "@/lib/store";
import { money } from "@/lib/format";
import { PageHeader, Panel, Stat } from "@/components/nexum/ui";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/decisions")({
  head: () => pageHead("Decision & Outcome Tracker", "Hash-chained audit log of restructuring proposals, overrides and scenarios."),
  component: DecisionsPage,
});
const OC: Record<Outcome, string> = { oPending: "bg-warning/15 text-warning", oApproved: "bg-success/15 text-success", oRejected: "bg-destructive/15 text-destructive" };

function DecisionsPage() {
  const { t, lang, decisions, setOutcome, chainValid } = useApp();
  const saved = decisions.filter((d) => d.type === "tRestructure" && d.outcome === "oApproved").reduce((s, d) => s + d.impactUZS, 0);
  return (
    <>
      <PageHeader title={t("decTitle")} sub={`${decisions.length}`} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label={t("navDecisions")} value={String(decisions.length)} sub={`${decisions.filter((d) => d.outcome === "oPending").length} ${t("oPending").toLowerCase()}`} />
        <Stat label={t("realizedSaving")} value={money(saved, lang)} tone="success" />
        <Stat label={t("hash")} value={chainValid ? t("chainOk") : t("chainBad")} icon={chainValid ? ShieldCheck : ShieldX} tone={chainValid ? "success" : "danger"} />
      </div>
      <Panel className="mt-3">
        {decisions.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{t("noDecisions")}</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr className="border-b"><th className="py-2 pr-3">ID</th><th className="pr-3">{t("time")}</th><th className="pr-3">{t("user")}</th><th className="pr-3">{t("type")}</th><th className="pr-3">{t("details")}</th><th className="pr-3 text-right">Δ ECL</th><th className="pr-3">{t("outcome")}</th><th className="pr-3">{t("hash")}</th></tr></thead>
              <tbody>
                {decisions.map((d) => (
                  <tr key={d.id} className="border-b border-border/60 align-top">
                    <td className="py-2 pr-3 font-mono text-xs">{d.id}</td>
                    <td className="pr-3 font-mono text-xs whitespace-nowrap">{new Date(d.ts).toLocaleString(lang === "en" ? "en-GB" : "ru-RU")}</td>
                    <td className="pr-3 text-xs">{d.user}</td>
                    <td className="pr-3 text-xs whitespace-nowrap">{t(d.type)}{d.loanId && <div className="font-mono text-muted-foreground">{d.loanId}</div>}</td>
                    <td className="max-w-md pr-3 text-xs">{d.details}</td>
                    <td className="pr-3 text-right font-mono text-xs">{d.impactUZS ? money(d.impactUZS, lang) : "—"}</td>
                    <td className="pr-3">
                      <span className={`rounded-sm px-1.5 py-0.5 text-[11px] ${OC[d.outcome]}`}>{t(d.outcome)}</span>
                      {d.outcome === "oPending" && <div className="mt-1 flex gap-1"><Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setOutcome(d.id, "oApproved")}>{t("approve")}</Button><Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setOutcome(d.id, "oRejected")}>{t("reject")}</Button></div>}
                    </td>
                    <td className="pr-3 font-mono text-[11px] text-muted-foreground">{d.hash}<div className="opacity-60">← {d.prevHash}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
