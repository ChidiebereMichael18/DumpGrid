"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trash2, Share2, Download, Clock, Sparkles, LayoutGrid, Check } from "lucide-react";
import { getHistory, deleteFromHistory } from "../../services/historyService";

export const HistoryView = () => {
  const [history, setHistory] = useState([]);
  const [copiedId, setCopiedId] = useState(null);

  const loadHistory = () => {
    setHistory(getHistory());
  };

  useEffect(() => {
    loadHistory();
    window.addEventListener("dumpgrid_history_updated", loadHistory);
    return () => {
      window.removeEventListener("dumpgrid_history_updated", loadHistory);
    };
  }, []);

  const handleShare = async (id, url) => {
    try {
      const fullUrl = window.location.origin + url;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      alert("Failed to copy link: " + err.message);
    }
  };

  const handleDownload = (url, label) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = `dumpgrid_${label.toLowerCase().replace(/\s+/g, "_")}_${Date.now()}.png`;
    link.click();
  };

  const handleDelete = (id) => {
    deleteFromHistory(id);
  };

  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="flex justify-between items-center mb-2 px-2">
        <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em]">
          Your Creations Archive ({history.length})
        </span>
        {history.length > 0 && (
          <button
            onClick={() => {
              if (confirm("Are you sure you want to clear your entire history?")) {
                localStorage.removeItem("dumpgrid_history");
                loadHistory();
              }
            }}
            className="text-[10px] font-black text-red-500/50 hover:text-red-500 uppercase tracking-widest transition-colors cursor-pointer"
          >
            Clear Archive
          </button>
        )}
      </div>

      <AnimatePresence mode="popLayout">
        {history.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-80 glass-card rounded-[40px] border border-white/5 flex flex-col items-center justify-center gap-4 text-center p-6"
          >
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
              <Clock className="text-gray-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-white mb-1">Archive is empty</p>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                Creations you enhance or dump will appear here
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 w-full"
          >
            {history.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", damping: 20, stiffness: 200 }}
                className="relative aspect-square rounded-[32px] overflow-hidden group border border-white/5 shadow-2xl bg-black"
              >
                {/* Image */}
                <img
                  src={item.url}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  alt={item.label}
                  loading="lazy"
                />

                {/* Info Overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-6 flex flex-col gap-1 transition-opacity duration-300">
                  <div className="flex items-center gap-1.5">
                    {item.type === "enhance" ? (
                      <Sparkles size={11} className="text-violet-400" />
                    ) : (
                      <LayoutGrid size={11} className="text-blue-400" />
                    )}
                    <span className="text-[9px] font-black uppercase tracking-wider text-gray-400">
                      {item.type === "enhance" ? "Enhanced" : "Collage"}
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-white tracking-wide">
                    {item.label}
                  </span>
                  <span className="text-[9px] text-gray-500 font-medium">
                    {formatDate(item.timestamp)}
                  </span>
                </div>

                {/* Hover Action Overlay */}
                <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 backdrop-blur-sm">
                  {/* Share button */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleShare(item.id, item.url)}
                    className="w-12 h-12 rounded-full glass hover:bg-white/10 flex items-center justify-center text-white cursor-pointer relative"
                    title="Copy Share Link"
                  >
                    <AnimatePresence mode="wait">
                      {copiedId === item.id ? (
                        <motion.div
                          key="check"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                        >
                          <Check size={16} className="text-emerald-400" />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="share"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                        >
                          <Share2 size={16} />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.button>

                  {/* Download button */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleDownload(item.url, item.label)}
                    className="w-12 h-12 rounded-full glass hover:bg-white/10 flex items-center justify-center text-white cursor-pointer"
                    title="Download"
                  >
                    <Download size={16} />
                  </motion.button>

                  {/* Delete button */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleDelete(item.id)}
                    className="w-12 h-12 rounded-full bg-red-950/40 border border-red-500/20 hover:bg-red-900/40 flex items-center justify-center text-red-400 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </motion.button>
                </div>

                {/* Copied Toast Banner inside card */}
                <AnimatePresence>
                  {copiedId === item.id && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-4 inset-x-4 bg-emerald-500/90 text-black py-1.5 px-3 rounded-full text-[9px] font-black uppercase tracking-wider text-center shadow-lg"
                    >
                      Link Copied!
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
