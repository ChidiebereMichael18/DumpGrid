"use client";
import { useMemo } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Download,
  Eye,
  Loader2,
  Type,
} from "lucide-react";
import {
  ASPECT_RATIOS,
  BG_SWATCHES,
  LAYOUT_TYPES,
  computeLayoutCells,
} from "../lib/layouts";

function LayoutMiniIcon({ layoutId, photoCount, aspectRatio, active }) {
  const count = Math.max(2, Math.min(photoCount || 4, 9));
  const cells = useMemo(
    () => computeLayoutCells(layoutId, count, aspectRatio),
    [layoutId, count, aspectRatio]
  );

  const boxW = aspectRatio >= 1 ? 30 : Math.max(18, Math.round(30 * aspectRatio));
  const boxH = aspectRatio <= 1 ? 30 : Math.max(18, Math.round(30 / aspectRatio));
  const offsetX = (34 - boxW) / 2;
  const offsetY = (34 - boxH) / 2;
  const pad = 1.2;

  return (
    <svg width="34" height="34" viewBox="0 0 34 34" className="shrink-0">
      {cells.map((c, i) => (
        <rect
          key={i}
          x={offsetX + c.x * boxW + pad / 2}
          y={offsetY + c.y * boxH + pad / 2}
          width={Math.max(1, c.w * boxW - pad)}
          height={Math.max(1, c.h * boxH - pad)}
          rx="1.5"
          fill={active ? "#0c0c0e" : "#a1a1aa"}
          fillOpacity={active ? (i === 0 ? 0.95 : 0.72) : i === 0 ? 0.85 : 0.45}
        />
      ))}
    </svg>
  );
}

