import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useApp } from "@/lib/store";
import type { RiskCat } from "@/lib/portfolio";

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {actions}
    </div>
  );
}
export function Panel({ title, children, className = "", right }: { title?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={`rounded-lg border bg-card p-4 text-card-foreground ${className}`}>
      {title && <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-sm font-medium text-muted-foreground">{title}</h2>{right}</div>}
      {children}
    </section>
  );
}
export function Stat({ label, value, sub, icon: Icon, tone = "default" }: { label: string; value: string; sub?: ReactNode; icon?: LucideIcon; tone?: "default" | "danger" | "warning" | "success" }) {
  const toneCls = { default: "text-primary", danger: "text-destructive", warning: "text-warning", success: "text-success" }[tone];
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span className="truncate">{label}</span>{Icon && <Icon className={`size-4 shrink-0 ${toneCls}`} />}</div>
      <div className="mt-2 font-mono text-xl font-semibold tabular-nums sm:text-2xl">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}
const RISK_CLS: Record<RiskCat, string> = {
  Low: "bg-success/15 text-success border-success/30",
  Medium: "bg-info/15 text-info border-info/30",
  High: "bg-warning/15 text-warning border-warning/30",
  Critical: "bg-destructive/15 text-destructive border-destructive/30",
};
export function RiskBadge({ cat }: { cat: RiskCat }) {
  const { t } = useApp();
  return <span className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[11px] font-medium ${RISK_CLS[cat]}`}>{t(cat)}</span>;
}
export const CHART = { grid: "var(--border)", axis: "var(--muted-foreground)" };
export const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, color: "var(--popover-foreground)", fontSize: 12 };
