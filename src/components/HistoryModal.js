"use client";
import { useEffect } from "react";
import { Download, Trash2, X } from "lucide-react";

export function HistoryModal({ open, items, onClose, onDelete, onOpenItem }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[85vh] bg-[#141417] border border-[#2a2a32] rounded-2xl flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#23232a]">
          <div>
            <h2 className="text-sm font-bold text-white">Recent Grids</h2>
            <p className="text-xs text-zinc-500">
              Saved locally in your browser (last 8 exports)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history"
            className="w-8 h-8 rounded-lg bg-[#1e1e24] text-zinc-300 hover:bg-[#2a2a33] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto dg-scroll p-5">
          {items.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-500">
              No exported grids yet. Download a grid and it will show up here.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#1b1b20] border border-[#282830] rounded-xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    className="aspect-square bg-[#0c0c0e] p-2 flex items-center justify-center cursor-pointer hover:bg-[#111116] transition-colors"
                    title="View & Save"
                  >
                    <img
                      src={item.dataUrl}
                      alt={`Grid ${item.aspectId}`}
                      className="max-w-full max-h-full object-contain rounded"
                    />
                  </button>
                  <div className="p-2.5 flex items-center justify-between gap-2 border-t border-[#26262e]">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {item.aspectId} • {item.photoCount} pics
                      </p>
                      <p className="text-[10px] text-zinc-500 font-mono">
                        {item.width}×{item.height}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenItem(item)}
                        title="Open & Save to Photos"
                        className="w-7 h-7 rounded-lg bg-white text-black hover:bg-zinc-200 flex items-center justify-center cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        title="Delete"
                        className="w-7 h-7 rounded-lg bg-[#26262e] text-zinc-400 hover:text-red-400 hover:bg-[#312226] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
