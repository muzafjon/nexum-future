import { useMemo } from "react";
import { useApp } from "@/lib/store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { pct } from "@/lib/format";

export function LoanPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { t, loans } = useApp();
  const opts = useMemo(() => {
    const top = [...loans].filter((l) => !l.npl).sort((a, b) => b.pd * b.amountUZS - a.pd * a.amountUZS).slice(0, 60);
    const cur = loans.find((l) => l.id === value);
    return cur && !top.includes(cur) ? [cur, ...top] : top;
  }, [loans, value]);
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full sm:w-80" aria-label={t("selectLoan")}><SelectValue placeholder={t("selectLoan")} /></SelectTrigger>
      <SelectContent>
        {opts.map((l) => <SelectItem key={l.id} value={l.id}><span className="font-mono text-xs">{l.id}</span> · {l.borrower} · {pct(l.pd)}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
export function useDefaultLoanId() {
  const { loans } = useApp();
  return useMemo(() => [...loans].filter((l) => !l.npl && l.dpd > 0).sort((a, b) => b.pd * b.amountUZS - a.pd * a.amountUZS)[0]?.id ?? loans[0]?.id ?? "", [loans]);
}
