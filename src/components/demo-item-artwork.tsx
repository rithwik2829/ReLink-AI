import { CategoryIcon } from "@/components/category-icon";
import type { PublicItem } from "@/lib/types";

export function ItemVisualPreview({ item }: { item: PublicItem }) {
  if (item.photoDataUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.photoDataUrl}
        alt={item.title}
        className="h-40 w-full rounded-2xl border border-[#C85A32]/25 object-cover"
      />
    );
  }

  const lower = item.title.toLowerCase();

  if (lower.includes("headphone") || lower.includes("sony")) {
    return (
      <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#C85A32]/25 bg-gradient-to-br from-[#2C150E] via-[#3A1C13] to-[#56291A] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(217,107,67,0.38),transparent_65%)]" />
        <svg viewBox="0 0 160 110" className="relative h-28 w-40 drop-shadow-lg" aria-hidden="true">
          <path
            d="M42 62 C42 30, 118 30, 118 62"
            fill="none"
            stroke="#8F3719"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M45 62 C45 33, 115 33, 115 62"
            fill="none"
            stroke="#F4D5C3"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <rect x="31" y="54" width="20" height="34" rx="9" fill="#1F0E09" stroke="#D96B43" strokeWidth="1.5" />
          <rect x="109" y="54" width="20" height="34" rx="9" fill="#1F0E09" stroke="#D96B43" strokeWidth="1.5" />
          <circle cx="41" cy="71" r="4" fill="#4A1F12" stroke="#FAF6F0" strokeWidth="1" />
          <circle cx="119" cy="71" r="4" fill="#4A1F12" stroke="#FAF6F0" strokeWidth="1" />
        </svg>
        <span className="absolute right-2.5 bottom-2 rounded-lg border border-white/20 bg-black/30 px-2 py-0.5 font-mono text-[10px] text-[#FAF6F0] backdrop-blur-md">
          {item.attributes?.brand || "Electronics"}
        </span>
      </div>
    );
  }

  if (lower.includes("hydro") || lower.includes("flask") || lower.includes("bottle")) {
    return (
      <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#C85A32]/25 bg-gradient-to-br from-[#2C150E] via-[#402016] to-[#632D1B] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(232,162,132,0.34),transparent_65%)]" />
        <svg viewBox="0 0 120 110" className="relative h-28 w-32 drop-shadow-lg" aria-hidden="true">
          <rect x="49" y="14" width="22" height="10" rx="3" fill="#2C150E" stroke="#F4D5C3" strokeWidth="1.2" />
          <path d="M47 24 H73 L76 34 V90 C76 94 73 96 69 96 H51 C47 96 44 94 44 90 V34 Z" fill="#C85A32" stroke="#FAF6F0" strokeWidth="1.2" />
          <path d="M52 58 L57 50 L62 56 L66 52 L70 58 Z" fill="rgba(250,246,240,0.4)" />
        </svg>
        <span className="absolute right-2.5 bottom-2 rounded-lg border border-white/20 bg-black/30 px-2 py-0.5 font-mono text-[10px] text-[#FAF6F0] backdrop-blur-md">
          {item.attributes?.brand || "Accessories"}
        </span>
      </div>
    );
  }

  if (lower.includes("key") || lower.includes("tile")) {
    return (
      <div className="relative flex h-40 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#C85A32]/25 bg-gradient-to-br from-[#2C150E] via-[#3E1E14] to-[#5D2A19] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(217,107,67,0.35),transparent_65%)]" />
        <svg viewBox="0 0 140 110" className="relative h-28 w-36 drop-shadow-lg" aria-hidden="true">
          <circle cx="58" cy="36" r="14" fill="none" stroke="#FAF6F0" strokeWidth="3.5" />
          <rect x="68" y="42" width="32" height="32" rx="7" fill="#D96B43" fillOpacity="0.32" stroke="#FAF6F0" strokeWidth="1.6" />
          <circle cx="84" cy="58" r="5" fill="#F4D5C3" fillOpacity="0.65" />
          <path d="M48 48 L36 82 L44 85 L52 60 Z" fill="#FAF6F0" />
          <circle cx="58" cy="74" r="10" fill="#C85A32" fillOpacity="0.9" stroke="#FAF6F0" strokeWidth="1.2" />
        </svg>
        <span className="absolute right-2.5 bottom-2 rounded-lg border border-white/20 bg-black/30 px-2 py-0.5 font-mono text-[10px] text-[#FAF6F0] backdrop-blur-md">
          {item.attributes?.brand || "Keys & Fobs"}
        </span>
      </div>
    );
  }

  return (
    <div className="relative flex h-40 w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-[#C85A32]/25 bg-gradient-to-br from-[#FAF6F0]/80 via-[#F5E6DA]/60 to-[#EDD2BE]/55 backdrop-blur-md dark:border-[#E8A284]/20 dark:from-[#2C150E]/80 dark:via-[#22100B]/80 dark:to-[#3A1C13]/80">
      <CategoryIcon category={item.category} size="lg" />
      <span className="font-mono text-[10px] uppercase tracking-wider text-[#6E4538] dark:text-[#E2C8BA]">
        {item.attributes?.brand || item.attributes?.color || item.category.replace("_", " ")}
      </span>
    </div>
  );
}
