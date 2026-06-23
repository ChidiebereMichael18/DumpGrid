"use client";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

export const Modal = ({ isOpen, onClose, children, title }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-2xl p-4 md:p-8"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-4xl flex flex-col items-center"
        >
          {/* Header */}
          <div className="absolute -top-16 left-0 right-0 flex justify-between items-center px-2">
            <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">{title || "Preview"}</span>
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full glass flex items-center justify-center text-white/50 hover:text-white transition-all"
            >
              <X size={20} />
            </button>
          </div>

          <div className="w-full h-full max-h-[80vh] overflow-hidden rounded-[40px] shadow-2xl border border-white/5 bg-[#0a0a0a]">
            {children}
          </div>
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);
