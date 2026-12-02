import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bot, Send } from "lucide-react";
import { useApp } from "@/lib/store";
import { money, pct } from "@/lib/format";
import { generatePortfolio, runStress, SECTORS, summarize } from "@/lib/portfolio";
import { PageHeader, Panel } from "@/components/nexum/ui";
import { pageHead } from "@/lib/head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TKey } from "@/lib/i18n-dict";

export const Route = createFileRoute("/copilot")({
  head: () => pageHead("Executive AI Copilot", "Ask about portfolio health, risky sectors and stress scenarios."),
  component: CopilotPage,
});

function CopilotPage() {
  const { t, lang, loans } = useApp();
  const [msgs, setMsgs] = useState<{ me: boolean; text: string }[]>([]);
  const [q, setQ] = useState("");
  const answer = (text: string): string => {
    const s = summarize(loans); const x = text.toLowerCase();
    if (/(sector|tarmoq|отрасл)/.test(x)) {
      const r = SECTORS.map((k) => ({ k, n: summarize(loans.filter((l) => l.sector === k)).nplRatio })).sort((a, b) => b.n - a.n).slice(0, 3);
      return r.map((y) => `${t(y.k)}: ${t("nplRatio")} ${pct(y.n, 2)}`).join("\n");
    }
    if (/(top|5|eng xavfli|топ)/.test(x)) return [...loans].filter((l) => !l.npl).sort((a, b) => b.pd * b.amountUZS - a.pd * a.amountUZS).slice(0, 5).map((l) => `${l.id} · ${l.borrower} · PD ${pct(l.pd)} · ${money(l.amountUZS, lang)}`).join("\n");
    if (/(deval|девал|%)/.test(x)) {
      const n = Number(x.match(/(\d+)\s*%/)?.[1] ?? 20);
      const r = runStress(generatePortfolio(), { devaluation: n, rateHikeBp: 0, agriShock: 0, constShock: 0 });
      return `${t("shockDeval")} ${n}% → ${t("nplRatio")} ${pct(r.base.nplRatio, 2)} → ${pct(r.stressed.nplRatio, 2)}; ${t("car")} ${pct(r.carStressed)}; ${t("eclTotal")} +${money(r.stressed.ecl - r.base.ecl, lang)}`;
    }
    if (/(ecl|zaxira|резерв)/.test(x)) return `${t("eclTotal")}: ${money(s.ecl, lang)} (${pct(s.ecl / s.exposure, 2)})`;
    return `${t("totalExposure")}: ${money(s.exposure, lang)}\n${t("nplRatio")}: ${pct(s.nplRatio, 2)}\n${t("eclTotal")}: ${money(s.ecl, lang)}\n${t("highRiskCount")}: ${s.byCat.High + s.byCat.Critical}`;
  };
  const ask = (text: string) => { if (!text.trim()) return; setMsgs((m) => [...m, { me: true, text }, { me: false, text: answer(text) }]); setQ(""); };
  const qs: TKey[] = ["q1", "q2", "q3", "q4", "q5"];
  return (
    <>
      <PageHeader title={t("copTitle")} sub={t("copNote")} />
      <Panel>
        <div className="mb-3 flex flex-wrap gap-2">{qs.map((k) => <Button key={k} size="sm" variant="outline" onClick={() => ask(t(k))}>{t(k)}</Button>)}</div>
        <div className="min-h-64 space-y-3">
          {msgs.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">{t("copHint")}</p>}
          {msgs.map((m, i) => (
            <div key={i} className={`flex gap-2 ${m.me ? "justify-end" : ""}`}>
              {!m.me && <Bot className="mt-1 size-4 shrink-0 text-primary" />}
              <div className={`max-w-[85%] whitespace-pre-line rounded-lg px-3 py-2 text-sm ${m.me ? "bg-primary text-primary-foreground" : "bg-muted font-mono text-xs"}`}>{m.text}</div>
            </div>
          ))}
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("copPlaceholder")} maxLength={300} />
          <Button type="submit"><Send className="size-4" />{t("send")}</Button>
        </form>
      </Panel>
    </>
  );
}
