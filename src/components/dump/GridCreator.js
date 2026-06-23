"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, LayoutGrid, Download } from "lucide-react";
import { ActionButton } from "../ui";

export const GridCreator = ({ onPreview, onDownload, initialImages = [] }) => {
  const [images, setImages] = useState(initialImages);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (images.length + files.length > 12) {
      alert("Maximum 12 photos allowed.");
      return;
    }
    const urls = files.map(file => URL.createObjectURL(file));
    setImages((prev) => [...prev, ...urls]);
  };

  const removePhoto = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="w-full flex flex-col items-center gap-8">
      <div className="w-full">
        <div className="flex justify-between items-center mb-6 px-2">
          <div className="flex items-center gap-2">
            <LayoutGrid size={14} className="text-blue-500" />
            <span className="text-[10px] font-black text-white uppercase tracking-[0.3em]">
              {images.length}/12 Slots Filled
            </span>
          </div>
          {images.length > 0 && (
            <button 
              onClick={() => setImages([])}
              className="text-[10px] font-black text-red-500/50 hover:text-red-500 uppercase tracking-widest transition-colors"
            >
              Flush Session
            </button>
          )}
        </div>

        <AnimatePresence mode="popLayout">
          {images.length === 0 ? (
            <motion.label
              key="empty"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="w-full h-80 glass-card rounded-[40px] border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-white/20 transition-all group"
            >
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-blue-500/10 transition-all">
                <Plus className="text-gray-500 group-hover:text-blue-500 transition-colors" />
              </div>
              <span className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] group-hover:text-white transition-colors">Assemble Your Dump</span>
              <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
            </motion.label>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
              {images.map((src, idx) => (
                <motion.div
                  key={src + idx}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  className="relative aspect-square rounded-[24px] overflow-hidden group border border-white/5 shadow-xl"
                >
                  <img src={src} className="w-full h-full object-cover" alt="" />
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => removePhoto(idx)}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 size={14} />
                  </motion.button>
                </motion.div>
              ))}
              {images.length < 12 && (
                <motion.label
                  layout
                  className="aspect-square glass rounded-[24px] flex flex-col items-center justify-center cursor-pointer border border-dashed border-white/10 hover:border-white/30 transition-all hover:bg-white/5"
                >
                  <Plus className="text-gray-500" />
                  <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
                </motion.label>
              )}
            </div>
          )}
        </AnimatePresence>
      </div>

      {images.length >= 2 && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full flex gap-4"
        >
          <ActionButton 
            variant="secondary" 
            onClick={() => onPreview(images)}
            className="flex-1"
          >
            Preview
          </ActionButton>
          <ActionButton 
            variant="primary" 
            onClick={() => onDownload(images)}
            className="flex-[2]"
          >
            Download Grid
          </ActionButton>
        </motion.div>
      )}
    </div>
  );
};
