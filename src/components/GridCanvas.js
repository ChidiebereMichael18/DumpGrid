"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ImagePlus,
  Move,
  RotateCcw,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import { computeLayoutCells } from "../lib/layouts";
import {
  computePixelRects,
  getStampBandHeight,
  isLightColor,
} from "../lib/renderGrid";

export function GridCanvas({
  photos,
  layoutId,
  aspectRatio,
  exportScale,
  gap,
  padding,
  radius,
  bgColor,
  stamp,
  swapIndex,
  selectedIndex,
  onSelectTile,
  onSelectForSwap,
  onRemovePhoto,
  onUpdateFocal,
  onUpdateZoom,
  onResetTile,
  onOpenPicker,
  onDropFiles,
}) {
  const frameRef = useRef(null);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [panState, setPanState] = useState(null);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ width: rect.width, height: rect.height });
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aspectRatio.id, photos.length]);

  const refScale = useMemo(() => {
    if (frameSize.width === 0 || frameSize.height === 0) return 1;
    return Math.min(frameSize.width, frameSize.height) / 540;
  }, [frameSize]);

  const stampBandH = useMemo(() => {
    if (frameSize.width === 0 || frameSize.height === 0) return 0;
    return getStampBandHeight(frameSize.width, frameSize.height, stamp);
  }, [frameSize, stamp]);

  // Compute exact cell pixel rectangles matching renderGrid.js
  const pixelRects = useMemo(() => {
    if (photos.length === 0 || frameSize.width === 0 || frameSize.height === 0) {
      return [];
    }
    const scaledGap = gap * refScale;
    const scaledPadding = padding * refScale;
    const gridAreaRatio =
      (frameSize.width - scaledPadding * 2) /
      Math.max(1, frameSize.height - scaledPadding * 2 - stampBandH);

    const cells = computeLayoutCells(
      layoutId,
      photos.length,
      stampBandH > 0 ? gridAreaRatio : aspectRatio.ratio
    );
    return computePixelRects(
      cells,
      frameSize.width,
      frameSize.height,
      scaledGap,
      scaledPadding,
      stampBandH
    );
  }, [photos.length, layoutId, aspectRatio.ratio, frameSize, gap, padding, refScale, stampBandH]);

  const scaledRadius = radius * refScale;
  const scaledPadding = padding * refScale;

  // Pointer drag inside a tile to pan crop; quick tap selects tile (great for mobile!)
  const handlePointerDown = (e, index, rect) => {
    if (e.button !== 0) return;
    if (swapIndex !== null) {
      e.preventDefault();
      onSelectForSwap(index);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const photo = photos[index];
    setPanState({
      index,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      startFocalX: photo.focalX ?? 0.5,
      startFocalY: photo.focalY ?? 0.5,
      zoom: photo.zoom ?? 1,
      cellW: rect.w,
      cellH: rect.h,
    });
  };

  const handlePointerMove = (e) => {
    if (!panState) return;
    const dx = e.clientX - panState.startX;
    const dy = e.clientY - panState.startY;
    const dist = Math.hypot(dx, dy);

    if (!panState.moved && dist < 5) return;

    if (!panState.moved) {
      setPanState((prev) => (prev ? { ...prev, moved: true } : null));
    }

    const sensitivityX = Math.max(80, panState.cellW * panState.zoom);
    const sensitivityY = Math.max(80, panState.cellH * panState.zoom);
    const nextX = Math.max(0, Math.min(1, panState.startFocalX - dx / sensitivityX));
    const nextY = Math.max(0, Math.min(1, panState.startFocalY - dy / sensitivityY));
    onUpdateFocal(panState.index, nextX, nextY);
  };

  const handlePointerUp = () => {
    if (!panState) return;
    if (!panState.moved) {
      // Quick tap toggles selection for touch/mobile controls
      onSelectTile(selectedIndex === panState.index ? null : panState.index);
    }
    setPanState(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDraggingFiles(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDraggingFiles(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingFiles(false);
    if (e.dataTransfer?.files?.length) {
      onDropFiles(e.dataTransfer.files);
    }
  };

  const maxBoxStyle = useMemo(() => {
    const r = aspectRatio.ratio;
    if (r < 0.7) {
      return { maxWidth: "340px", aspectRatio: `${aspectRatio.width} / ${aspectRatio.height}` };
    }
    if (r < 0.95) {
      return { maxWidth: "440px", aspectRatio: `${aspectRatio.width} / ${aspectRatio.height}` };
    }
    if (r <= 1.05) {
      return { maxWidth: "520px", aspectRatio: `${aspectRatio.width} / ${aspectRatio.height}` };
    }
    return { maxWidth: "660px", aspectRatio: `${aspectRatio.width} / ${aspectRatio.height}` };
  }, [aspectRatio]);

  if (photos.length === 0) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={onOpenPicker}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenPicker();
          }
        }}
        className={`w-full min-h-[380px] sm:min-h-[460px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-4 px-6 py-12 text-center cursor-pointer transition-colors ${
          isDraggingFiles
            ? "border-white bg-[#1a1a20]"
            : "border-[#2c2c34] bg-[#121215] hover:border-[#454552] hover:bg-[#151519]"
        }`}
      >
        <div className="w-14 h-14 rounded-2xl bg-[#1e1e24] border border-[#2d2d36] flex items-center justify-center text-zinc-200">
          <ImagePlus className="w-6 h-6" />
        </div>
        <div className="space-y-1.5 max-w-sm">
          <h2 className="text-lg font-bold text-white">Select photos from your gallery</h2>
          <p className="text-sm text-zinc-400">
            Pick 2 to 16 pictures at once, or drag & drop them here. Choose any layout and ratio like 9:16, 4:5, or 1:1.
          </p>
        </div>
        <span className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 transition-colors">
          <ImagePlus className="w-4 h-4" />
          Choose Photos
        </span>
      </div>
    );
  }

  const activePhoto =
    selectedIndex !== null && photos[selectedIndex] ? photos[selectedIndex] : null;
  const stampLightBg = isLightColor(bgColor);
  const stampIsTransparent = bgColor === "transparent";

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="w-full flex flex-col items-center"
    >
      {/* Swap Mode Helper Banner */}
      {swapIndex !== null && (
        <div className="mb-3 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-medium flex items-center gap-2">
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span>Tap another photo to swap with #{swapIndex + 1}</span>
          <button
            type="button"
            onClick={() => onSelectForSwap(null)}
            className="ml-1 underline text-white cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Exact Aspect-Ratio Stage */}
      <div
        className={`w-full flex items-center justify-center rounded-2xl p-3 sm:p-5 bg-[#121215] border transition-colors ${
          isDraggingFiles ? "border-white bg-[#19191f]" : "border-[#232329]"
        }`}
      >
        <div
          ref={frameRef}
          style={{
            ...maxBoxStyle,
            backgroundColor: stampIsTransparent ? undefined : bgColor,
          }}
          className={`relative w-full overflow-hidden shadow-2xl ring-1 ring-white/10 select-none touch-none ${
            stampIsTransparent ? "dg-checkerboard" : ""
          }`}
        >
          {pixelRects.map((rect, idx) => {
            const photo = photos[idx];
            if (!photo) return null;
            const isSelectedSwap = swapIndex === idx;
            const isSelected = selectedIndex === idx;
            const isPanning = panState?.index === idx && panState.moved;
            const fx = photo.focalX ?? 0.5;
            const fy = photo.focalY ?? 0.5;
            const zoom = photo.zoom ?? 1;

            return (
              <div
                key={photo.id}
                onPointerDown={(e) => handlePointerDown(e, idx, rect)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  position: "absolute",
                  left: `${rect.x}px`,
                  top: `${rect.y}px`,
                  width: `${rect.w}px`,
                  height: `${rect.h}px`,
                  borderRadius: `${scaledRadius}px`,
                }}
                className={`group overflow-hidden bg-zinc-900 ${
                  swapIndex !== null
                    ? "cursor-pointer"
                    : isPanning
                    ? "cursor-grabbing"
                    : "cursor-grab"
                } ${
                  isSelectedSwap
                    ? "ring-2 ring-amber-400 z-20"
                    : isSelected
                    ? "ring-2 ring-white z-20"
                    : swapIndex !== null
                    ? "hover:ring-2 hover:ring-white/80 z-10"
                    : ""
                }`}
              >
                <img
                  src={photo.url}
                  alt={`Photo ${idx + 1}`}
                  draggable={false}
                  style={{
                    objectPosition: `${fx * 100}% ${fy * 100}%`,
                    transform: zoom > 1 ? `scale(${zoom})` : undefined,
                    transformOrigin: `${fx * 100}% ${fy * 100}%`,
                  }}
                  className="w-full h-full object-cover pointer-events-none select-none"
                />

                {/* Tile Index Badge */}
                <span
                  className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[10px] font-bold text-white/90 transition-opacity pointer-events-none ${
                    isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                >
                  {idx + 1}
                  {zoom > 1.01 ? ` · ${zoom.toFixed(1)}×` : ""}
                </span>

                {/* Quick Actions (visible on hover OR when tapped/selected on mobile) */}
                <div
                  className={`absolute top-1.5 right-1.5 flex items-center gap-1 transition-opacity ${
                    isSelected || isSelectedSwap
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100"
                  }`}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onSelectForSwap(isSelectedSwap ? null : idx)}
                    title="Swap position"
                    className={`w-6.5 h-6.5 rounded-md flex items-center justify-center cursor-pointer transition-colors ${
                      isSelectedSwap
                        ? "bg-amber-400 text-black"
                        : "bg-black/75 text-white hover:bg-white hover:text-black"
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(idx)}
                    title="Remove photo"
                    className="w-6.5 h-6.5 rounded-md bg-black/75 text-white hover:bg-red-500 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Subtle pan hint when dragging */}
                {isPanning && (
                  <div className="absolute inset-0 bg-black/15 flex items-center justify-center pointer-events-none">
                    <span className="px-2 py-1 rounded-md bg-black/75 text-[10px] font-semibold text-white flex items-center gap-1">
                      <Move className="w-3 h-3" /> Reframing
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          {/* Optional Bottom 1-Line Dump Stamp (pixel-matched with renderGrid.js) */}
          {stampBandH > 0 && stamp?.text?.trim() && (
            <div
              style={{
                position: "absolute",
                left: `${Math.max(scaledPadding, Math.round(14 * refScale))}px`,
                right: `${Math.max(scaledPadding, Math.round(14 * refScale))}px`,
                bottom: `${scaledPadding}px`,
                height: `${stampBandH}px`,
                display: "flex",
                alignItems: "center",
                justifyContent:
                  stamp.align === "left"
                    ? "flex-start"
                    : stamp.align === "right"
                    ? "flex-end"
                    : "center",
                pointerEvents: "none",
              }}
            >
              <span
                style={{
                  fontSize: `${Math.max(9, Math.round((stamp.style === "mono" ? 12.5 : 13) * refScale))}px`,
                  letterSpacing: `${Math.round((stamp.style === "mono" ? 2.2 : 2.6) * refScale)}px`,
                  fontFamily:
                    stamp.style === "mono"
                      ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                      : "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
                  fontWeight: stamp.style === "mono" ? 600 : 700,
                  color: stampIsTransparent
                    ? "#ffffff"
                    : stampLightBg
                    ? "rgba(15, 15, 18, 0.84)"
                    : "rgba(255, 255, 255, 0.86)",
                  backgroundColor: stampIsTransparent
                    ? "rgba(12, 12, 14, 0.78)"
                    : "transparent",
                  padding: stampIsTransparent
                    ? `${Math.round(3 * refScale)}px ${Math.round(11 * refScale)}px`
                    : 0,
                  borderRadius: stampIsTransparent ? "999px" : 0,
                  lineHeight: 1.1,
                }}
                className="truncate max-w-full"
              >
                {stamp.text.trim()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Selected Tile Touch / Zoom Controls Bar */}
      {activePhoto && (
        <div className="mt-3 w-full bg-[#16161b] border border-[#2c2c36] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-[180px]">
            <span className="text-xs font-bold text-white shrink-0">
              Photo #{selectedIndex + 1}
            </span>
            <ZoomIn className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <input
              type="range"
              min="1"
              max="2.5"
              step="0.05"
              value={activePhoto.zoom ?? 1}
              onChange={(e) => onUpdateZoom(selectedIndex, Number(e.target.value))}
              aria-label="Zoom selected photo"
              className="dg-slider flex-1"
            />
            <span className="text-[11px] text-zinc-400 font-mono tabular-nums w-9 text-right shrink-0">
              {(activePhoto.zoom ?? 1).toFixed(1)}×
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {photos.length >= 2 && (
              <button
                type="button"
                onClick={() => onSelectForSwap(selectedIndex)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22222a] hover:bg-[#2c2c36] text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                <ArrowLeftRight className="w-3 h-3" />
                Swap
              </button>
            )}
            <button
              type="button"
              onClick={() => onResetTile(selectedIndex)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22222a] hover:bg-[#2c2c36] text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => onRemovePhoto(selectedIndex)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-xs font-semibold text-red-300 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onSelectTile(null)}
              aria-label="Close photo controls"
              className="w-6.5 h-6.5 rounded-lg bg-[#22222a] hover:bg-[#2c2c36] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Tiny Caption */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between w-full px-1 text-xs text-zinc-500 gap-2">
        <span>
          {aspectRatio.label} ({Math.round(aspectRatio.width * exportScale)} ×{" "}
          {Math.round(aspectRatio.height * exportScale)}px)
        </span>
        <span>Tap any photo to zoom or swap • Drag to reframe</span>
      </div>
    </div>
  );
}
