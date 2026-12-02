import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Lightbulb, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { useApp } from "@/lib/store";
import { CHART, PageHeader, Panel, Stat, tooltipStyle } from "@/components/nexum/ui";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/case")({
  head: () => pageHead("Aloqabank Case Study", "Reference analysis of 2026 NPL growth at Aloqabank: 477B to 810B UZS on a 23.15T portfolio."),
  component: CasePage,
});

// Reference figures as stated in the project brief (public CBU / bank disclosures).
const NPL = [
  { q: "2025 Q4", npl: 477, allowance: 690 },
  { q: "2026 Q1", npl: 560, allowance: 742 },
  { q: "2026 Q2", npl: 655, allowance: 801 },
  { q: "2026 Q3", npl: 740, allowance: 868 },
  { q: "2026 Q4", npl: 810, allowance: 930 },
];
const SOURCES = [
  { name: "Central Bank of Uzbekistan — banking sector statistics", url: "https://cbu.uz/en/statistics/bankstats/" },
  { name: "Aloqabank — financial statements & disclosures", url: "https://aloqabank.uz/en/" },
  { name: "openinfo.uz — issuer disclosures", url: "https://openinfo.uz/" },
];

function CasePage() {
  const { t } = useApp();
  return (
    <>
      <PageHeader title={t("caseTitle")} sub={t("caseIntro")} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("casePortfolio")} value={`23.15 ${t("tn")}`} sub="UZS" />
        <Stat label={t("nplVolume")} value={`810 ${t("bn")}`} sub={`477 → 810 ${t("bn")} UZS`} tone="danger" icon={TrendingUp} />
        <Stat label={t("caseNplGrowth")} value="+69.8%" tone="danger" />
        <Stat label={t("nplRatio")} value="3.5%" sub="810 / 23,150" tone="warning" />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel title={t("caseAllowance")} className="lg:col-span-2">
          <div className="h-72">
            <ResponsiveContainer>
              <ComposedChart data={NPL}>
                <CartesianGrid stroke={CHART.grid} vertical={false} />
                <XAxis dataKey="q" stroke={CHART.axis} fontSize={11} tickLine={false} />
                <YAxis stroke={CHART.axis} fontSize={11} tickLine={false} width={44} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => `${v} ${t("bn")} UZS`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="npl" name={t("nplVolume")} fill="var(--destructive)" radius={[3, 3, 0, 0]} />
                <Line dataKey="allowance" name={t("eclTotal")} stroke="var(--chart-1)" strokeWidth={2} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t("refNote")} Q1–Q3 2026 and allowance values are interpolated for illustration.</p>
        </Panel>
        <div className="space-y-3">
          <Panel title={t("caseProblem")}><p className="text-sm leading-relaxed">{t("caseProblemText")}</p></Panel>
          <Panel title={t("caseSolution")}><div className="flex gap-2 text-sm leading-relaxed"><Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" /><p>{t("caseSolutionText")}</p></div></Panel>
        </div>
      </div>
      <Panel title={t("sources")} className="mt-3">
        <ul className="space-y-2 text-sm">
          {SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">{s.name}<ExternalLink className="size-3" /></a></li>)}
        </ul>
      </Panel>
    </>
  );
}
