"use client";
import { useEffect, useState } from "react";
import { Check, Coffee, Copy, X } from "lucide-react";
import { DumpGridLogo } from "./DumpGridLogo";

const BANK_NAME = "Palmpay";
const ACCOUNT_NUMBER = "8120414388";

export function CoffeeModal({ open, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ACCOUNT_NUMBER);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const input = document.createElement("input");
      input.value = ACCOUNT_NUMBER;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-[#141417] border border-[#2a2a32] rounded-2xl overflow-hidden shadow-2xl"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#23232a]">
          <div className="flex items-center gap-2.5">
            <DumpGridLogo size={26} />
            <span className="text-sm font-bold text-white">Buy Me a Coffee</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="w-8 h-8 rounded-lg bg-[#1e1e24] text-zinc-300 hover:bg-[#2a2a33] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                Enjoying DumpGrid?
              </p>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                DumpGrid is 100% free with no ads or login. Support the developer with a coffee anytime.
              </p>
            </div>
          </div>

          {/* Account details card */}
          <div className="rounded-xl bg-[#0e0e11] border border-[#25252d] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-medium">Bank</span>
              <span className="text-white font-bold">{BANK_NAME}</span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e1e25]">
              <div>
                <p className="text-[11px] text-zinc-500 font-medium">Account Number</p>
                <p className="text-lg font-extrabold tracking-wider text-white font-mono mt-0.5">
                  {ACCOUNT_NUMBER}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  copied
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-white text-black hover:bg-zinc-200"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl border border-[#2d2d36] bg-[#1a1a20] hover:bg-[#22222a] text-xs font-semibold text-zinc-200 cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
