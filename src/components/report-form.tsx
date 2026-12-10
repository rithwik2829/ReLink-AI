"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  Loader2,
  Lock,
  MapPin,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { CampusMapPicker } from "@/components/campus-map-picker";
import { CategoryIcon, getCategoryLabel } from "@/components/category-icon";
import { useToast } from "@/components/providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { compressImageFile } from "@/lib/client/image-compress";
import { CAMPUS_ZONES, ITEM_CATEGORIES } from "@/lib/constants";
import type { ItemCategory, ItemType, VisionAnalysisResult } from "@/lib/types";

function toLocalDateTimeInput(offsetHours: number = 0): string {
  const d = new Date(Date.now() + offsetHours * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function ReportForm({ type }: { type: ItemType }) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState<ItemCategory>("electronics");
  const [description, setDescription] = React.useState("");
  const [color, setColor] = React.useState("");
  const [brand, setBrand] = React.useState("");
  const [material, setMaterial] = React.useState("");
  const [distinguishingMarks, setDistinguishingMarks] = React.useState("");
  const [visibleText, setVisibleText] = React.useState("");

  const defaultZone = type === "lost" ? CAMPUS_ZONES[0] : CAMPUS_ZONES[1];
  const [zoneId, setZoneId] = React.useState(defaultZone.id);
  const [pinX, setPinX] = React.useState(defaultZone.mapX);
  const [pinY, setPinY] = React.useState(defaultZone.mapY);
  const [occurredAt, setOccurredAt] = React.useState(() =>
    toLocalDateTimeInput(type === "lost" ? -2 : 0)
  );
  const [secretDetail, setSecretDetail] = React.useState("");

  const [photoDataUrl, setPhotoDataUrl] = React.useState<string | null>(null);
  const [compressionStats, setCompressionStats] = React.useState<string | null>(null);
  const [containsIdRedaction, setContainsIdRedaction] = React.useState(false);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [visionStatus, setVisionStatus] = React.useState<VisionAnalysisResult | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const activeZoneName = CAMPUS_ZONES.find((z) => z.id === zoneId)?.name ?? zoneId;

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    setVisionStatus(null);
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed.dataUrl);
      const origKb = Math.round(compressed.originalBytes / 1024);
      const compKb = Math.round(compressed.compressedBytes / 1024);
      setCompressionStats(
        `Compressed ${origKb} KB → ${compKb} KB (${compressed.width}×${compressed.height})`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to process image");
    }
  }

  async function handleAnalyzePhoto() {
    if (!photoDataUrl) return;
    setAnalyzing(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: photoDataUrl, mimeType: "image/jpeg" }),
      });
      const data = (await res.json()) as VisionAnalysisResult;
      setVisionStatus(data);

      if (res.status === 503 || !data.configured) {
        pushToast({
          title: "AI not configured",
          description: "Enter item details manually — deterministic matching remains active.",
          tone: "info",
        });
        return;
      }

      if (res.ok && data.configured) {
        if (data.category) setCategory(data.category);
        if (data.titleSuggestion && !title) setTitle(data.titleSuggestion);
        if (data.descriptionSuggestion && !description) setDescription(data.descriptionSuggestion);
        if (data.attributes) {
          if (data.attributes.color) setColor(data.attributes.color);
          if (data.attributes.brand) setBrand(data.attributes.brand);
          if (data.attributes.material) setMaterial(data.attributes.material);
          if (data.attributes.distinguishingMarks)
            setDistinguishingMarks(data.attributes.distinguishingMarks);
          if (data.attributes.visibleText) setVisibleText(data.attributes.visibleText);
        }
        if (data.containsSensitiveId) {
          setContainsIdRedaction(true);
        }
        pushToast({
          title: "Vision draft ready",
          description: "Review and edit extracted traits before submitting.",
          tone: "success",
        });
      }
    } catch {
      setErrorMessage("Could not reach Vision Agent endpoint.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title,
          category,
          description,
          attributes: {
            color,
            brand,
            material,
            distinguishingMarks,
            visibleText,
          },
          photoDataUrl,
          zoneId,
          pinX,
          pinY,
          occurredAt: new Date(occurredAt).toISOString(),
          secretDetail: type === "found" ? secretDetail : undefined,
          containsIdRedaction,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const firstIssue =
          data?.issues?.fieldErrors &&
          Object.values(data.issues.fieldErrors).flat().find(Boolean);
        setErrorMessage(
          String(firstIssue || data.error || "Please check the highlighted fields.")
        );
        return;
      }

      const matchCount = Array.isArray(data.matches) ? data.matches.length : 0;
      pushToast({
        title: `${type === "lost" ? "Lost" : "Found"} report submitted`,
        description:
          matchCount > 0
            ? `Matcher Agent found ${matchCount} candidate match${matchCount > 1 ? "es" : ""}!`
            : "Logged and queued for automated matching.",
        tone: "success",
      });

      router.push(`/items/${data.item.id}`);
      router.refresh();
    } catch {
      setErrorMessage("Network error while submitting report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6 lg:col-span-8"
      >
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 text-sm text-rose-900 dark:text-rose-200"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <div>{errorMessage}</div>
          </div>
        )}

        {/* Photo & Vision Agent Draft */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>1. Photo &amp; Vision Draft (Optional)</CardTitle>
                <CardDescription>
                  Resized and compressed on your device before transmission.
                </CardDescription>
              </div>
              <Badge variant="neutral">
                <Camera className="h-3 w-3" /> Client Compressed
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <label className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#C85A32]/40 bg-[#C85A32]/[0.05] px-4 py-7 text-center backdrop-blur-md transition-all hover:border-[#C85A32] hover:bg-[#C85A32]/10">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#C85A32] to-[#D96B43] text-[#FAF6F0] shadow-sm">
                  <Upload className="h-5 w-5" />
                </div>
                <span className="text-sm font-semibold text-[#2C150E] dark:text-[#FAF6F0]">
                  {photoDataUrl ? "Replace uploaded photo" : "Tap to upload or take photo"}
                </span>
                <span className="text-xs text-[#6E4538] dark:text-[#E2C8BA]/75">
                  JPEG, PNG, or WebP · Avoid exposing student IDs or cards
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              {photoDataUrl && (
                <div className="flex flex-col items-center gap-2 sm:w-48">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoDataUrl}
                    alt="Compressed item preview"
                    className="h-32 w-full rounded-xl border border-slate-200 object-cover dark:border-white/10"
                  />
                  {compressionStats && (
                    <span className="font-mono text-[10px] text-slate-500">
                      {compressionStats}
                    </span>
                  )}
                </div>
              )}
            </div>

            {photoDataUrl && (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAnalyzePhoto}
                  disabled={analyzing}
                >
                  {analyzing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {analyzing ? "Analyzing with Gemini..." : "Analyze photo with Vision Agent"}
                </Button>
                <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={containsIdRedaction}
                    onChange={(e) => setContainsIdRedaction(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900"
                  />
                  Flag as ID card / badge (redacts personal text)
                </label>
              </div>
            )}

            {visionStatus && !visionStatus.configured && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-950 dark:text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">AI not configured</p>
                  <p className="mt-0.5">{visionStatus.message}</p>
                </div>
              </div>
            )}

            {visionStatus?.configured && visionStatus.containsSensitiveId && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3.5 text-xs text-indigo-950 dark:text-indigo-200"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <p className="font-semibold">ID Privacy Shield Activated</p>
                  <p className="mt-0.5">{visionStatus.privacyNotice}</p>
                </div>
              </div>
            )}

            {visionStatus?.configured && !visionStatus.containsSensitiveId && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Vision Agent ({visionStatus.model}) populated draft traits below. Edit freely.
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Core Item Details */}
        <Card>
          <CardHeader>
            <CardTitle>2. Item Details</CardTitle>
            <CardDescription>
              Precise brands, colors, and physical traits boost deterministic match accuracy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="item-title"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Item Title *
                </label>
                <Input
                  id="item-title"
                  required
                  placeholder={
                    type === "lost"
                      ? "e.g., Matte Black Sony WH-1000XM5 Headphones"
                      : "e.g., Black Wireless Headphones in Hard Case"
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label
                  htmlFor="item-category"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Category *
                </label>
                <select
                  id="item-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ItemCategory)}
                  className="h-10 w-full rounded-xl border border-[#C85A32]/25 bg-white/75 px-3.5 text-sm text-[#2C150E] backdrop-blur-xl transition-colors focus:border-[#C85A32] focus:outline-none dark:border-[#E8A284]/25 dark:bg-[#24110B]/70 dark:text-[#FAF6F0]"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value} className="bg-[#2C150E] text-[#FAF6F0]">
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="item-description"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Public Description *
              </label>
              <Textarea
                id="item-description"
                required
                placeholder={
                  type === "lost"
                    ? "Describe appearance, case/sleeve, wear marks, and where you last saw it..."
                    : "Describe outer appearance so the owner can recognize it — save hidden contents for the sealed verification field below."
                }
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="attr-color"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Color
                </label>
                <Input
                  id="attr-color"
                  placeholder="e.g., Matte Black"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </div>
              <div>
                <label
                  htmlFor="attr-brand"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Brand
                </label>
                <Input
                  id="attr-brand"
                  placeholder="e.g., Sony, Apple"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              </div>
              <div>
                <label
                  htmlFor="attr-material"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Material
                </label>
                <Input
                  id="attr-material"
                  placeholder="e.g., Leather, Metal"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                />
              </div>
              <div>
                <label
                  htmlFor="attr-visible"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Visible Text / Logo
                </label>
                <Input
                  id="attr-visible"
                  placeholder="e.g., SONY, Hydro Flask"
                  value={visibleText}
                  onChange={(e) => setVisibleText(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="attr-marks"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Distinguishing Marks
              </label>
              <Input
                id="attr-marks"
                placeholder="e.g., Scuff on left hinge, small dent near base"
                value={distinguishingMarks}
                onChange={(e) => setDistinguishingMarks(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Location & Timestamp */}
        <Card>
          <CardHeader>
            <CardTitle>
              3. Where &amp; When {type === "lost" ? "It Was Lost" : "You Found It"}
            </CardTitle>
            <CardDescription>
              Matcher Agent rejects impossible timelines (a found report cannot match a lost date in
              the future).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <CampusMapPicker
              zones={CAMPUS_ZONES}
              zoneId={zoneId}
              pinX={pinX}
              pinY={pinY}
              onChange={(next) => {
                setZoneId(next.zoneId);
                setPinX(next.pinX);
                setPinY(next.pinY);
              }}
            />

            <div className="max-w-xs">
              <label
                htmlFor="occurred-at"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Date &amp; Time *
              </label>
              <Input
                id="occurred-at"
                type="datetime-local"
                required
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Finder-Only Sealed Secret */}
        {type === "found" && (
          <Card className="border-emerald-500/30 bg-emerald-500/[0.04] dark:border-emerald-400/25 dark:bg-emerald-400/[0.04]">
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Lock className="h-3.5 w-3.5" />
                </div>
                <CardTitle>4. Finder-Only Private Detail (Server-Side Sealed) *</CardTitle>
              </div>
              <CardDescription>
                Stored exclusively in server-side <code className="font-mono text-xs">item_secrets</code>.
                Never shown in public listings, match views, or browser responses.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <label htmlFor="secret-detail" className="sr-only">
                Private detail only the owner would know
              </label>
              <Textarea
                id="secret-detail"
                required
                placeholder="e.g., Two yellow guitar picks and a folded library receipt inside the inner zipper mesh pocket, or lockscreen wallpaper photo..."
                value={secretDetail}
                onChange={(e) => setSecretDetail(e.target.value)}
              />
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="ghost" onClick={() => router.push("/")}>
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting
              ? "Submitting & Running Matcher..."
              : type === "lost"
                ? "Submit Lost Report"
                : "Submit Found Report"}
          </Button>
        </div>
      </motion.form>

      {/* Live Public Listing Preview Sidebar */}
      <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
        <Card className="overflow-hidden">
          <div className="border-b border-slate-900/[0.06] bg-slate-50/70 px-5 py-3 dark:border-white/[0.07] dark:bg-white/[0.02]">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                <Eye className="h-3.5 w-3.5 text-slate-400" />
                Public Listing Preview
              </span>
              <Badge variant={type === "lost" ? "rose" : "default"}>
                {type === "lost" ? "Lost" : "Found"}
              </Badge>
            </div>
          </div>
          <CardContent className="space-y-4 pt-5">
            <div className="flex items-center gap-3">
              <CategoryIcon category={category} />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  {getCategoryLabel(category)}
                </p>
                <p className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                  {title || "Untitled item report"}
                </p>
              </div>
            </div>

            <p className="line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {description || "Your public item description will appear here for matching."}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {color && <Badge variant="neutral">{color}</Badge>}
              {brand && <Badge variant="neutral">{brand}</Badge>}
              {material && <Badge variant="neutral">{material}</Badge>}
            </div>

            <div className="flex items-center gap-1.5 border-t border-slate-900/[0.06] pt-3 text-xs text-slate-500 dark:border-white/[0.07]">
              <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{activeZoneName}</span>
            </div>

            {type === "found" && (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-[11px] text-emerald-900 dark:text-emerald-200">
                <p className="flex items-center gap-1.5 font-semibold">
                  <Lock className="h-3.5 w-3.5" />
                  Sealed Secret Excluded
                </p>
                <p className="mt-0.5 opacity-85">
                  {secretDetail
                    ? `${secretDetail.trim().length} characters sealed server-side. Hidden from all public views.`
                    : "Your finder-only verification detail will never appear in this public card."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
