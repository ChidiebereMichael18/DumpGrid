"use client";
import { useEffect, useMemo, useState } from "react";
import { Download, Share, Share2, X } from "lucide-react";
import {
  canNativeShareFile,
  createShareableFile,
  isIOSDevice,
} from "../lib/saveImage";

export function PreviewModal({ preview, onClose, onDownload, onShared }) {
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setIos(isIOSDevice());
  }, []);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview, onClose]);

  const filename = preview?.filename || `dumpgrid.${preview?.ext || "png"}`;

  // Pre-build Blob & File ahead of time so navigator.share() runs synchronously on tap (required by iOS Safari)
  const prepared = useMemo(() => {
    if (!preview?.dataUrl) return { blob: null, file: null };
    return createShareableFile(preview.dataUrl, filename);
  }, [preview?.dataUrl, filename]);

  if (!preview) return null;

  const canShare = canNativeShareFile(prepared.file);

  const handleNativeShare = () => {
    if (!prepared.file || !canShare) {
      onDownload(prepared.blob, filename);
      return;
    }
    // Call navigator.share directly inside the click handler (no await beforehand!)
    navigator
      .share({
        title: "DumpGrid",
        files: [prepared.file],
      })
      .then(() => {
        if (onShared) onShared();
      })
      .catch((err) => {
        // Ignore user cancel; fallback to download if share fails unexpectedly
        if (err && err.name !== "AbortError") {
          onDownload(prepared.blob, filename);
        }
      });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] bg-[#141417] border border-[#2a2a32] rounded-2xl flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#23232a]">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-bold text-white truncate">
              {ios ? "Save Your Grid" : "Full Preview"}
            </h2>
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#222229] text-zinc-300 font-mono shrink-0">
              {preview.width} × {preview.height} • {preview.ext.toUpperCase()}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-8 h-8 rounded-lg bg-[#1e1e24] text-zinc-300 hover:bg-[#2a2a33] hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Rendered Image — touch callout enabled so iPhone users can also long-press -> Save to Photos */}
        <div className="flex-1 min-h-0 p-4 sm:p-6 flex flex-col items-center justify-center bg-[#0b0b0d] overflow-auto gap-3">
          <img
            src={preview.dataUrl}
            alt="Final DumpGrid preview"
            style={{ WebkitTouchCallout: "default" }}
            className={`max-w-full max-h-[60vh] sm:max-h-[66vh] object-contain rounded-lg shadow-xl ring-1 ring-white/10 ${
              preview.isTransparent ? "dg-checkerboard" : ""
            }`}
          />
          {ios && (
            <p className="text-xs text-zinc-400 text-center max-w-sm leading-relaxed">
              Tap <strong className="text-white">Save to Photos</strong> below and choose{" "}
              <strong className="text-white">Save Image</strong> — or press &amp; hold the photo above to add it directly to Photos.
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 px-4 sm:px-5 py-3.5 border-t border-[#23232a]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-[#2f2f38] text-xs sm:text-sm font-medium text-zinc-300 hover:text-white hover:bg-[#1e1e24] cursor-pointer"
          >
            Back
          </button>

          {ios && canShare ? (
            <>
              <button
                type="button"
                onClick={() => onDownload(prepared.blob, filename)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#2f2f38] bg-[#1e1e24] text-xs sm:text-sm font-semibold text-zinc-200 hover:bg-[#282830] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Save to Files
              </button>
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl bg-white text-black text-xs sm:text-sm font-bold hover:bg-zinc-200 cursor-pointer"
              >
                <Share className="w-4 h-4" />
                Save to Photos
              </button>
            </>
          ) : (
            <>
              {canShare && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2f2f38] bg-[#1e1e24] text-sm font-semibold text-white hover:bg-[#282830] cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </button>
              )}
              <button
                type="button"
                onClick={() => onDownload(prepared.blob, filename)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download {preview.ext.toUpperCase()}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
