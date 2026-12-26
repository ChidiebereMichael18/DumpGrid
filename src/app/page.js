"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  Download,
  Eye,
  History,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { ASPECT_RATIOS } from "../lib/layouts";
import { renderGridToDataUrl } from "../lib/renderGrid";
import {
  canNativeShareFile,
  createShareableFile,
  downloadBlobUrl,
  isIOSDevice,
} from "../lib/saveImage";
import {
  deleteGridFromHistory,
  getGridHistory,
  saveGridToHistory,
} from "../lib/gridHistory";
import { GridCanvas } from "../components/GridCanvas";
import { ControlPanel } from "../components/ControlPanel";
import { PreviewModal } from "../components/PreviewModal";
import { HistoryModal } from "../components/HistoryModal";
import { CoffeeModal } from "../components/CoffeeModal";
import { DumpGridLogo } from "../components/DumpGridLogo";

const MAX_PHOTOS = 16;

function getDefaultStampText() {
  const now = new Date();
  const months = [
    "JAN",
    "FEB",
    "MAR",
    "APR",
    "MAY",
    "JUN",
    "JUL",
    "AUG",
    "SEP",
    "OCT",
    "NOV",
    "DEC",
  ];
  const yr = String(now.getFullYear()).slice(-2);
  return `${months[now.getMonth()]} '${yr}`;
}

