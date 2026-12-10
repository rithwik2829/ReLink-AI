import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.round(diffMs / 60000);
  if (Math.abs(diffMins) < 60) {
    if (diffMins >= 0) return `${Math.max(1, diffMins)}m ago`;
    return `in ${Math.abs(diffMins)}m`;
  }
  const diffHours = Math.round(diffMins / 60);
  if (Math.abs(diffHours) < 48) {
    if (diffHours >= 0) return `${diffHours}h ago`;
    return `in ${Math.abs(diffHours)}h`;
  }
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function safePercent(score: number): number {
  return Math.max(0, Math.min(100, Math.round(score * 100)));
}
