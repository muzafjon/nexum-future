import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { AlertTriangle, ArrowRight, Banknote, Gauge, PieChart as PieIcon, ShieldAlert } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApp } from "@/lib/store";
import { money, pct } from "@/lib/format";
import { nplTrend, RISK_CATS, SECTORS, summarize, BASE_CAR } from "@/lib/portfolio";
import { CHART, PageHeader, Panel, RiskBadge, Stat, tooltipStyle } from "@/components/nexum/ui";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => pageHead("Command Center", "Portfolio health, NPL trend, ECL allowance and high-risk sector alerts."),
  component: Dashboard,
});

const CAT_COLORS = ["var(--success)", "var(--info)", "var(--warning)", "var(--destructive)"];

function Dashboard() {
  const { t, lang, loans } = useApp();
  const s = useMemo(() => summarize(loans), [loans]);
  const trend = useMemo(() => nplTrend(s.nplRatio).map((d) => ({ ...d, npl: +(d.npl * 100).toFixed(2) })), [s]);
  const sectors = useMemo(() => SECTORS.map((sec) => {
    const ss = summarize(loans.filter((l) => l.sector === sec));
    return { sector: sec, name: t(sec), exposure: +(ss.exposure / 1e9).toFixed(0), npl: ss.nplRatio, ecl: ss.ecl };
  }), [loans, t]);
  const alerts = [...sectors].sort((a, b) => b.npl - a.npl).filter((x) => x.npl > s.nplRatio).slice(0, 4);
  const top = useMemo(() => [...loans].filter((l) => !l.npl).sort((a, b) => b.pd * b.amountUZS - a.pd * a.amountUZS).slice(0, 6), [loans]);
  const mix = RISK_CATS.map((c) => ({ name: t(c), value: s.byCat[c] }));
  const delta = (trend.at(-1)?.npl ?? 0) - (trend[0]?.npl ?? 0);

  return (
    <>
      <PageHeader title={t("navDashboard")} sub={t("slogan")} actions={<Button asChild size="sm"><Link to="/early-warning"><AlertTriangle className="size-4" />{t("navEws")}</Link></Button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("totalExposure")} value={money(s.exposure, lang)} sub={`${s.count} ${t("loansCount").toLowerCase()}`} icon={Banknote} />
        <Stat label={t("nplRatio")} value={pct(s.nplRatio, 2)} sub={<span className="text-destructive">▲ {delta.toFixed(2)} pp · 12m</span>} icon={ShieldAlert} tone="danger" />
        <Stat label={t("eclTotal")} value={money(s.ecl, lang)} sub={pct(s.ecl / s.exposure, 2)} icon={PieIcon} tone="warning" />
        <Stat label={t("car")} value={pct(BASE_CAR)} sub={t("minCar")} icon={Gauge} tone="success" />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel title={t("nplTrend")} className="lg:col-span-2">
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--destructive)" stopOpacity={0.35} /><stop offset="1" stopColor="var(--destructive)" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke={CHART.grid} vertical={false} />
                <XAxis dataKey="m" stroke={CHART.axis} fontSize={11} tickLine={false} />
                <YAxis stroke={CHART.axis} fontSize={11} tickLine={false} unit="%" width={40} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area dataKey="npl" name={t("nplRatio")} stroke="var(--destructive)" fill="url(#g)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t("riskMix")}>
          <div className="h-48">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={mix} dataKey="value" innerRadius={48} outerRadius={78} paddingAngle={2} stroke="none">
                  {mix.map((_, i) => <Cell key={i} fill={CAT_COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {RISK_CATS.map((c) => <div key={c} className="flex items-center justify-between gap-2"><RiskBadge cat={c} /><span className="font-mono">{s.byCat[c]}</span></div>)}
          </div>
        </Panel>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel title={t("sectorExposure")} className="lg:col-span-2">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={sectors} margin={{ bottom: 30 }}>
                <CartesianGrid stroke={CHART.grid} vertical={false} />
                <XAxis dataKey="name" stroke={CHART.axis} fontSize={10} angle={-25} textAnchor="end" interval={0} tickLine={false} />
                <YAxis stroke={CHART.axis} fontSize={11} tickLine={false} width={50} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v.toLocaleString()} ${t("bn")} UZS`} />
                <Bar dataKey="exposure" name={t("totalExposure")} radius={[3, 3, 0, 0]}>
                  {sectors.map((x) => <Cell key={x.sector} fill={x.npl > s.nplRatio * 1.3 ? "var(--destructive)" : "var(--chart-1)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title={t("sectorAlerts")}>
          <ul className="space-y-2">
            {alerts.map((a) => (
              <li key={a.sector} className="rounded-md border border-destructive/25 bg-destructive/5 p-3">
                <div className="flex items-center justify-between gap-2 text-sm font-medium"><span className="truncate">{a.name}</span><span className="font-mono text-destructive">{pct(a.npl, 2)}</span></div>
                <div className="mt-1 text-xs text-muted-foreground">{t("eclTotal")}: {money(a.ecl, lang)}</div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel title={t("topRisk")} className="mt-3" right={<Link to="/portfolio" className="flex items-center gap-1 text-xs text-primary">{t("viewAll")}<ArrowRight className="size-3" /></Link>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2 pr-3">{t("id")}</th><th className="pr-3">{t("borrower")}</th><th className="pr-3">{t("sector")}</th><th className="pr-3 text-right">{t("amount")}</th><th className="pr-3 text-right">{t("pd")}</th><th className="pr-3">{t("risk")}</th><th /></tr></thead>
            <tbody>
              {top.map((l) => (
                <tr key={l.id} className="border-t">
                  <td className="py-2 pr-3 font-mono text-xs">{l.id}</td><td className="max-w-48 truncate pr-3">{l.borrower}</td><td className="pr-3 text-muted-foreground">{t(l.sector)}</td>
                  <td className="pr-3 text-right font-mono">{money(l.amountUZS, lang)}</td><td className="pr-3 text-right font-mono">{pct(l.pd)}</td><td className="pr-3"><RiskBadge cat={l.cat} /></td>
                  <td className="text-right"><Link to="/explain" search={{ id: l.id }} className="text-xs text-primary">{t("inspect")}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
