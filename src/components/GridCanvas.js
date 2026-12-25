"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, ImagePlus, Move, X } from "lucide-react";
import { computeLayoutCells } from "../lib/layouts";
import { computePixelRects } from "../lib/renderGrid";

export function GridCanvas({
  photos,
  layoutId,
  aspectRatio,
  gap,
  padding,
  radius,
  bgColor,
  swapIndex,
  onSelectForSwap,
  onRemovePhoto,
  onUpdateFocal,
  onOpenPicker,
  onDropFiles,
}) {
  const frameRef = useRef(null);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [panState, setPanState] = useState(null); // { index, startX, startY, startFocalX, startFocalY, cellW, cellH }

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

  // Compute exact cell pixel rectangles matching renderGrid.js
  const pixelRects = useMemo(() => {
    if (photos.length === 0 || frameSize.width === 0 || frameSize.height === 0) {
      return [];
    }
    const cells = computeLayoutCells(layoutId, photos.length, aspectRatio.ratio);
    const refScale = Math.min(frameSize.width, frameSize.height) / 540;
    return computePixelRects(
      cells,
      frameSize.width,
      frameSize.height,
      gap * refScale,
      padding * refScale
    );
  }, [photos.length, layoutId, aspectRatio.ratio, frameSize, gap, padding]);

  const scaledRadius = useMemo(() => {
    if (frameSize.width === 0 || frameSize.height === 0) return 0;
    const refScale = Math.min(frameSize.width, frameSize.height) / 540;
    return radius * refScale;
  }, [frameSize, radius]);

  // Pointer drag inside a tile to adjust focal crop position
  const handlePointerDown = (e, index, rect) => {
    if (e.button !== 0) return;
    // If user is in swap mode, clicking another tile performs the swap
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
      startFocalX: photo.focalX ?? 0.5,
      startFocalY: photo.focalY ?? 0.5,
      cellW: rect.w,
      cellH: rect.h,
    });
  };

  const handlePointerMove = (e) => {
    if (!panState) return;
    const dx = e.clientX - panState.startX;
    const dy = e.clientY - panState.startY;
    // Dragging image right reveals more of the left side (decreases focalX)
    const nextX = Math.max(0, Math.min(1, panState.startFocalX - dx / Math.max(80, panState.cellW)));
    const nextY = Math.max(0, Math.min(1, panState.startFocalY - dy / Math.max(80, panState.cellH)));
    onUpdateFocal(panState.index, nextX, nextY);
  };

  const handlePointerUp = () => {
    if (panState) setPanState(null);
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

  // Fit preview cleanly inside viewport regardless of tall (9:16) or wide (16:9) ratio
  const maxBoxStyle = useMemo(() => {
    const r = aspectRatio.ratio;
    // Keep height comfortably within ~62vh on desktop and width within container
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
          <span>Click another photo to swap with #{swapIndex + 1}</span>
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
            backgroundColor: bgColor === "transparent" ? undefined : bgColor,
          }}
          className={`relative w-full overflow-hidden shadow-2xl ring-1 ring-white/10 select-none touch-none ${
            bgColor === "transparent" ? "dg-checkerboard" : ""
          }`}
        >
          {pixelRects.map((rect, idx) => {
            const photo = photos[idx];
            if (!photo) return null;
            const isSelectedSwap = swapIndex === idx;
            const isPanning = panState?.index === idx;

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
                    objectPosition: `${(photo.focalX ?? 0.5) * 100}% ${(photo.focalY ?? 0.5) * 100}%`,
                  }}
                  className="w-full h-full object-cover pointer-events-none select-none"
                />

                {/* Tile Index Badge */}
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[10px] font-bold text-white/90 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  {idx + 1}
                </span>

                {/* Hover Quick Actions */}
                <div
                  className="absolute top-1.5 right-1.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onSelectForSwap(isSelectedSwap ? null : idx)}
                    title="Swap position"
                    className={`w-6 h-6 rounded-md flex items-center justify-center cursor-pointer transition-colors ${
                      isSelectedSwap
                        ? "bg-amber-400 text-black"
                        : "bg-black/70 text-white hover:bg-white hover:text-black"
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(idx)}
                    title="Remove photo"
                    className="w-6 h-6 rounded-md bg-black/70 text-white hover:bg-red-500 flex items-center justify-center cursor-pointer transition-colors"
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
        </div>
      </div>

      {/* Tiny Caption */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between w-full px-1 text-xs text-zinc-500 gap-2">
        <span>
          {aspectRatio.label} ({aspectRatio.width} × {aspectRatio.height}px)
        </span>
        <span>Tip: drag inside any photo to adjust crop, or click ⇄ to swap</span>
      </div>
    </div>
  );
}
