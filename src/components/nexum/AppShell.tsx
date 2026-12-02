import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Activity, AlertTriangle, Bot, Brain, ClipboardList, FileSearch, LayoutDashboard, LifeBuoy, Menu, Moon, RotateCcw, Sun, Table2, Waves } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import type { TKey } from "@/lib/i18n-dict";
import type { Lang } from "@/lib/i18n-dict";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Logo } from "./Logo";

const NAV: { to: string; key: TKey; icon: typeof Activity }[] = [
  { to: "/", key: "navDashboard", icon: LayoutDashboard },
  { to: "/case", key: "navCase", icon: FileSearch },
  { to: "/portfolio", key: "navPortfolio", icon: Table2 },
  { to: "/early-warning", key: "navEws", icon: AlertTriangle },
  { to: "/explain", key: "navXai", icon: Brain },
  { to: "/rescue", key: "navRescue", icon: LifeBuoy },
  { to: "/twin", key: "navTwin", icon: Waves },
  { to: "/decisions", key: "navDecisions", icon: ClipboardList },
  { to: "/copilot", key: "navCopilot", icon: Bot },
];

function Nav({ onNav }: { onNav?: () => void }) {
  const { t } = useApp();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => (
        <Link key={n.to} to={n.to} onClick={onNav} activeOptions={{ exact: n.to === "/" }}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
          activeProps={{ className: "bg-sidebar-accent !text-sidebar-primary font-medium" }}>
          <n.icon className="size-4 shrink-0" />
          <span className="truncate">{t(n.key)}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AppShell({ children, demoMode }: { children: ReactNode; demoMode: boolean }) {
  const { t, lang, setLang, theme, toggleTheme, resetDemo } = useApp();
  const [open, setOpen] = useState(false);
  const brand = (
    <div className="flex items-center gap-2.5 px-3">
      <Logo className="size-8 shrink-0" />
      <div className="min-w-0">
        <div className="font-display text-base font-semibold tracking-tight">NEXUM AI</div>
        <div className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">{t("slogan")}</div>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-6 border-r border-sidebar-border bg-sidebar py-5 lg:flex">
        {brand}
        <div className="px-2"><Nav /></div>
        <div className="mt-auto px-5 text-[11px] leading-relaxed text-muted-foreground">{t("appSub")} · v3.0</div>
      </aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 bg-sidebar p-0 py-5">
          <SheetTitle className="sr-only">NEXUM AI</SheetTitle>
          <div className="flex flex-col gap-6">{brand}<div className="px-2"><Nav onNav={() => setOpen(false)} /></div></div>
        </SheetContent>
      </Sheet>
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Menu"><Menu className="size-5" /></Button>
          <div className="lg:hidden"><Logo className="size-7" /></div>
          {demoMode && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="rounded-sm border border-warning/40 bg-warning/15 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-widest text-warning">{t("demo")}</span>
              </TooltipTrigger>
              <TooltipContent>{t("demoTip")}</TooltipContent>
            </Tooltip>
          )}
          <div className="ml-auto flex items-center gap-1.5">
            {demoMode && (
              <Button variant="outline" size="sm" onClick={() => { resetDemo(); toast.success(t("resetDone")); }}>
                <RotateCcw className="size-3.5" /><span className="hidden sm:inline">{t("resetDemo")}</span>
              </Button>
            )}
            <div className="flex rounded-md border p-0.5" role="group" aria-label="Language">
              {(["uz", "ru", "en"] as Lang[]).map((l) => (
                <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
                  className={`rounded-sm px-2 py-1 font-mono text-[11px] uppercase ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>
              ))}
            </div>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={t("theme")}>
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-3 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
