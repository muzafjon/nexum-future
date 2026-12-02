import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ClipboardPlus } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { money, pct } from "@/lib/format";
import { generatePortfolio, runStress, type Shock } from "@/lib/portfolio";
import { CHART, PageHeader, Panel, Stat, tooltipStyle } from "@/components/nexum/ui";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

export const Route = createFileRoute("/twin")({
  head: () => pageHead("Financial Digital Twin", "Stress-test the portfolio against devaluation, rate hikes and sector shocks."),
  component: TwinPage,
});
const PRESETS: { key: "pBase" | "pMild" | "pSevere"; s: Shock }[] = [
  { key: "pBase", s: { devaluation: 0, rateHikeBp: 0, agriShock: 0, constShock: 0 } },
  { key: "pMild", s: { devaluation: 15, rateHikeBp: 200, agriShock: 10, constShock: 10 } },
  { key: "pSevere", s: { devaluation: 35, rateHikeBp: 500, agriShock: 30, constShock: 25 } },
];
let raw: ReturnType<typeof generatePortfolio> | null = null;

function TwinPage() {
  const { t, lang, logDecision } = useApp();
  const [s, setS] = useState<Shock>(PRESETS[1]!.s);
  const loans = useMemo(() => (raw ??= generatePortfolio()), []);
  const r = useMemo(() => runStress(loans, s), [loans, s]);
  const bySector = r.bySector.map((x) => ({ name: t(x.sector), base: +(x.base * 100).toFixed(2), stressed: +(x.stressed * 100).toFixed(2) }));
  const ctl = (label: string, k: keyof Shock, max: number, step: number, unit: string) => (
    <div>
      <div className="mb-2 flex justify-between text-sm"><span>{label}</span><span className="font-mono text-primary">{s[k]}{unit}</span></div>
      <Slider value={[s[k]]} min={0} max={max} step={step} onValueChange={(v) => setS({ ...s, [k]: v[0] ?? 0 })} aria-label={label} />
    </div>
  );
  const carBreach = r.carStressed < 0.13;
  return (
    <>
      <PageHeader title={t("twinTitle")} sub={t("navTwin")} actions={
        <Button variant="outline" size="sm" onClick={() => { logDecision({ type: "tStress", details: `Deval ${s.devaluation}%, +${s.rateHikeBp}bp, Agri ${s.agriShock}%, Constr ${s.constShock}% → NPL ${pct(r.stressed.nplRatio, 2)}, CAR ${pct(r.carStressed)}`, impactUZS: Math.round(r.stressed.ecl - r.base.ecl), outcome: "oApproved" }); toast.success(t("logged")); }}>
          <ClipboardPlus className="size-4" />{t("saveScenario")}
        </Button>} />
      <div className="grid gap-3 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Panel title={t("presets")}>
          <div className="mb-6 grid grid-cols-3 gap-1.5">
            {PRESETS.map((p) => <Button key={p.key} size="sm" variant={JSON.stringify(p.s) === JSON.stringify(s) ? "default" : "outline"} onClick={() => setS(p.s)}>{t(p.key)}</Button>)}
          </div>
          <div className="space-y-6">
            {ctl(t("shockDeval"), "devaluation", 60, 5, "%")}
            {ctl(t("shockRate"), "rateHikeBp", 1000, 50, "")}
            {ctl(t("shockAgri"), "agriShock", 50, 5, "%")}
            {ctl(t("shockConst"), "constShock", 50, 5, "%")}
          </div>
        </Panel>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label={`${t("nplRatio")} · ${t("stressed")}`} value={pct(r.stressed.nplRatio, 2)} sub={`${t("pBase")}: ${pct(r.base.nplRatio, 2)}`} tone="danger" />
            <Stat label={`${t("eclTotal")} · ${t("stressed")}`} value={money(r.stressed.ecl, lang)} sub={`+${money(r.stressed.ecl - r.base.ecl, lang)}`} tone="warning" />
            <Stat label={`${t("car")} · ${t("stressed")}`} value={pct(r.carStressed)} sub={<span className={carBreach ? "text-destructive" : ""}>{t("minCar")}</span>} tone={carBreach ? "danger" : "success"} />
            <Stat label={`${t("totalExposure")} · ${t("stressed")}`} value={money(r.stressed.exposure, lang)} sub={`${t("pBase")}: ${money(r.base.exposure, lang)}`} />
          </div>
          <Panel title={t("sectorImpact")}>
            <div className="h-80">
              <ResponsiveContainer>
                <BarChart data={bySector} margin={{ bottom: 30 }}>
                  <CartesianGrid stroke={CHART.grid} vertical={false} />
                  <XAxis dataKey="name" stroke={CHART.axis} fontSize={10} angle={-25} textAnchor="end" interval={0} tickLine={false} />
                  <YAxis stroke={CHART.axis} fontSize={11} unit="%" width={44} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="base" name={t("pBase")} fill="var(--chart-2)" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="stressed" name={t("stressed")} fill="var(--destructive)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
