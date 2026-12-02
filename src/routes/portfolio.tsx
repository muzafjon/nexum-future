import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { useApp } from "@/lib/store";
import { money, pct } from "@/lib/format";
import { RISK_CATS, SECTORS, type Scored } from "@/lib/portfolio";
import { PageHeader, Panel, RiskBadge } from "@/components/nexum/ui";
import { pageHead } from "@/lib/head";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { TKey } from "@/lib/i18n-dict";

export const Route = createFileRoute("/portfolio")({
  head: () => pageHead("Credit Portfolio", "Search, filter and sort 1,200 synthetic loan records with PD, ECL and NPL status."),
  component: PortfolioPage,
});

type SortKey = "id" | "borrower" | "amountUZS" | "rate" | "dti" | "dpd" | "pd" | "ecl";
const COLS: { k: SortKey; label: TKey; right?: boolean }[] = [
  { k: "id", label: "id" }, { k: "borrower", label: "borrower" }, { k: "amountUZS", label: "amount", right: true },
  { k: "rate", label: "rate", right: true }, { k: "dti", label: "dti", right: true }, { k: "dpd", label: "dpd", right: true },
  { k: "pd", label: "pd", right: true }, { k: "ecl", label: "ecl", right: true },
];
const PAGE = 25;

function PortfolioPage() {
  const { t, lang, loans, overrides } = useApp();
  const [q, setQ] = useState(""); const [sector, setSector] = useState("all"); const [risk, setRisk] = useState("all"); const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "pd", dir: -1 }); const [page, setPage] = useState(1);
  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const f = loans.filter((l) => (!qq || l.id.toLowerCase().includes(qq) || l.borrower.toLowerCase().includes(qq)) && (sector === "all" || l.sector === sector)
      && (risk === "all" || (overrides[l.id]?.cat ?? l.cat) === risk) && (status === "all" || (status === "npl") === l.npl));
    return f.sort((a, b) => { const x = a[sort.k], y = b[sort.k]; return (x < y ? -1 : x > y ? 1 : 0) * sort.dir; });
  }, [loans, q, sector, risk, status, sort, overrides]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE)); const cur = Math.min(page, pages);
  const view = rows.slice((cur - 1) * PAGE, cur * PAGE);
  const reset = () => setPage(1);
  const amt = (l: Scored) => l.currency === "USD" ? `$${l.amount.toLocaleString("en-US")}` : money(l.amount, lang, "");
  return (
    <>
      <PageHeader title={t("navPortfolio")} sub={`${rows.length} / ${loans.length} ${t("rows")}`} />
      <Panel>
        <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <Input placeholder={t("search")} value={q} onChange={(e) => { setQ(e.target.value); reset(); }} />
          <Select value={sector} onValueChange={(v) => { setSector(v); reset(); }}><SelectTrigger aria-label={t("sector")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("allSectors")}</SelectItem>{SECTORS.map((s) => <SelectItem key={s} value={s}>{t(s)}</SelectItem>)}</SelectContent></Select>
          <Select value={risk} onValueChange={(v) => { setRisk(v); reset(); }}><SelectTrigger aria-label={t("risk")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("allRisks")}</SelectItem>{RISK_CATS.map((s) => <SelectItem key={s} value={s}>{t(s)}</SelectItem>)}</SelectContent></Select>
          <Select value={status} onValueChange={(v) => { setStatus(v); reset(); }}><SelectTrigger aria-label={t("status")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{t("allStatus")}</SelectItem><SelectItem value="performing">{t("performing")}</SelectItem><SelectItem value="npl">{t("npl")}</SelectItem></SelectContent></Select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                {COLS.map((c) => (
                  <th key={c.k} className={`py-2 pr-3 font-medium ${c.right ? "text-right" : "text-left"}`}>
                    <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => setSort((s) => ({ k: c.k, dir: s.k === c.k ? (s.dir === 1 ? -1 : 1) : -1 }))}>
                      {t(c.label)}{sort.k === c.k && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                    </button>
                  </th>
                ))}
                <th className="pr-3 text-left font-medium">{t("sector")}</th><th className="pr-3 text-left font-medium">{t("stage")}</th><th className="pr-3 text-left font-medium">{t("risk")}</th><th />
              </tr>
            </thead>
            <tbody>
              {view.map((l) => {
                const ov = overrides[l.id];
                return (
                  <tr key={l.id} className="border-b border-border/60 hover:bg-muted/40">
                    <td className="py-1.5 pr-3 font-mono text-xs">{l.id}</td>
                    <td className="max-w-52 truncate pr-3">{l.borrower}</td>
                    <td className="pr-3 text-right font-mono text-xs">{amt(l)} <span className="text-muted-foreground">{l.currency}</span></td>
                    <td className="pr-3 text-right font-mono text-xs">{l.rate}%</td>
                    <td className={`pr-3 text-right font-mono text-xs ${l.dti > 0.6 ? "text-destructive" : ""}`}>{pct(l.dti, 0)}</td>
                    <td className={`pr-3 text-right font-mono text-xs ${l.dpd > 90 ? "text-destructive" : l.dpd > 0 ? "text-warning" : ""}`}>{l.dpd}</td>
                    <td className="pr-3 text-right font-mono text-xs">{pct(l.pd)}</td>
                    <td className="pr-3 text-right font-mono text-xs">{money(l.ecl, lang, "")}</td>
                    <td className="pr-3 text-xs text-muted-foreground">{t(l.sector)}</td>
                    <td className="pr-3 font-mono text-xs">S{l.stage}</td>
                    <td className="pr-3"><div className="flex items-center gap-1"><RiskBadge cat={ov?.cat ?? l.cat} />{ov && <span className="text-[10px] text-muted-foreground">✎</span>}</div></td>
                    <td className="space-x-2 whitespace-nowrap text-right text-xs"><Link to="/explain" search={{ id: l.id }} className="text-primary">XAI</Link><Link to="/rescue" search={{ id: l.id }} className="text-primary">Rescue</Link></td>
                  </tr>
                );
              })}
              {view.length === 0 && <tr><td colSpan={12} className="py-10 text-center text-muted-foreground">{t("noResults")}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-end gap-2 text-xs text-muted-foreground">
          <span>{t("page")} {cur} {t("of")} {pages}</span>
          <Button variant="outline" size="icon" className="size-8" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous"><ChevronLeft className="size-4" /></Button>
          <Button variant="outline" size="icon" className="size-8" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next"><ChevronRight className="size-4" /></Button>
        </div>
      </Panel>
    </>
  );
}
