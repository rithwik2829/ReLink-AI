"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  onPointerMove,
  style,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
    onPointerMove?.(e);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      style={style}
      className={cn(
        "liquid-glass liquid-card-hover group/card relative overflow-hidden rounded-3xl",
        className
      )}
      {...props}
    >
      {/* Static diagonal crystal sheen across top glass face */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1/2 -left-1/4 h-[140%] w-[75%] -rotate-12 bg-gradient-to-b from-white/40 via-white/[0.08] to-transparent opacity-80 transition-transform duration-700 ease-out group-hover/card:translate-x-12 group-hover/card:opacity-100 dark:from-white/18"
      />
      {/* Travelling Terracotta-tinted specular sheen sweep on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-full w-2/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-0 transition-all duration-700 ease-out group-hover/card:left-[135%] group-hover/card:opacity-100 dark:via-[#FAD7C8]/16"
      />
      {/* Pointer-tracking Terracotta + Ivory specular glass glare */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover/card:opacity-100"
        style={{
          background:
            "radial-gradient(440px circle at var(--mx, 50%) var(--my, 50%), rgba(255, 255, 255, 0.65), rgba(200, 90, 50, 0.22) 38%, transparent 72%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5 p-5 sm:p-6", className)} {...props} />;
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        "text-base font-semibold tracking-[-0.015em] text-[#2C150E] dark:text-[#FAF6F0]",
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        "text-sm leading-relaxed text-[#6E4538] dark:text-[#E2C8BA]/80",
        className
      )}
      {...props}
    />
  );
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5 sm:px-6 sm:pb-6", className)} {...props} />;
}