export default function Home() {
  const [photos, setPhotos] = useState([]); // { id, url, name, focalX, focalY, zoom }
  const [aspectRatio, setAspectRatio] = useState(ASPECT_RATIOS[0]); // Default 9:16
  const [layoutId, setLayoutId] = useState("auto");
  const [gap, setGap] = useState(6);
  const [padding, setPadding] = useState(0);
  const [radius, setRadius] = useState(0);
  const [bgColor, setBgColor] = useState("#000000");
  const [stamp, setStamp] = useState({
    enabled: false,
    text: "PHOTO DUMP",
    align: "center",
    style: "clean",
  });
  const [exportFormat, setExportFormat] = useState("image/png");
  const [exportScale, setExportScale] = useState(1);

  const [selectedIndex, setSelectedIndex] = useState(null);
  const [swapIndex, setSwapIndex] = useState(null);
  const [isRendering, setIsRendering] = useState(false);
  const [previewResult, setPreviewResult] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showCoffee, setShowCoffee] = useState(false);
  const [notice, setNotice] = useState(null);

  const fileInputRef = useRef(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  // Set client-local month/year stamp default & load IndexedDB history
  useEffect(() => {
    setStamp((prev) => ({ ...prev, text: getDefaultStampText() }));
    getGridHistory().then(setHistoryItems);
    return () => {
      photosRef.current.forEach((p) => {
        try {
          URL.revokeObjectURL(p.url);
        } catch {
          // ignore
        }
      });
    };
  }, []);

  const showNotice = useCallback((text) => {
    setNotice(text);
    setTimeout(() => {
      setNotice((prev) => (prev === text ? null : prev));
    }, 3200);
  }, []);

  const addFiles = useCallback(
    (fileList) => {
      const incoming = Array.from(fileList || []).filter((f) =>
        f.type.startsWith("image/")
      );
      if (incoming.length === 0) {
        showNotice("Please select image files (JPG, PNG, WEBP, HEIC).");
        return;
      }

      setPhotos((prev) => {
        const remainingSlots = MAX_PHOTOS - prev.length;
        if (remainingSlots <= 0) {
          showNotice(`Maximum ${MAX_PHOTOS} photos reached.`);
          return prev;
        }

        const accepted = incoming.slice(0, remainingSlots);
        if (incoming.length > remainingSlots) {
          showNotice(
            `Added ${accepted.length} photo(s). Max ${MAX_PHOTOS} photos per grid.`
          );
        }

        const created = accepted.map((file, idx) => ({
          id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          url: URL.createObjectURL(file),
          name: file.name,
          focalX: 0.5,
          focalY: 0.5,
          zoom: 1,
        }));

        return [...prev, ...created];
      });
      setSwapIndex(null);
      setSelectedIndex(null);
    },
    [showNotice]
  );

  const handleFileInputChange = (e) => {
    if (e.target.files?.length) {
      addFiles(e.target.files);
    }
    e.target.value = "";
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleRemovePhoto = (index) => {
    setPhotos((prev) => {
      const target = prev[index];
      if (target) {
        try {
          URL.revokeObjectURL(target.url);
        } catch {
          // ignore
        }
      }
      return prev.filter((_, i) => i !== index);
    });
    setSwapIndex(null);
    setSelectedIndex(null);
  };

  const handleClearAll = () => {
    photos.forEach((p) => {
      try {
        URL.revokeObjectURL(p.url);
      } catch {
        // ignore
      }
    });
    setPhotos([]);
    setSwapIndex(null);
    setSelectedIndex(null);
  };

  const handleMovePhoto = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
    setSwapIndex(null);
    setSelectedIndex(target);
  };

  const handleSelectForSwap = (index) => {
    if (index === null) {
      setSwapIndex(null);
      return;
    }
    if (swapIndex === null) {
      setSwapIndex(index);
      setSelectedIndex(null);
      return;
    }
    if (swapIndex === index) {
      setSwapIndex(null);
      return;
    }
    setPhotos((prev) => {
      const next = [...prev];
      const temp = next[swapIndex];
      next[swapIndex] = next[index];
      next[index] = temp;
      return next;
    });
    setSwapIndex(null);
    setSelectedIndex(null);
  };

  const handleShuffle = () => {
    setPhotos((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
    setSwapIndex(null);
    setSelectedIndex(null);
  };

  const handleUpdateFocal = useCallback((index, focalX, focalY) => {
    setPhotos((prev) =>
      prev.map((p, i) => (i === index ? { ...p, focalX, focalY } : p))
    );
  }, []);

  const handleUpdateZoom = useCallback((index, zoom) => {
    setPhotos((prev) =>
      prev.map((p, i) => (i === index ? { ...p, zoom } : p))
    );
  }, []);

  const handleResetTile = useCallback((index) => {
    setPhotos((prev) =>
      prev.map((p, i) =>
        i === index ? { ...p, focalX: 0.5, focalY: 0.5, zoom: 1 } : p
      )
    );
  }, []);

  const handleResetCrops = () => {
    setPhotos((prev) =>
      prev.map((p) => ({ ...p, focalX: 0.5, focalY: 0.5, zoom: 1 }))
    );
    showNotice("Reset all photo crops & zoom to default.");
  };

  const hasCustomCrop = photos.some(
    (p) =>
      Math.abs((p.focalX ?? 0.5) - 0.5) > 0.01 ||
      Math.abs((p.focalY ?? 0.5) - 0.5) > 0.01 ||
      Math.abs((p.zoom ?? 1) - 1) > 0.01
  );

  const buildFilename = (ext) => {
    const safeRatio = aspectRatio.id.replace(":", "x");
    const suffix = exportScale > 1 ? "_2x" : "";
    return `dumpgrid_${safeRatio}_${layoutId}${suffix}.${ext}`;
  };

  const renderCurrentGrid = async () => {
    const result = await renderGridToDataUrl({
      photos,
      layoutId,
      aspectRatio,
      gap,
      padding,
      radius,
      bgColor,
      stamp,
      format: exportFormat,
      scale: exportScale,
    });
    return {
      ...result,
      filename: buildFilename(result.ext),
    };
  };

  const persistGridHistory = async (result) => {
    await saveGridToHistory({
      dataUrl: result.dataUrl,
      aspectId: aspectRatio.id,
      layoutId,
      photoCount: photos.length,
      width: result.width,
      height: result.height,
      ext: result.ext,
    });
    const updated = await getGridHistory();
    setHistoryItems(updated);
  };

  const triggerDownload = (result, prebuiltBlob = null, customFilename = null) => {
    const filename = customFilename || result.filename || buildFilename(result.ext);
    const blob = prebuiltBlob || createShareableFile(result.dataUrl, filename).blob;
    downloadBlobUrl(blob, result.dataUrl, filename);
  };

  const handlePreview = async () => {
    if (photos.length === 0 || isRendering) return;
    setIsRendering(true);
    try {
      const result = await renderCurrentGrid();
      setPreviewResult(result);
    } catch (err) {
      showNotice(err?.message || "Failed to render preview.");
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownload = async () => {
    if (photos.length === 0 || isRendering) return;
    setIsRendering(true);
    try {
      const result = await renderCurrentGrid();
      await persistGridHistory(result);

      if (isIOSDevice()) {
        // On iPhone/iPad: open the Save modal so user always sees the image + "Save to Photos"
        // and long-press option, AND try opening the native iOS Share Sheet right away.
        setPreviewResult(result);
        const { file } = createShareableFile(result.dataUrl, result.filename);
        if (canNativeShareFile(file)) {
          try {
            await navigator.share({ title: "DumpGrid", files: [file] });
            showNotice("Saved!");
          } catch {
            // If iOS timed out the async gesture or user closed sheet,
            // the Save modal is already open right in front of them.
          }
        }
        return;
      }

      triggerDownload(result);
      showNotice(`Saved ${result.width}×${result.height} ${result.ext.toUpperCase()}!`);
    } catch (err) {
      showNotice(err?.message || "Failed to export grid.");
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownloadFromPreview = async (prebuiltBlob, customFilename) => {
    if (!previewResult) return;
    triggerDownload(previewResult, prebuiltBlob, customFilename);
    if (!previewResult.fromHistory) {
      await persistGridHistory(previewResult);
    }
    showNotice(
      `Downloaded ${previewResult.width}×${previewResult.height} ${previewResult.ext.toUpperCase()}!`
    );
  };

  const handleOpenHistoryItem = (item) => {
    const ext = item.ext || "png";
    const safeRatio = (item.aspectId || "grid").replace(":", "x");
    setShowHistory(false);
    setPreviewResult({
      dataUrl: item.dataUrl,
      width: item.width,
      height: item.height,
      ext,
      filename: `dumpgrid_${safeRatio}.${ext}`,
      fromHistory: true,
    });
  };

  const handleDeleteHistoryItem = async (id) => {
    await deleteGridFromHistory(id);
    const updated = await getGridHistory();
    setHistoryItems(updated);
  };

  return (
    <div className="min-h-screen bg-[#0c0c0e] text-zinc-100 flex flex-col">
      {/* Hidden Multi-Select Gallery Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#0c0c0e]/90 backdrop-blur-md border-b border-[#202026]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <DumpGridLogo size={32} className="shrink-0" />
            <div className="leading-tight">
              <h1 className="text-base font-extrabold tracking-tight text-white">
                DumpGrid
              </h1>
              <p className="text-[11px] text-zinc-500 hidden sm:block">
                Fast photo grid maker • No login
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistory(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#282830] bg-[#151519] text-xs font-semibold text-zinc-300 hover:text-white hover:border-[#3c3c48] cursor-pointer transition-colors"
            >
              <History className="w-3.5 h-3.5" />
              <span>Recent</span>
              {historyItems.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#272730] text-[10px] text-zinc-200 leading-none">
                  {historyItems.length}
                </span>
              )}
            </button>

            {photos.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={isRendering}
                  onClick={handlePreview}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2c2c36] bg-[#18181d] text-xs font-semibold text-zinc-200 hover:bg-[#222229] cursor-pointer transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  disabled={isRendering}
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-black text-xs font-bold hover:bg-zinc-200 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Notice Toast */}
      {notice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-white text-black text-xs font-bold shadow-xl">
          {notice}
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Left / Main Column: Live Grid Stage + Photo Tray */}
          <div className="w-full flex-1 min-w-0 flex flex-col gap-4">
            <GridCanvas
              photos={photos}
              layoutId={layoutId}
              aspectRatio={aspectRatio}
              exportScale={exportScale}
              gap={gap}
              padding={padding}
              radius={radius}
              bgColor={bgColor}
              stamp={stamp}
              swapIndex={swapIndex}
              selectedIndex={selectedIndex}
              onSelectTile={setSelectedIndex}
              onSelectForSwap={handleSelectForSwap}
              onRemovePhoto={handleRemovePhoto}
              onUpdateFocal={handleUpdateFocal}
              onUpdateZoom={handleUpdateZoom}
              onResetTile={handleResetTile}
              onOpenPicker={openFilePicker}
              onDropFiles={addFiles}
            />

            {/* Photo Tray */}
            {photos.length > 0 && (
              <div className="bg-[#141417] border border-[#24242b] rounded-2xl p-3.5 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Photos
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-md bg-[#202027] text-zinc-300 font-semibold tabular-nums">
                      {photos.length} / {MAX_PHOTOS}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {photos.length < MAX_PHOTOS && (
                      <button
                        type="button"
                        onClick={openFilePicker}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-black text-xs font-bold hover:bg-zinc-200 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Photos
                      </button>
                    )}
                    {photos.length >= 2 && (
                      <button
                        type="button"
                        onClick={handleShuffle}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1d1d23] border border-[#2c2c35] text-xs font-semibold text-zinc-300 hover:text-white hover:border-[#41414e] cursor-pointer transition-colors"
                      >
                        <Shuffle className="w-3 h-3" />
                        Shuffle
                      </button>
                    )}
                    {hasCustomCrop && (
                      <button
                        type="button"
                        onClick={handleResetCrops}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1d1d23] border border-[#2c2c35] text-xs font-semibold text-zinc-300 hover:text-white hover:border-[#41414e] cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset Crop
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1d1d23] border border-[#2c2c35] text-xs font-semibold text-red-400 hover:bg-red-500/15 hover:border-red-500/40 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      Clear
                    </button>
                  </div>
                </div>

                {/* Horizontal Thumbnail Strip */}
                <div className="flex items-center gap-2.5 overflow-x-auto dg-scroll pb-1">
                  {photos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      onClick={() =>
                        setSelectedIndex(selectedIndex === idx ? null : idx)
                      }
                      className={`relative shrink-0 w-18 h-18 rounded-xl overflow-hidden border group cursor-pointer ${
                        swapIndex === idx
                          ? "border-amber-400 ring-2 ring-amber-400/50"
                          : selectedIndex === idx
                          ? "border-white ring-2 ring-white/40"
                          : "border-[#2a2a33]"
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={`Thumbnail ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />

                      {/* Index number */}
                      <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-black/70 text-[10px] font-bold text-white leading-none">
                        {idx + 1}
                      </span>

                      {/* Remove button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemovePhoto(idx);
                        }}
                        title="Remove"
                        className="absolute top-1 right-1 w-4.5 h-4.5 rounded-full bg-black/75 text-white hover:bg-red-500 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>

                      {/* Reorder arrows */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/70 px-1 py-0.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      >
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMovePhoto(idx, -1)}
                          title="Move left"
                          className="text-white disabled:opacity-25 hover:text-zinc-300 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === photos.length - 1}
                          onClick={() => handleMovePhoto(idx, 1)}
                          title="Move right"
                          className="text-white disabled:opacity-25 hover:text-zinc-300 cursor-pointer"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {photos.length < MAX_PHOTOS && (
                    <button
                      type="button"
                      onClick={openFilePicker}
                      title="Add more photos"
                      className="shrink-0 w-18 h-18 rounded-xl border border-dashed border-[#343440] bg-[#19191f] hover:border-white/50 hover:bg-[#202028] flex flex-col items-center justify-center gap-1 text-zinc-400 hover:text-white cursor-pointer transition-colors"
                    >
                      <Plus className="w-4.5 h-4.5" />
                      <span className="text-[10px] font-semibold">Add</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Size, Layout & Style Controls */}
          <ControlPanel
            photoCount={photos.length}
            aspectRatio={aspectRatio}
            onAspectChange={setAspectRatio}
            layoutId={layoutId}
            onLayoutChange={setLayoutId}
            gap={gap}
            onGapChange={setGap}
            padding={padding}
            onPaddingChange={setPadding}
            radius={radius}
            onRadiusChange={setRadius}
            bgColor={bgColor}
            onBgColorChange={setBgColor}
            stamp={stamp}
            onStampChange={setStamp}
            exportFormat={exportFormat}
            onExportFormatChange={setExportFormat}
            exportScale={exportScale}
            onExportScaleChange={setExportScale}
            onPreview={handlePreview}
            onDownload={handleDownload}
            isRendering={isRendering}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1c1c22] py-6 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p>
            100% client-side — your photos never leave your device. Made with evil by{" "}
            <a
              href="https://github.com/ChidiebereMichael18"
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 underline hover:text-white"
            >
              IFearAids
            </a>
          </p>
          <button
            type="button"
            onClick={() => setShowCoffee(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs cursor-pointer transition-colors"
          >
            <Coffee className="w-3.5 h-3.5" />
            Buy Me a Coffee
          </button>
        </div>
      </footer>

      {/* Full-Screen Rendered Preview / iPhone Save Modal */}
      <PreviewModal
        preview={previewResult}
        onClose={() => setPreviewResult(null)}
        onDownload={handleDownloadFromPreview}
        onShared={() => showNotice("Ready in Photos / Share Sheet!")}
      />

      {/* Saved History Modal */}
      <HistoryModal
        open={showHistory}
        items={historyItems}
        onClose={() => setShowHistory(false)}
        onDelete={handleDeleteHistoryItem}
        onOpenItem={handleOpenHistoryItem}
      />

      {/* Buy Me a Coffee Popup */}
      <CoffeeModal open={showCoffee} onClose={() => setShowCoffee(false)} />
    </div>
  );
}