export function ControlPanel({
  photoCount,
  aspectRatio,
  onAspectChange,
  layoutId,
  onLayoutChange,
  gap,
  onGapChange,
  padding,
  onPaddingChange,
  radius,
  onRadiusChange,
  bgColor,
  onBgColorChange,
  stamp,
  onStampChange,
  exportFormat,
  onExportFormatChange,
  exportScale,
  onExportScaleChange,
  onPreview,
  onDownload,
  isRendering,
}) {
  const canExport = photoCount >= 1;
  const outW = Math.round(aspectRatio.width * exportScale);
  const outH = Math.round(aspectRatio.height * exportScale);

  return (
    <aside className="w-full lg:w-[340px] shrink-0 bg-[#141417] border border-[#24242b] rounded-2xl p-4 sm:p-5 flex flex-col gap-5">
      {/* 1. Size / Aspect Ratio */}
      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Canvas Size
          </h3>
          <span className="text-[11px] text-zinc-500 font-mono">
            {outW} × {outH}
          </span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-1.5">
          {ASPECT_RATIOS.map((item) => {
            const active = item.id === aspectRatio.id;
            const iconW = item.ratio >= 1 ? 18 : Math.max(9, Math.round(18 * item.ratio));
            const iconH = item.ratio <= 1 ? 18 : Math.max(9, Math.round(18 / item.ratio));

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onAspectChange(item)}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-center cursor-pointer transition-colors ${
                  active
                    ? "bg-white text-black border-white"
                    : "bg-[#1a1a1f] text-zinc-300 border-[#282830] hover:border-[#3f3f4a]"
                }`}
              >
                <div className="h-5 flex items-center justify-center">
                  <span
                    style={{ width: `${iconW}px`, height: `${iconH}px` }}
                    className={`block rounded-[2px] border-[1.5px] ${
                      active ? "border-black" : "border-zinc-400"
                    }`}
                  />
                </div>
                <span className="text-[11px] font-bold leading-none">{item.label}</span>
                <span
                  className={`text-[9px] leading-none truncate max-w-full ${
                    active ? "text-zinc-700" : "text-zinc-500"
                  }`}
                >
                  {item.tag.split(" ")[0]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Layout Type */}
      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Layout
          </h3>
          <span className="text-[11px] text-zinc-500">
            {LAYOUT_TYPES.find((l) => l.id === layoutId)?.name}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {LAYOUT_TYPES.map((layout) => {
            const active = layout.id === layoutId;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => onLayoutChange(layout.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border cursor-pointer transition-colors ${
                  active
                    ? "bg-white text-black border-white"
                    : "bg-[#1a1a1f] text-zinc-300 border-[#282830] hover:border-[#3f3f4a]"
                }`}
              >
                <LayoutMiniIcon
                  layoutId={layout.id}
                  photoCount={photoCount}
                  aspectRatio={aspectRatio.ratio}
                  active={active}
                />
                <span className="text-[11px] font-semibold leading-tight truncate max-w-full">
                  {layout.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Spacing, Border, Corners & Background */}
      <section className="space-y-3 pt-4 border-t border-[#23232a]">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          Grid Style
        </h3>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-zinc-300 font-medium">Spacing (Gap)</span>
              <span className="text-zinc-500 tabular-nums">{gap}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="28"
              step="2"
              value={gap}
              onChange={(e) => onGapChange(Number(e.target.value))}
              className="dg-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-zinc-300 font-medium">Outer Frame</span>
              <span className="text-zinc-500 tabular-nums">{padding}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="36"
              step="2"
              value={padding}
              onChange={(e) => onPaddingChange(Number(e.target.value))}
              className="dg-slider"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-zinc-300 font-medium">Corner Radius</span>
              <span className="text-zinc-500 tabular-nums">{radius}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="28"
              step="2"
              value={radius}
              onChange={(e) => onRadiusChange(Number(e.target.value))}
              className="dg-slider"
            />
          </div>

          <div>
            <div className="flex justify-between items-center text-xs mb-2">
              <span className="text-zinc-300 font-medium">Background</span>
              <span className="text-zinc-500 font-mono text-[11px]">
                {bgColor === "transparent" ? "None (PNG)" : bgColor.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {BG_SWATCHES.map((swatch) => {
                const isNone = swatch.value === "transparent";
                const active = bgColor.toLowerCase() === swatch.value.toLowerCase();
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    title={swatch.label}
                    onClick={() => {
                      onBgColorChange(swatch.value);
                      if (isNone && exportFormat !== "image/png") {
                        onExportFormatChange("image/png");
                      }
                    }}
                    style={isNone ? undefined : { backgroundColor: swatch.value }}
                    className={`w-7 h-7 rounded-lg border cursor-pointer transition-transform relative overflow-hidden flex items-center justify-center ${
                      isNone ? "dg-checkerboard-sm" : ""
                    } ${
                      active
                        ? "ring-2 ring-white ring-offset-2 ring-offset-[#141417] scale-105 border-white/50"
                        : "border-white/20 hover:scale-105"
                    }`}
                  >
                    {isNone && (
                      <span className="w-[140%] h-[1.5px] bg-red-400/90 -rotate-45 block pointer-events-none" />
                    )}
                  </button>
                );
              })}
              <label
                title="Custom color"
                className="w-7 h-7 rounded-lg border border-dashed border-zinc-500 flex items-center justify-center text-[10px] font-bold text-zinc-400 cursor-pointer hover:border-white hover:text-white overflow-hidden relative"
              >
                +
                <input
                  type="color"
                  value={bgColor === "transparent" ? "#000000" : bgColor}
                  onChange={(e) => onBgColorChange(e.target.value)}
                  className="opacity-0 absolute inset-0 cursor-pointer"
                />
              </label>
            </div>
            {bgColor === "transparent" && exportFormat === "image/jpeg" && (
              <p className="text-[11px] text-amber-300/90 mt-1.5">
                JPG doesn&apos;t support transparency — switch to PNG for no background.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 4. Optional 1-Line Dump Stamp */}
      <section className="pt-4 border-t border-[#23232a]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Dump Stamp
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={stamp.enabled}
            onClick={() => onStampChange({ ...stamp, enabled: !stamp.enabled })}
            className={`w-9 h-5 rounded-full transition-colors p-0.5 cursor-pointer flex items-center ${
              stamp.enabled ? "bg-white justify-end" : "bg-[#272730] justify-start"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full transition-colors ${
                stamp.enabled ? "bg-black" : "bg-zinc-400"
              }`}
            />
          </button>
        </div>

        {stamp.enabled && (
          <div className="mt-3 space-y-2.5">
            <input
              type="text"
              maxLength={32}
              value={stamp.text}
              onChange={(e) => onStampChange({ ...stamp, text: e.target.value })}
              placeholder="e.g. DEC '26 • PHOTO DUMP"
              className="w-full px-3 py-2 rounded-xl bg-[#0e0e11] border border-[#2a2a33] text-xs font-semibold text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/50"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg bg-[#1a1a1f] p-0.5 border border-[#282830]">
                {[
                  { id: "left", icon: AlignLeft, label: "Left" },
                  { id: "center", icon: AlignCenter, label: "Center" },
                  { id: "right", icon: AlignRight, label: "Right" },
                ].map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    title={label}
                    onClick={() => onStampChange({ ...stamp, align: id })}
                    className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                      stamp.align === id
                        ? "bg-white text-black"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-lg bg-[#1a1a1f] p-0.5 border border-[#282830]">
                {[
                  { id: "clean", label: "Clean" },
                  { id: "mono", label: "Mono" },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onStampChange({ ...stamp, style: st.id })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      stamp.style === st.id
                        ? "bg-white text-black"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 5. Export Format, Quality & Buttons */}
      <section className="space-y-3 pt-4 border-t border-[#23232a]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Format
            </span>
            <div className="inline-flex rounded-lg bg-[#1a1a1f] p-0.5 border border-[#282830]">
              {[
                { id: "image/png", label: "PNG" },
                { id: "image/jpeg", label: "JPG" },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onExportFormatChange(fmt.id)}
                  className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    exportFormat === fmt.id
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1 items-end">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Quality
            </span>
            <div className="inline-flex rounded-lg bg-[#1a1a1f] p-0.5 border border-[#282830]">
              {[
                { val: 1, label: "1× HD" },
                { val: 2, label: "2× Ultra" },
              ].map((q) => (
                <button
                  key={q.val}
                  type="button"
                  onClick={() => onExportScaleChange(q.val)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                    exportScale === q.val
                      ? "bg-white text-black"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            disabled={!canExport || isRendering}
            onClick={onPreview}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[#32323c] bg-[#1b1b21] text-white text-sm font-semibold hover:bg-[#23232b] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            {isRendering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
            Preview
          </button>

          <button
            type="button"
            disabled={!canExport || isRendering}
            onClick={onDownload}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            {isRendering ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            Download
          </button>
        </div>
      </section>
    </aside>
  );
}
