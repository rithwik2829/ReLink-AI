import { ArrowLeft, SearchCheck } from "lucide-react";
import Link from "next/link";
import { ReportForm } from "@/components/report-form";
import { Badge } from "@/components/ui/badge";

export default function ReportLostPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Recovery Hub
        </Link>
        <div className="space-y-2">
          <Badge variant="rose">
            <SearchCheck className="h-3 w-3" /> Lost Report Intake
          </Badge>
          <h1 className="text-3xl font-bold tracking-[-0.03em] text-slate-950 sm:text-4xl dark:text-white">
            Report a Lost Item
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Add item traits, campus pin, and approximate time. ReLink AI immediately evaluates open
            found reports for plausible matches.
          </p>
        </div>
      </div>
      <ReportForm type="lost" />
    </div>
  );
}
