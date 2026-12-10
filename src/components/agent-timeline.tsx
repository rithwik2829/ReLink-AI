import { Bot, Cpu, Eye, Handshake, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AgentEvent, AgentName } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

const AGENT_META: Record<
  AgentName,
  { label: string; icon: typeof Bot; colorClass: string }
> = {
  orchestrator: {
    label: "Orchestrator",
    icon: Cpu,
    colorClass: "bg-[#2C150E] text-[#FAF6F0]",
  },
  vision: {
    label: "Vision Agent",
    icon: Eye,
    colorClass: "bg-[#C85A32] text-[#FAF6F0]",
  },
  matcher: {
    label: "Matcher Agent",
    icon: Sparkles,
    colorClass: "bg-[#D96B43] text-[#FAF6F0]",
  },
  verifier: {
    label: "Verifier Agent",
    icon: ShieldCheck,
    colorClass: "bg-[#A6421E] text-[#FAF6F0]",
  },
  handoff: {
    label: "Handoff Agent",
    icon: Handshake,
    colorClass: "bg-[#8F3719] text-[#FAF6F0]",
  },
};

export function AgentTimeline({ events }: { events: AgentEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="liquid-glass rounded-2xl p-6 text-center text-sm text-[#6E4538] dark:text-[#E2C8BA]">
        No agent activity recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-[#C85A32]/30 pl-5 dark:border-[#E8A284]/20">
      {events.map((evt) => {
        const meta = AGENT_META[evt.agent] ?? AGENT_META.orchestrator;
        const Icon = meta.icon;
        return (
          <li key={evt.id} className="relative">
            <span
              aria-hidden="true"
              className={`absolute -left-[31px] flex h-6 w-6 items-center justify-center rounded-full shadow-sm ring-4 ring-[#FAF6F0] dark:ring-[#180C08] ${meta.colorClass}`}
            >
              <Icon className="h-3 w-3" />
            </span>

            <div className="liquid-glass rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C85A32]/45">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]">
                    {meta.label}
                  </span>
                  <Badge variant={evt.mode === "gemini" ? "default" : "neutral"}>
                    {evt.mode === "gemini" ? "Gemini" : "Deterministic"}
                  </Badge>
                </div>
                <time
                  dateTime={evt.createdAt}
                  className="font-mono text-[10px] text-[#6E4538]/75 dark:text-[#E2C8BA]/60"
                >
                  {formatRelativeTime(evt.createdAt)}
                </time>
              </div>
              <p className="mt-2 text-sm font-semibold tracking-tight text-[#2C150E] dark:text-[#FAF6F0]">
                {evt.action}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#6E4538] dark:text-[#E2C8BA]/80">
                {evt.rationale}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
