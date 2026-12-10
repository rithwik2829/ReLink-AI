import {
  BookOpen,
  Briefcase,
  CreditCard,
  Headphones,
  KeyRound,
  Package,
  Shirt,
  Watch,
} from "lucide-react";
import type { ItemCategory } from "@/lib/types";

const CATEGORY_VISUALS: Record<
  ItemCategory,
  { icon: typeof Headphones; bg: string; fg: string; label: string }
> = {
  electronics: {
    icon: Headphones,
    bg: "bg-indigo-500/10 dark:bg-indigo-400/10",
    fg: "text-indigo-600 dark:text-indigo-300",
    label: "Electronics",
  },
  keys: {
    icon: KeyRound,
    bg: "bg-amber-500/10 dark:bg-amber-400/10",
    fg: "text-amber-600 dark:text-amber-300",
    label: "Keys & Fobs",
  },
  wallet_bag: {
    icon: Briefcase,
    bg: "bg-emerald-500/10 dark:bg-emerald-400/10",
    fg: "text-emerald-600 dark:text-emerald-300",
    label: "Wallets & Bags",
  },
  clothing: {
    icon: Shirt,
    bg: "bg-sky-500/10 dark:bg-sky-400/10",
    fg: "text-sky-600 dark:text-sky-300",
    label: "Clothing",
  },
  accessories: {
    icon: Watch,
    bg: "bg-teal-500/10 dark:bg-teal-400/10",
    fg: "text-teal-600 dark:text-teal-300",
    label: "Accessories",
  },
  books_notes: {
    icon: BookOpen,
    bg: "bg-violet-500/10 dark:bg-violet-400/10",
    fg: "text-violet-600 dark:text-violet-300",
    label: "Books & Notes",
  },
  id_card: {
    icon: CreditCard,
    bg: "bg-rose-500/10 dark:bg-rose-400/10",
    fg: "text-rose-600 dark:text-rose-300",
    label: "ID / Badge",
  },
  other: {
    icon: Package,
    bg: "bg-slate-500/10 dark:bg-slate-400/10",
    fg: "text-slate-600 dark:text-slate-300",
    label: "Other",
  },
};

export function CategoryIcon({
  category,
  size = "md",
}: {
  category: ItemCategory;
  size?: "sm" | "md" | "lg";
}) {
  const cfg = CATEGORY_VISUALS[category] ?? CATEGORY_VISUALS.other;
  const Icon = cfg.icon;
  const box =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
        ? "h-12 w-12 rounded-2xl"
        : "h-10 w-10 rounded-xl";
  const iconCls = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  return (
    <div className={`inline-flex shrink-0 items-center justify-center ${box} ${cfg.bg} ${cfg.fg}`}>
      <Icon className={iconCls} />
    </div>
  );
}

export function getCategoryLabel(category: ItemCategory): string {
  return (CATEGORY_VISUALS[category] ?? CATEGORY_VISUALS.other).label;
}
