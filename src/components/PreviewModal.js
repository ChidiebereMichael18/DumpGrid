"use client";
import { useEffect } from "react";
import { Download, Share2, X } from "lucide-react";

export function PreviewModal({ preview, onClose, onDownload }) {
  useEffect(() => {
    if (!preview) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [preview, onClose]);

  if (!preview) return null;

  const canShare =
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof File !== "undefined";

  const handleShare = async () => {
    try {
      const res = await fetch(preview.dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `dumpgrid.${preview.ext}`, { type: blob.type });
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        onDownload();
        return;
      }
      await navigator.share({
        title: "DumpGrid",
        files: [file],
      });
    } catch {
      // User cancelled share or unsupported
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] bg-[#141417] border border-[#2a2a32] rounded-2xl flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#23232a]">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold text-white">Full Preview</h2>
            <span className="text-xs px-2 py-0.5 rounded-md bg-[#222229] text-zinc-300 font-mono">
              {preview.width} × {preview.height} • {preview.ext.toUpperCase()}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="w-8 h-8 rounded-lg bg-[#1e1e24] text-zinc-300 hover:bg-[#2a2a33] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Rendered Image */}
        <div className="flex-1 min-h-0 p-4 sm:p-6 flex items-center justify-center bg-[#0b0b0d] overflow-auto">
          <img
            src={preview.dataUrl}
            alt="Final DumpGrid preview"
            className={`max-w-full max-h-[68vh] object-contain rounded-lg shadow-xl ring-1 ring-white/10 ${
              preview.isTransparent ? "dg-checkerboard" : ""
            }`}
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#23232a]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#2f2f38] text-sm font-medium text-zinc-300 hover:text-white hover:bg-[#1e1e24] cursor-pointer"
          >
            Back to Editor
          </button>
          {canShare && (
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#2f2f38] bg-[#1e1e24] text-sm font-semibold text-white hover:bg-[#282830] cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              Share
            </button>
          )}
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download {preview.ext.toUpperCase()}
          </button>
        </div>
      </div>
    </div>
  );
}
