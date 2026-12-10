import { ArrowLeft, CheckCircle2, Database, Server, Sparkles, XCircle } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getConfigStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function SystemStatusPage() {
  const status = getConfigStatus();

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Recovery Hub
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white">
            System &amp; Integration Status
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live server configuration diagnostics. Missing credentials fall back transparently
            without fabricated AI or database claims.
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Storage &amp; Auth
              </CardTitle>
              <Badge variant={status.supabase.configured ? "emerald" : "amber"}>
                {status.supabase.configured ? "Supabase Connected" : "Local Demo Mode"}
              </Badge>
            </div>
            <CardDescription>
              {status.supabase.configured
                ? "Using hosted Supabase Postgres + pgvector, Auth, and RLS."
                : "Supabase env vars missing. Using clearly labelled local file-backed demo store."}
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-slate-600 dark:text-slate-400">
            {status.supabase.configured ? (
              <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> All Supabase variables present.
              </p>
            ) : (
              <div className="space-y-2 rounded-xl border border-[#C85A32]/20 bg-white/50 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]">
                {status.supabase.hasUrlAndAnonKey && (
                  <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Connected URL &amp; Publishable Key (
                      <code className="font-mono">{status.supabase.projectHost}</code>)
                    </span>
                  </p>
                )}
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  Missing in <code className="font-mono">.env.local</code>:
                </p>
                <ul className="list-disc space-y-0.5 pl-4 font-mono text-[11px]">
                  {status.supabase.missingVars.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Gemini AI Agents
              </CardTitle>
              <Badge variant={status.gemini.configured ? "emerald" : "neutral"}>
                {status.gemini.configured ? "Configured" : "AI Not Configured"}
              </Badge>
            </div>
            <CardDescription>
              {status.gemini.configured
                ? "Real Gemini multimodal vision, embeddings, and verification enabled."
                : "GEMINI_API_KEY not set. Deterministic matching and server-side verification active."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="space-y-1 rounded-xl border border-slate-900/[0.06] bg-slate-50/80 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]">
              <p className="flex items-center gap-1.5">
                {status.gemini.configured ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-slate-400" />
                )}
                <span>
                  Vision Model: <code className="font-mono">{status.gemini.visionModel}</code>
                </span>
              </p>
              <p className="pl-5.5">
                Reasoning Model: <code className="font-mono">{status.gemini.reasoningModel}</code>
              </p>
              <p className="pl-5.5">
                Embedding Model: <code className="font-mono">{status.gemini.embeddingModel}</code>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Active Policy Thresholds
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="liquid-glass-subtle rounded-xl p-3.5">
            <p className="text-slate-500">Match Notification</p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-950 dark:text-white">
              {Math.round(status.thresholds.matchNotify * 100)}%
            </p>
          </div>
          <div className="liquid-glass-subtle rounded-xl p-3.5">
            <p className="text-slate-500">Verifier Pass</p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-950 dark:text-white">
              {Math.round(status.thresholds.verifierPass * 100)}%
            </p>
          </div>
          <div className="liquid-glass-subtle rounded-xl p-3.5">
            <p className="text-slate-500">Max Attempts</p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-950 dark:text-white">
              {status.thresholds.maxAttempts}
            </p>
          </div>
          <div className="liquid-glass-subtle rounded-xl p-3.5">
            <p className="text-slate-500">Cooldown Window</p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-950 dark:text-white">
              {status.thresholds.cooldownMinutes}m
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
