"use client";

import { Cpu, Eye, Handshake, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface ModelOption {
  id: string;
  label: string;
  tagline: string;
}

export function AiPipelineCard() {
  const { pushToast } = useToast();
  const [configured, setConfigured] = React.useState(false);
  const [activeModel, setActiveModel] = React.useState("gemini-3.5-flash-lite");
  const [embeddingModel, setEmbeddingModel] = React.useState("gemini-embedding-2");
  const [models, setModels] = React.useState<ModelOption[]>([
    {
      id: "gemini-3.5-flash-lite",
      label: "Gemini 3.5 Flash Lite",
      tagline: "Ultra-fast high-throughput multimodal (Free-tier friendly)",
    },
    {
      id: "gemini-4-hydrogen",
      label: "Gemini 4 Hydrogen",
      tagline: "Fast balanced multimodal & agentic reasoning",
    },
    {
      id: "gemini-4-neon",
      label: "Gemini 4 Neon",
      tagline: "High-speed frontier intelligence",
    },
    {
      id: "gemini-4-carbon",
      label: "Gemini 4 Carbon",
      tagline: "Deepest multimodal verification reasoning",
    },
  ]);

  React.useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/model", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || cancelled) return;
        setConfigured(Boolean(d.configured));
        if (d.activeModel) setActiveModel(d.activeModel);
        if (d.embeddingModel) setEmbeddingModel(d.embeddingModel);
        if (Array.isArray(d.models)) setModels(d.models);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSelectModel(modelId: string) {
    setActiveModel(modelId);
    const res = await fetch("/api/ai/model", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: modelId }),
    });
    if (res.ok) {
      const label = models.find((m) => m.id === modelId)?.label ?? modelId;
      pushToast({
        title: `Selected ${label}`,
        description: configured
          ? "Active for Vision & Verification requests."
          : "Saved preference. Add GEMINI_API_KEY in .env.local to activate live Gemini inference.",
        tone: "info",
      });
    }
  }

  const agents = [
    { name: "Vision", detail: "PII-shielded trait extraction", icon: Eye, color: "text-[#C85A32] dark:text-[#E8A284]" },
    { name: "Matcher", detail: "Hybrid + pgvector scoring", icon: Sparkles, color: "text-[#C85A32] dark:text-[#E8A284]" },
    { name: "Verifier", detail: "3-attempt secret challenge", icon: ShieldCheck, color: "text-[#C85A32] dark:text-[#E8A284]" },
    { name: "Handoff", detail: "Staffed daytime desk code", icon: Handshake, color: "text-[#C85A32] dark:text-[#E8A284]" },
  ];

  return (
    <Card className="relative flex h-full flex-col justify-between overflow-hidden text-[#2C150E] dark:text-[#FAF6F0]">
      <div className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full bg-[#D96B43]/20 blur-3xl" />
      <CardContent className="relative flex h-full flex-col justify-between gap-5 p-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-[#C85A32]/30 bg-[#C85A32]/15 text-[#C85A32] backdrop-blur-md dark:border-[#E8A284]/30 dark:text-[#E8A284]">
                <Cpu className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#2C150E] dark:text-white">
                  Multi-Agent AI Engine
                </p>
                <p className="font-mono text-[10px] text-[#6E4538] dark:text-[#E2C8BA]/75">
                  Embeddings: {embeddingModel}
                </p>
              </div>
            </div>
            <Link href="/status">
              <Badge variant={configured ? "emerald" : "amber"}>
                {configured ? "Gemini Connected" : "AI Not Configured"}
              </Badge>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {agents.map((a) => {
              const Icon = a.icon;
              return (
                <div
                  key={a.name}
                  className="liquid-glass-subtle group/agent rounded-2xl p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C85A32]/45 hover:bg-[#C85A32]/12"
                >
                  <div className="flex items-center gap-1.5">
                    <Icon className={`h-3.5 w-3.5 transition-transform duration-200 group-hover/agent:scale-110 ${a.color}`} />
                    <span className="text-xs font-semibold text-[#2C150E] dark:text-white">
                      {a.name}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#6E4538] dark:text-[#E2C8BA]/80">
                    {a.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-[#C85A32]/20 pt-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="gemini-model-selector"
              className="text-[11px] font-semibold uppercase tracking-wider text-[#6E4538] dark:text-[#E2C8BA]/80"
            >
              Active Reasoning Model
            </label>
            <span className="font-mono text-[10px] text-[#6E4538] dark:text-[#E2C8BA]/75">
              {configured ? "Live API" : "Deterministic Fallback"}
            </span>
          </div>
          <select
            id="gemini-model-selector"
            value={activeModel}
            onChange={(e) => handleSelectModel(e.target.value)}
            className="h-9 w-full rounded-xl border border-[#C85A32]/30 bg-white/65 px-3 text-xs font-medium text-[#2C150E] backdrop-blur-xl focus:border-[#C85A32] focus:outline-none dark:border-[#E8A284]/25 dark:bg-[#24110B]/70 dark:text-white"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#2C150E] text-[#FAF6F0]">
                {m.label} — {m.tagline}
              </option>
            ))}
          </select>
        </div>
      </CardContent>
    </Card>
  );
}
