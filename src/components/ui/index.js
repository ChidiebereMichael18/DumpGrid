"use client";
import { motion } from "framer-motion";

export const GlassCard = ({ children, className = "", ...props }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`glass-card rounded-[32px] p-6 ${className}`}
    {...props}
  >
    {children}
  </motion.div>
);

export const IconButton = ({ children, onClick, className = "" }) => (
  <motion.button
    whileHover={{ scale: 1.1 }}
    whileTap={{ scale: 0.9 }}
    onClick={onClick}
    className={`w-10 h-10 rounded-full flex items-center justify-center glass hover:bg-white/10 transition-colors ${className}`}
  >
    {children}
  </motion.button>
);

export const ActionButton = ({ children, onClick, variant = "primary", className = "" }) => {
  const variants = {
    primary: "bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.2)]",
    secondary: "glass text-white",
    accent: "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_0_30px_rgba(59,130,246,0.4)]",
  };
  
  return (
    <motion.button
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all ${variants[variant]} ${className}`}
    >
      {children}
    </motion.button>
  );
};
