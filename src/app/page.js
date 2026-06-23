"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import html2canvas from "html2canvas";

// Components
import { Header, Footer } from "../components/layout";
import { Enhancer } from "../components/enhance/Enhancer";
import { GridCreator } from "../components/dump/GridCreator";
import { Modal } from "../components/common/Modal";
import { ActionButton } from "../components/ui";
import { HistoryView } from "../components/history/HistoryView";
import { addToHistory } from "../services/historyService";

export default function Home() {
  const [activeTab, setActiveTab] = useState("enhance"); // 'enhance' or 'dump'
  const [dailyUsage, setDailyUsage] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [previewImages, setPreviewImages] = useState(null);
  const [previousGrid, setPreviousGrid] = useState(null);
  const [showPrevModal, setShowPrevModal] = useState(false);
  
  const gridPreviewRef = useRef(null);

  // Persistence & Usage Tracking
  useEffect(() => {
    const today = new Date().toDateString();
    const lastDate = localStorage.getItem("dumpgrid_last_date");
    const storedUsage = parseInt(localStorage.getItem("dumpgrid_usage") || "0");
    const storedPro = localStorage.getItem("dumpgrid_pro") === "true";
    const storedGrid = localStorage.getItem("dumpgrid_previous");

    if (lastDate !== today) {
      localStorage.setItem("dumpgrid_last_date", today);
      localStorage.setItem("dumpgrid_usage", "0");
      setDailyUsage(0);
    } else {
      setDailyUsage(storedUsage);
    }
    
    setIsPro(storedPro);
    if (storedGrid) setPreviousGrid(storedGrid);
  }, []);

  const incrementUsage = () => {
    if (isPro) return true;
    const newUsage = dailyUsage + 1;
    if (newUsage > 4) {
      alert("HOUSTON, WE HAVE A PROBLEM. Daily Limit Reached (4/day).");
      return false;
    }
    setDailyUsage(newUsage);
    localStorage.setItem("dumpgrid_usage", newUsage.toString());
    return true;
  };

  // Export Handlers
  const handleEnhanceExport = async (ref) => {
    if (!ref.current) return;
    if (!incrementUsage()) return;

    const canvas = await html2canvas(ref.current, {
      backgroundColor: null,
      useCORS: true,
      scale: 3, // High quality
    });
    
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `dumpgrid_aesthetic_${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleGridDownload = async (images) => {
    if (!incrementUsage()) return;
    
    // We'll use a temporary hidden div for the high-quality render
    const tempDiv = document.createElement("div");
    tempDiv.style.position = "fixed";
    tempDiv.style.left = "-9999px";
    tempDiv.className = `grid ${images.length <= 4 ? "grid-cols-2" : images.length <= 9 ? "grid-cols-3" : "grid-cols-4"}`;
    tempDiv.style.width = "1200px"; // High res
    tempDiv.style.gap = "0";
    
    images.forEach(src => {
      const img = document.createElement("img");
      img.src = src;
      img.style.width = "100%";
      img.style.aspectRatio = "1/1";
      img.style.objectFit = "cover";
      tempDiv.appendChild(img);
    });

    document.body.appendChild(tempDiv);
    
    const canvas = await html2canvas(tempDiv, {
      backgroundColor: null,
      useCORS: true,
      scale: 1,
    });
    
    const dataUrl = canvas.toDataURL("image/png");
    setPreviousGrid(dataUrl);
    localStorage.setItem("dumpgrid_previous", dataUrl);
    
    // Auto-save to history
    await addToHistory(dataUrl, "collage", `Collage (${images.length} photos)`);

    const link = document.createElement("a");
    link.download = `dumpgrid_collage_${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    
    document.body.removeChild(tempDiv);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center p-4 md:p-12 overflow-x-hidden">
      <Header dailyUsage={dailyUsage} isPro={isPro} />

      {/* Premium Tab Switcher */}
      <div className="relative flex gap-2 p-1.5 rounded-3xl glass mb-12 w-full max-w-md shadow-2xl">
        <motion.div
          layoutId="tab-bg"
          className="absolute inset-y-1.5 rounded-[22px] bg-white shadow-xl"
          initial={false}
          animate={{
            x: activeTab === "enhance" ? "0%" : activeTab === "dump" ? "100%" : "200%",
            width: "calc(33.333% - 6px)"
          }}
          style={{ left: "6px" }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
        />
        <button
          onClick={() => setActiveTab("enhance")}
          className={`relative z-10 flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors duration-500 ${activeTab === "enhance" ? "text-black" : "text-gray-500 hover:text-white"}`}
        >
          Enhance
        </button>
        <button
          onClick={() => setActiveTab("dump")}
          className={`relative z-10 flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors duration-500 ${activeTab === "dump" ? "text-black" : "text-gray-500 hover:text-white"}`}
        >
          Dump
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`relative z-10 flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-colors duration-500 ${activeTab === "history" ? "text-black" : "text-gray-500 hover:text-white"}`}
        >
          History
        </button>
      </div>

      <main className="w-full max-w-4xl min-h-[500px]">
        <AnimatePresence mode="wait">
          {activeTab === "enhance" ? (
            <motion.div
              key="enhance-tab"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <Enhancer onDownload={handleEnhanceExport} />
            </motion.div>
          ) : activeTab === "dump" ? (
            <motion.div
              key="dump-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <GridCreator 
                onPreview={setPreviewImages} 
                onDownload={handleGridDownload} 
              />
            </motion.div>
          ) : (
            <motion.div
              key="history-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              <HistoryView />
            </motion.div>
          )}
        </AnimatePresence>

        {previousGrid && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-12 flex justify-center"
          >
            <button
              onClick={() => setShowPrevModal(true)}
              className="text-[10px] font-black text-gray-500 uppercase tracking-[0.4em] hover:text-white transition-colors"
            >
              View Last Session
            </button>
          </motion.div>
        )}
      </main>

      <Footer onProToggle={() => { setIsPro(true); localStorage.setItem("dumpgrid_pro", "true"); alert("PRO ACTIVATED. NO LIMITS."); }} />

      {/* Modals */}
      <Modal 
        isOpen={!!previewImages} 
        onClose={() => setPreviewImages(null)} 
        title="Grid Preview"
      >
        <div 
          className={`grid w-full h-full ${previewImages?.length <= 4 ? "grid-cols-2" : previewImages?.length <= 9 ? "grid-cols-3" : "grid-cols-4"}`}
          style={{ gap: 0 }}
        >
          {previewImages?.map((src, i) => (
            <img key={i} src={src} className="w-full aspect-square object-cover" alt="" />
          ))}
        </div>
      </Modal>

      <Modal 
        isOpen={showPrevModal} 
        onClose={() => setShowPrevModal(false)} 
        title="Last Export"
      >
        <div className="w-full flex flex-col items-center">
          <img src={previousGrid} className="w-full h-auto" alt="Previous" />
          <div className="p-8 w-full glass mt-auto border-t border-white/5">
             <ActionButton variant="primary" className="w-full" onClick={() => {
               const link = document.createElement("a");
               link.download = "dumpgrid_archive.png";
               link.href = previousGrid;
               link.click();
             }}>
               Download Archive
             </ActionButton>
          </div>
        </div>
      </Modal>

      {/* Global SVG Filters for Advanced Color Science */}
      <div className="svg-filters">
        <svg xmlns="http://www.w3.org/2000/svg">
          <filter id="iphone-sharpen">
            <feConvolveMatrix order="3" kernelMatrix="0 -1 0 -1 5 -1 0 -1 0" />
          </filter>
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="linear" slope="0.3" />
              <feFuncG type="linear" slope="0.3" />
              <feFuncB type="linear" slope="0.3" />
            </feComponentTransfer>
            <feBlend in="SourceGraphic" mode="overlay" />
          </filter>
        </svg>
      </div>
    </div>
  );
}
