import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[96px] w-full rounded-xl border border-[#C85A32]/25 bg-white/75 px-3.5 py-2.5 text-sm text-[#2C150E] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] placeholder:text-[#6E4538]/55 transition-all focus:border-[#C85A32] focus:ring-3 focus:ring-[#C85A32]/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#E8A284]/25 dark:bg-[#24110B]/70 dark:text-[#FAF6F0] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] dark:placeholder:text-[#E2C8BA]/45 dark:focus:border-[#D96B43] dark:focus:ring-[#D96B43]/20",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
