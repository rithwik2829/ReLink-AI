import { Check } from "lucide-react";
import { STATUS_LIFECYCLE } from "@/lib/constants";
import type { ItemStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LifecycleStepper({ status }: { status: ItemStatus }) {
  const currentIdx = Math.max(
    0,
    STATUS_LIFECYCLE.findIndex((s) => s.value === status)
  );

  return (
    <div aria-label="Case status lifecycle" className="w-full overflow-x-auto pb-1">
      <ol className="flex min-w-[560px] items-center justify-between gap-2">
        {STATUS_LIFECYCLE.map((step, idx) => {
          const completed = idx < currentIdx;
          const active = idx === currentIdx;
          return (
            <li key={step.value} className="flex flex-1 items-center gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all",
                    completed
                      ? "bg-[#C85A32] text-[#FAF6F0] shadow-xs"
                      : active
                        ? "bg-gradient-to-r from-[#C85A32] to-[#D96B43] text-[#FAF6F0] ring-4 ring-[#C85A32]/20"
                        : "border border-[#C85A32]/25 bg-white/50 text-[#6E4538]/60 dark:border-[#E8A284]/20 dark:bg-white/[0.04] dark:text-[#E2C8BA]/50"
                  )}
                >
                  {completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <span
                  className={cn(
                    "text-xs font-semibold whitespace-nowrap",
                    active || completed
                      ? "text-[#2C150E] dark:text-[#FAF6F0]"
                      : "text-[#6E4538]/55 dark:text-[#E2C8BA]/45"
                  )}
                >
                  {step.label}
                </span>
              </div>
              {idx < STATUS_LIFECYCLE.length - 1 && (
                <div
                  className={cn(
                    "h-[2px] flex-1 rounded-full",
                    completed
                      ? "bg-gradient-to-r from-[#C85A32] to-[#D96B43]"
                      : "bg-[#C85A32]/20 dark:bg-[#E8A284]/15"
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
