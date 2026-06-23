"use client";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  Sparkles,
  X,
  RotateCcw,
  Eye,
  Sun,
  Moon,
  Share2,
  Check,
} from "lucide-react";
import { ActionButton } from "../ui";
import { ENHANCE_STYLES } from "../../config/enhance";
import { aiService } from "../../services/aiService";
import { addToHistory } from "../../services/historyService";

export const Enhancer = ({ onDownload }) => {
  const [originalImage, setOriginalImage] = useState(null);
  const [image, setImage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [isComparing, setIsComparing] = useState(false);
  const [enhanceStyle, setEnhanceStyle] = useState("brighter");
  const [copied, setCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const previewRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setOriginalImage(url);
    setImage(url);
    setError("");
  };

  const resetImage = () => {
    setImage(originalImage);
    setError("");
  };

  const triggerGeminiEnhance = async () => {
    if (!originalImage) return;
    setError("");
    setIsProcessing(true);
    setStatus("Enhancing…");
    const style =
      ENHANCE_STYLES.find((s) => s.id === enhanceStyle) || ENHANCE_STYLES[0];
    try {
      const enhancedSrc = await aiService.geminiEnhance(originalImage, {
        prompt: style.prompt,
        onStatus: setStatus,
      });
      setImage(enhancedSrc);

      // Auto-save to history
      await addToHistory(enhancedSrc, "enhance", style.name);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsProcessing(false);
      setStatus("");
    }
  };

  const handleShare = async () => {
    if (!image) return;
    setIsSharing(true);
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: image }),
      });
      if (!res.ok) throw new Error("Failed to upload shared image");
      const data = await res.json();
      const fullUrl = window.location.origin + data.url;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      setError("Could not share: " + err.message);
    } finally {
      setIsSharing(false);
    }
  };

  const displaySrc = isComparing && originalImage ? originalImage : image;

  return (
    <div className="w-full flex flex-col items-center gap-8">
      <AnimatePresence mode="wait">
        {!originalImage ? (
          <motion.label
            key="upload"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="w-full aspect-[4/5] md:aspect-video glass-card rounded-[40px] border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-6 cursor-pointer hover:border-white/20 transition-all group"
          >
            <motion.div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center group-hover:scale-110 transition-all duration-500">
              <Upload className="text-gray-500 group-hover:text-white transition-colors" />
            </motion.div>
            <div className="text-center px-6">
              <p className="text-lg font-bold text-white mb-1">Import photo</p>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-widest leading-relaxed">
                Enhance Photo
              </p>
            </div>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </motion.label>
        ) : (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full flex flex-col items-center gap-6"
          >
            {/* Preview */}
            <div className="w-full aspect-[4/5] md:aspect-video glass-card rounded-[40px] overflow-hidden relative group border border-white/5 shadow-2xl">
              {isProcessing && (
                <div className="absolute inset-0 bg-black/75 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3">
                  <div className="w-11 h-11 rounded-full border-2 border-t-white border-white/10 animate-spin" />
                  <p className="text-[10px] font-black text-white/80 uppercase tracking-[0.2em]">
                    {status}
                  </p>
                </div>
              )}

              <motion.div
                ref={previewRef}
                className="w-full h-full flex items-center justify-center bg-[#0a0a0a]"
              >
                <motion.img
                  key={displaySrc}
                  initial={{ opacity: 0.7 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.25 }}
                  src={displaySrc}
                  alt="Preview"
                  className="w-full h-full object-contain"
                />
              </motion.div>

              <div className="absolute top-5 right-5 flex gap-2">
                <button
                  type="button"
                  onPointerDown={() => setIsComparing(true)}
                  onPointerUp={() => setIsComparing(false)}
                  onPointerLeave={() => setIsComparing(false)}
                  className="px-3 py-2 rounded-full glass text-[9px] font-black uppercase tracking-widest text-white/70 hover:text-white flex items-center gap-1.5 cursor-pointer hover:scale-105 active:scale-95 transition-all"
                >
                  <Eye size={12} />
                  Hold
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOriginalImage(null);
                    setImage(null);
                    setError("");
                  }}
                  className="w-9 h-9 rounded-full glass flex items-center justify-center text-white/50 hover:text-white cursor-pointer hover:scale-105 active:scale-95 transition-all"
                >
                  <X size={16} />
                </button>
              </div>

              {isComparing && (
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/70 text-[9px] font-black uppercase tracking-widest text-white/90 text-center">
                  Original
                </div>
              )}
            </div>

            {error && (
              <p className="w-full text-center text-sm text-red-400 px-4">
                {error}
              </p>
            )}

            {/* Selection Options */}
            <div className="w-full flex flex-col gap-3">
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">
                Choose enhancement mode
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                {ENHANCE_STYLES.map((style) => {
                  const isSelected = enhanceStyle === style.id;
                  const Icon = style.id === "brighter" ? Sun : Moon;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      disabled={isProcessing}
                      onClick={() => setEnhanceStyle(style.id)}
                      className={`text-left p-5 rounded-[24px] border transition-all duration-300 flex flex-col gap-2 cursor-pointer disabled:opacity-50 ${
                        isSelected
                          ? "bg-violet-600/10 border-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.15)]"
                          : "glass border-white/5 hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon
                          size={14}
                          className={
                            isSelected ? "text-violet-300" : "text-gray-400"
                          }
                        />
                        <span
                          className={`text-[11px] font-black uppercase tracking-widest ${isSelected ? "text-violet-200" : "text-white"}`}
                        >
                          {style.name}
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-400 leading-relaxed font-semibold">
                        {style.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Main Enhance Button */}
            <button
              type="button"
              disabled={isProcessing}
              onClick={triggerGeminiEnhance}
              className="w-full py-4 rounded-2xl bg-white text-black font-black text-xs uppercase tracking-widest shadow-xl hover:bg-gray-100 disabled:opacity-50 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
            >
              <Sparkles size={15} />
              Enhance Photo
            </button>

            {/* Reset Button (only shows when modified) */}
            {image !== originalImage && (
              <button
                type="button"
                onClick={resetImage}
                className="text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw size={12} />
                Reset to original
              </button>
            )}

            {/* Bottom Actions */}
            <div className="flex gap-4 w-full pt-2 flex-wrap sm:flex-nowrap">
              <ActionButton
                variant="secondary"
                onClick={() => {
                  setOriginalImage(null);
                  setImage(null);
                  setError("");
                }}
                className="flex-1 min-w-[100px]"
              >
                Discard
              </ActionButton>

              {image !== originalImage && (
                <ActionButton
                  variant="secondary"
                  onClick={handleShare}
                  disabled={isSharing || isProcessing}
                  className="flex-1 flex items-center justify-center gap-1.5 min-w-[120px]"
                >
                  {copied ? (
                    <>
                      <Check size={14} className="text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Share2 size={14} />
                      Share Link
                    </>
                  )}
                </ActionButton>
              )}

              <ActionButton
                variant="accent"
                onClick={() => onDownload(previewRef)}
                className="flex-[2] flex items-center justify-center gap-2 min-w-[160px]"
              >
                <Sparkles size={16} />
                Save Image
              </ActionButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
