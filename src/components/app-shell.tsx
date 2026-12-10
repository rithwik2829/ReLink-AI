"use client";

import { motion } from "framer-motion";
import {
  Compass,
  LayoutDashboard,
  Moon,
  PlusCircle,
  RotateCcw,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import { useTheme, useToast } from "@/components/providers";
import { Button } from "@/components/ui/button";
import type { DemoActor } from "@/lib/types";
import { cn } from "@/lib/utils";

interface HealthSummary {
  supabase: { configured: boolean; mode: "supabase" | "local-demo" };
  gemini: { configured: boolean; visionModel: string };
  actor: {
    id: string;
    name: string;
    role: string;
    isDemo: boolean;
    isRegisteredSignup?: boolean;
  };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { pushToast } = useToast();

  const [health, setHealth] = React.useState<HealthSummary | null>(null);
  const [actors, setActors] = React.useState<DemoActor[]>([]);
  const [switching, setSwitching] = React.useState(false);
  const [resetting, setResetting] = React.useState(false);

  const loadHealth = React.useCallback(async () => {
    try {
      const [hRes, aRes] = await Promise.all([
        fetch("/api/health", { cache: "no-store" }),
        fetch("/api/auth/demo-actor", { cache: "no-store" }),
      ]);
      if (hRes.ok) {
        setHealth((await hRes.json()) as HealthSummary);
      }
      if (aRes.ok) {
        const aJson = (await aRes.json()) as { availableActors?: DemoActor[] };
        setActors(aJson.availableActors ?? []);
      }
    } catch {
      // Ignore network errors
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [hRes, aRes] = await Promise.all([
          fetch("/api/health", { cache: "no-store" }),
          fetch("/api/auth/demo-actor", { cache: "no-store" }),
        ]);
        if (cancelled) return;
        if (hRes.ok) {
          setHealth((await hRes.json()) as HealthSummary);
        }
        if (aRes.ok) {
          const aJson = (await aRes.json()) as { availableActors?: DemoActor[] };
          setActors(aJson.availableActors ?? []);
        }
      } catch {
        // Ignore network errors
      }
    })();
    const onAuthUpdated = () => {
      void loadHealth();
    };
    window.addEventListener("findr-auth-updated", onAuthUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener("findr-auth-updated", onAuthUpdated);
    };
  }, [loadHealth]);

  async function handleActorChange(actorId: string) {
    setSwitching(true);
    try {
      const res = await fetch("/api/auth/demo-actor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actorId }),
      });
      if (res.ok) {
        await loadHealth();
        router.refresh();
        const chosen = actors.find((a) => a.id === actorId);
        pushToast({
          title: "Demo identity switched",
          description: chosen ? `Active as ${chosen.name}` : "Updated demo session.",
          tone: "info",
        });
      }
    } finally {
      setSwitching(false);
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      if (res.ok) {
        pushToast({
          title: "Demo data reset",
          description: "Restored clean Demo seed cases.",
          tone: "success",
        });
        router.refresh();
      }
    } finally {
      setResetting(false);
    }
  }

  const navItems = [
    { href: "/", label: "Hub", icon: Compass },
    { href: "/report/lost", label: "Report Lost", icon: SearchCheck },
    { href: "/report/found", label: "Report Found", icon: PlusCircle },
    { href: "/staff", label: "Staff Desk", icon: LayoutDashboard },
  ];

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      {/* High-contrast Terracotta & Warm Clay ambient bokeh behind frosted Ivory glass */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-20 left-[8%] h-[420px] w-[420px] rounded-full bg-gradient-to-br from-[#D96B43]/35 to-[#F2B89B]/45 blur-[75px] dark:from-[#C85A32]/50 dark:to-[#8F3719]/40" />
        <div className="absolute top-[16%] right-[4%] h-[380px] w-[380px] rounded-full bg-gradient-to-tr from-[#E89B7C]/40 to-[#F5D6BA]/50 blur-[75px] dark:from-[#D96B43]/40 dark:to-[#E8A284]/25" />
        <div className="absolute top-[48%] left-[34%] h-[360px] w-[360px] rounded-full bg-gradient-to-r from-[#D4653F]/30 to-[#F0C2A4]/40 blur-[80px]" />
        <div className="absolute -bottom-24 left-[12%] h-[420px] w-[420px] rounded-full bg-gradient-to-tr from-[#C85A32]/30 to-[#F3D7C3]/45 blur-[85px]" />
        <div className="absolute top-32 left-[22%] h-44 w-44 rounded-full bg-[#D96B43]/25 blur-2xl" />
        <div className="absolute top-[52%] right-[22%] h-52 w-52 rounded-full bg-[#E89B7C]/30 blur-2xl" />
        <div className="absolute top-24 right-[14%] h-72 w-72 rounded-full border-2 border-[#C85A32]/25 dark:border-[#E8A284]/25" />
        <div className="absolute bottom-32 left-[20%] h-96 w-96 rounded-full border-2 border-[#C85A32]/20 dark:border-[#E8A284]/20" />
      </div>

      {/* Translucent Espresso-Terracotta Demo Bar */}
      {health && health.supabase.mode === "local-demo" && (
        <div className="border-b border-[#C85A32]/25 bg-[#2C150E]/92 px-4 py-1.5 text-[11px] text-[#FAF6F0] backdrop-blur-2xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E89B7C] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#E89B7C]" />
              </span>
              <span>
                <strong className="font-semibold text-[#F4B99E]">Local Demo Mode</strong>
                <span className="hidden text-[#E2C8BA]/80 sm:inline">
                  {" "}
                  — File-backed demo storage (Supabase not configured). Records labelled{" "}
                  <span className="text-white">Demo</span>.
                </span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {actors.length > 0 && (
                <label className="flex items-center gap-1.5">
                  <span className="sr-only">Switch demo identity</span>
                  <select
                    aria-label="Active demo identity"
                    disabled={switching}
                    value={health.actor.id}
                    onChange={(e) => handleActorChange(e.target.value)}
                    className="h-6 rounded-lg border border-[#E8A284]/35 bg-[#C85A32]/30 px-2 text-[11px] font-medium text-[#FAF6F0] backdrop-blur-md transition-colors hover:bg-[#C85A32]/45 focus:outline-none"
                  >
                    {actors.map((a) => (
                      <option key={a.id} value={a.id} className="bg-[#2C150E] text-[#FAF6F0]">
                        {a.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                type="button"
                onClick={handleResetDemo}
                disabled={resetting}
                className="inline-flex h-6 items-center gap-1 rounded-lg border border-[#E8A284]/30 bg-white/10 px-2.5 text-[11px] font-medium text-[#FAF6F0] backdrop-blur-md transition-colors hover:bg-white/20 disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                {resetting ? "Resetting..." : "Reset Demo"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimal Apple iOS Liquid Glass Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#C85A32]/15 bg-[#FAF6F0]/65 backdrop-blur-2xl backdrop-saturate-200 shadow-[inset_0_-1px_0_rgba(255,255,255,0.65)] dark:border-[#E8A284]/15 dark:bg-[#180C08]/65 dark:shadow-[inset_0_1px_0_rgba(255,246,238,0.1)]">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
          <Link href="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[13px] border border-white/45 bg-gradient-to-br from-[#C85A32] to-[#A6421E] text-[#FAF6F0] shadow-[0_6px_18px_-4px_rgba(200,90,50,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] transition-transform duration-200 group-hover:scale-105">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg font-bold tracking-[-0.03em] text-[#2C150E] dark:text-[#FAF6F0]">
                ReLink AI
              </span>
              <span className="hidden text-[11px] font-medium text-[#8F3719]/75 sm:inline dark:text-[#E8A284]">
                Terracotta Glass
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/signup"
              data-magnetic="true"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold backdrop-blur-xl transition-all",
                pathname === "/signup"
                  ? "border-[#C85A32] bg-gradient-to-r from-[#C85A32] to-[#D96B43] text-[#FAF6F0] shadow-[0_6px_16px_-4px_rgba(200,90,50,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]"
                  : "border-[#C85A32]/30 bg-white/75 text-[#2C150E] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:border-[#C85A32]/60 hover:bg-white dark:border-[#E8A284]/25 dark:bg-[#24110B]/65 dark:text-[#FAF6F0] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:bg-[#331810]"
              )}
            >
              {health?.actor.isRegisteredSignup ? (
                <>
                  <UserCheck
                    className={cn(
                      "h-3.5 w-3.5",
                      pathname === "/signup"
                        ? "text-[#FAF6F0]"
                        : "text-[#C85A32] dark:text-[#E8A284]"
                    )}
                  />
                  <span className="max-w-[110px] truncate">
                    {health.actor.name.replace(/\s*\(Demo\)$/, "")}
                  </span>
                </>
              ) : (
                <>
                  <UserPlus
                    className={cn(
                      "h-3.5 w-3.5",
                      pathname === "/signup"
                        ? "text-[#FAF6F0]"
                        : "text-[#C85A32] dark:text-[#E8A284]"
                    )}
                  />
                  <span>Sign Up</span>
                </>
              )}
            </Link>

            {health && (
              <Link
                href="/status"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C85A32]/25 bg-white/70 px-3 py-1.5 text-xs font-medium text-[#2C150E] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all hover:bg-white/95 dark:border-[#E8A284]/25 dark:bg-[#24110B]/65 dark:text-[#FAF6F0] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] dark:hover:bg-[#331810]"
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    health.gemini.configured ? "bg-emerald-500" : "bg-[#C85A32]"
                  )}
                />
                <Sparkles className="h-3 w-3 text-[#C85A32] dark:text-[#E8A284]" />
                <span className="hidden sm:inline">
                  {health.gemini.configured ? "Gemini Active" : "AI Not Configured"}
                </span>
                <span className="sm:hidden">{health.gemini.configured ? "AI On" : "AI Off"}</span>
              </Link>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="rounded-full"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-32 sm:px-6 sm:pb-36 lg:px-8">
        {children}
      </main>

      {/* Bottom Floating Apple iOS Liquid Glass Dock Hover Card */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-40 flex justify-center px-3 sm:bottom-5">
        <nav
          aria-label="Primary"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
            e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
          }}
          className="ios-dock-glass group/dock pointer-events-auto relative isolate flex w-full max-w-[440px] items-center justify-between gap-1 overflow-hidden rounded-[28px] p-1.5 sm:w-auto sm:max-w-none sm:gap-1.5 sm:rounded-[32px] sm:p-2"
        >
          {/* Specular pointer-tracking Terracotta + Ivory glass reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover/dock:opacity-100"
            style={{
              background:
                "radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.72), rgba(200, 90, 50, 0.18) 45%, transparent 75%)",
            }}
          />

          {navItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-magnetic="true"
                className={cn(
                  "group/tab relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[22px] px-2 py-2 text-[11px] font-semibold tracking-[-0.01em] transition-all duration-200 sm:flex-none sm:flex-row sm:gap-2 sm:rounded-[24px] sm:px-5 sm:py-2.5 sm:text-xs",
                  active
                    ? "text-[#FAF6F0]"
                    : "text-[#6E4538] hover:bg-[#C85A32]/10 hover:text-[#2C150E] dark:text-[#E2C8BA] dark:hover:bg-white/[0.08] dark:hover:text-[#FAF6F0]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="findr-ios-dock-pill"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 z-0 rounded-[22px] bg-gradient-to-b from-[#D96B43] to-[#C85A32] shadow-[0_6px_18px_-3px_rgba(200,90,50,0.5),inset_0_1px_1px_rgba(255,255,255,0.52)] sm:rounded-[24px]"
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 h-4 w-4 transition-transform duration-200 group-hover/tab:-translate-y-0.5 group-hover/tab:scale-110 sm:h-4 sm:w-4",
                    active ? "text-[#FAF6F0]" : "text-[#8F3719] dark:text-[#E8A284]"
                  )}
                />
                <span className="relative z-10 whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
