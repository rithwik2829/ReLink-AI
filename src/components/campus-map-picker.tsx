"use client";

import { Building2, MapPin } from "lucide-react";
import * as React from "react";
import type { CampusZone } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CampusMapPickerProps {
  zones: CampusZone[];
  zoneId: string;
  pinX: number;
  pinY: number;
  onChange: (next: { zoneId: string; pinX: number; pinY: number }) => void;
}

export function CampusMapPicker({
  zones,
  zoneId,
  pinX,
  pinY,
  onChange,
}: CampusMapPickerProps) {
  function handleZoneSelect(newZoneId: string) {
    const z = zones.find((item) => item.id === newZoneId);
    if (!z) return;
    onChange({ zoneId: z.id, pinX: z.mapX, pinY: z.mapY });
  }

  function handleMapClick(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const clampedX = Math.max(5, Math.min(95, x));
    const clampedY = Math.round(Math.max(5, Math.min(95, y)));

    let nearest = zones[0];
    let minDist = Infinity;
    for (const z of zones) {
      const d = Math.hypot(z.mapX - clampedX, z.mapY - clampedY);
      if (d < minDist) {
        minDist = d;
        nearest = z;
      }
    }

    onChange({
      zoneId: nearest ? nearest.id : zoneId,
      pinX: clampedX,
      pinY: clampedY,
    });
  }

  const activeZone = zones.find((z) => z.id === zoneId);

  return (
    <div className="space-y-3.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="campus-zone-select"
            className="mb-1.5 block text-xs font-semibold text-[#2C150E] dark:text-[#FAF6F0]"
          >
            Campus Zone
          </label>
          <select
            id="campus-zone-select"
            value={zoneId}
            onChange={(e) => handleZoneSelect(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#C85A32]/25 bg-white/75 px-3.5 text-sm text-[#2C150E] backdrop-blur-xl transition-colors focus:border-[#C85A32] focus:outline-none dark:border-[#E8A284]/25 dark:bg-[#24110B]/70 dark:text-[#FAF6F0]"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id} className="bg-[#2C150E] text-[#FAF6F0]">
                {z.name} {z.isStaffedDesk ? "• Staffed Desk" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <div className="flex h-10 w-full items-center gap-2 rounded-xl border border-[#C85A32]/25 bg-[#C85A32]/10 px-3.5 text-xs text-[#2C150E] backdrop-blur-md dark:border-[#E8A284]/20 dark:bg-[#C85A32]/15 dark:text-[#FAF6F0]">
            <MapPin className="h-4 w-4 shrink-0 text-[#C85A32] dark:text-[#E8A284]" />
            <span className="truncate font-mono text-[11px]">
              ({pinX}%, {pinY}%) · {activeZone?.building ?? "Campus Map"}
            </span>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#C85A32]/25 bg-[#24110B]/95 shadow-inner backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-[#E8A284]/15 px-3.5 py-2 text-[11px] text-[#E2C8BA]">
          <span>Click or tap campus blueprint to drop pin</span>
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#D96B43]" /> Staffed Desk
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#FAF6F0]" /> Selected Pin
            </span>
          </span>
        </div>

        <svg
          viewBox="0 0 100 62"
          onClick={handleMapClick}
          role="img"
          aria-label="Interactive campus map pin picker"
          className="h-52 w-full cursor-crosshair select-none"
        >
          <defs>
            <pattern id="bp-grid-terracotta" width="8" height="8" patternUnits="userSpaceOnUse">
              <path
                d="M 8 0 L 0 0 0 8"
                fill="none"
                stroke="rgba(232,162,132,0.08)"
                strokeWidth="0.3"
              />
            </pattern>
          </defs>
          <rect x="0" y="0" width="100" height="62" fill="#21100A" />
          <rect x="0" y="0" width="100" height="62" fill="url(#bp-grid-terracotta)" />
          <path
            d="M 8 38 Q 45 29 90 36 M 44 6 L 44 58 M 20 12 L 80 54"
            stroke="rgba(232,162,132,0.22)"
            strokeWidth="0.7"
            fill="none"
            strokeDasharray="1.5 1.5"
          />

          {zones.map((z) => {
            const yScaled = (z.mapY / 100) * 62;
            const selected = z.id === zoneId;
            return (
              <g
                key={z.id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoneSelect(z.id);
                }}
                className="cursor-pointer"
              >
                <circle
                  cx={z.mapX}
                  cy={yScaled}
                  r={selected ? 3.4 : 2.3}
                  fill={
                    z.isStaffedDesk
                      ? "rgba(217,107,67,0.28)"
                      : "rgba(232,162,132,0.16)"
                  }
                  stroke={z.isStaffedDesk ? "#D96B43" : "#E8A284"}
                  strokeWidth={selected ? "0.7" : "0.45"}
                />
                <text
                  x={z.mapX}
                  y={yScaled - 4}
                  textAnchor="middle"
                  fill={selected ? "#FAF6F0" : "#E2C8BA"}
                  fontSize="2.6"
                  fontWeight={selected ? "700" : "500"}
                >
                  {z.name.split(" ")[0]} {z.name.split(" ")[1] ?? ""}
                </text>
              </g>
            );
          })}

          <g transform={`translate(${pinX}, ${(pinY / 100) * 62})`}>
            <circle r="4.4" fill="rgba(217,107,67,0.32)" />
            <circle r="1.8" fill="#FAF6F0" stroke="#C85A32" strokeWidth="0.6" />
          </g>
        </svg>

        <div className="flex flex-wrap gap-1.5 border-t border-[#E8A284]/15 bg-[#180B07]/85 p-2.5">
          {zones.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => handleZoneSelect(z.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                z.id === zoneId
                  ? "border-[#D96B43] bg-[#C85A32]/40 text-[#FAF6F0]"
                  : "border-[#E8A284]/15 bg-white/[0.05] text-[#E2C8BA] hover:bg-white/[0.12]"
              )}
            >
              <Building2 className="h-3 w-3" />
              {z.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
