"use client";

import * as React from "react";

const TAIL_COUNT = 10;

export function LiquidCursor() {
  const [enabled, setEnabled] = React.useState(false);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const dotRef = React.useRef<HTMLDivElement>(null);
  const followerRef = React.useRef<HTMLDivElement>(null);
  const spotlightRef = React.useRef<HTMLDivElement>(null);
  const tailRefs = React.useRef<Array<HTMLDivElement | null>>([]);

  React.useEffect(() => {
    const finePointer = window.matchMedia?.("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reducedMotion) return;

    const frameId = window.requestAnimationFrame(() => setEnabled(true));
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  React.useEffect(() => {
    if (!enabled) return;

    document.documentElement.classList.add("findr-custom-cursor");

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let followerX = targetX;
    let followerY = targetY;
    let visible = false;
    let hoveringInteractive = false;
    let pressing = false;

    const tailPoints = Array.from({ length: TAIL_COUNT }, () => ({
      x: targetX,
      y: targetY,
    }));

    let activeMagneticEl: HTMLElement | null = null;

    const clearMagnetic = () => {
      if (activeMagneticEl) {
        activeMagneticEl.style.transform = "";
        activeMagneticEl = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest(
        'a, button, select, input, textarea, [role="button"], [data-magnetic="true"]'
      ) as HTMLElement | null;
      hoveringInteractive = Boolean(interactive);

      const magnetic = target?.closest('[data-magnetic="true"]') as HTMLElement | null;
      if (activeMagneticEl && activeMagneticEl !== magnetic) {
        clearMagnetic();
      }
      if (magnetic) {
        activeMagneticEl = magnetic;
        const rect = magnetic.getBoundingClientRect();
        const relX = e.clientX - (rect.left + rect.width / 2);
        const relY = e.clientY - (rect.top + rect.height / 2);
        const pullX = Math.max(-10, Math.min(10, relX * 0.28));
        const pullY = Math.max(-8, Math.min(8, relY * 0.28));
        magnetic.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0)`;
      } else {
        clearMagnetic();
      }
    };

    const handlePointerDown = () => {
      pressing = true;
    };
    const handlePointerUp = () => {
      pressing = false;
    };
    const handlePointerLeave = () => {
      visible = false;
      clearMagnetic();
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    document.addEventListener("mouseleave", handlePointerLeave);

    let raf = 0;
    const tick = () => {
      followerX += (targetX - followerX) * 0.18;
      followerY += (targetY - followerY) * 0.18;

      tailPoints[0].x += (targetX - tailPoints[0].x) * 0.45;
      tailPoints[0].y += (targetY - tailPoints[0].y) * 0.45;
      for (let i = 1; i < TAIL_COUNT; i++) {
        tailPoints[i].x += (tailPoints[i - 1].x - tailPoints[i].x) * 0.42;
        tailPoints[i].y += (tailPoints[i - 1].y - tailPoints[i].y) * 0.42;
      }

      if (rootRef.current) {
        rootRef.current.style.opacity = visible ? "1" : "0";
      }

      if (dotRef.current) {
        const scale = pressing ? 0.72 : hoveringInteractive ? 1.45 : 1;
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }

      if (followerRef.current) {
        const fScale = pressing ? 0.82 : hoveringInteractive ? 1.65 : 1;
        followerRef.current.style.transform = `translate3d(${followerX}px, ${followerY}px, 0) translate(-50%, -50%) scale(${fScale})`;
        followerRef.current.style.borderColor = hoveringInteractive
          ? "rgba(200, 90, 50, 0.95)"
          : "rgba(200, 90, 50, 0.65)";
        followerRef.current.style.backgroundColor = hoveringInteractive
          ? "rgba(200, 90, 50, 0.18)"
          : "rgba(250, 246, 240, 0.14)";
        followerRef.current.style.boxShadow = hoveringInteractive
          ? "0 0 34px rgba(200, 90, 50, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.8)"
          : "0 0 22px rgba(200, 90, 50, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.65)";
      }

      if (spotlightRef.current) {
        spotlightRef.current.style.background = `radial-gradient(640px circle at ${followerX}px ${followerY}px, rgba(200, 90, 50, 0.2), rgba(240, 166, 130, 0.14) 38%, transparent 72%)`;
      }

      for (let i = 0; i < TAIL_COUNT; i++) {
        const node = tailRefs.current[i];
        if (!node) continue;
        const progress = 1 - i / TAIL_COUNT;
        const scale = 0.28 + progress * 0.85;
        node.style.transform = `translate3d(${tailPoints[i].x}px, ${tailPoints[i].y}px, 0) translate(-50%, -50%) scale(${scale})`;
        node.style.opacity = String(progress * 0.88);
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("mouseleave", handlePointerLeave);
      document.documentElement.classList.remove("findr-custom-cursor");
      clearMagnetic();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] opacity-0 transition-opacity duration-200"
    >
      {/* Prominent Spotlight Cursor Effect */}
      <div ref={spotlightRef} className="fixed inset-0" />

      {/* Vivid Violet-Fuchsia Cursor Tail Effect */}
      {Array.from({ length: TAIL_COUNT }).map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            tailRefs.current[i] = el;
          }}
          className="fixed top-0 left-0 h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#C85A32] via-[#E89B7C] to-[#FAF6F0] shadow-[0_0_12px_rgba(200,90,50,0.55)] blur-[0.5px] will-change-transform"
        />
      ))}

      {/* Prominent Liquid Glass Cursor Follower Ring */}
      <div
        ref={followerRef}
        className="fixed top-0 left-0 h-12 w-12 rounded-full border-2 border-[#C85A32]/70 backdrop-blur-[3px] transition-[background-color,border-color,box-shadow] duration-200 will-change-transform"
      />

      {/* Bright Custom Core Cursor Dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 h-3 w-3 rounded-full bg-[#C85A32] ring-2 ring-[#FAF6F0] shadow-[0_0_16px_rgba(200,90,50,0.85)] will-change-transform"
      />
    </div>
  );
}
