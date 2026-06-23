"use client";
import { motion } from "framer-motion";

export const Header = ({ dailyUsage, isPro }) => (
  <header className="w-full max-w-4xl flex flex-col items-center mb-12">
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center"
    >
      <h1 className="text-6xl md:text-7xl font-black tracking-tighter bg-gradient-to-b from-white to-gray-500 bg-clip-text text-transparent mb-2">
        DUMPGRID
      </h1>
      <p className="text-gray-400 text-xs md:text-sm font-bold tracking-[0.4em] uppercase opacity-60">
        Aesthetic Photo Engine / Dump
      </p>
      
      <motion.div 
        whileHover={{ scale: 1.05 }}
        className="mt-6 px-4 py-1.5 rounded-full glass text-[10px] uppercase tracking-widest font-black border border-white/5 flex items-center gap-2"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
        Daily Usage: <span className={dailyUsage >= 4 && !isPro ? "text-red-500" : "text-blue-400"}>{dailyUsage}/4</span> {isPro && "• PRO UNLIMITED"}
      </motion.div>
    </motion.div>
  </header>
);

export const Footer = ({ onProToggle }) => (
  <footer className="mt-24 pb-12 text-center opacity-90 transition-opacity">
    <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.4em] mb-4">
      Built for the Aesthetic Era • No Cloud Storage
    </p>
    <div className="flex gap-6 justify-center items-center">
       <button onClick={onProToggle} className="text-[9px] font-black text-blue-500/60 hover:text-blue-400 uppercase tracking-widest transition-colors cursor-pointer">Upgrade to Pro</button>
       <a href="https://github.com/ChidiebereMichael18" target="_blank" rel="noopener noreferrer" className="text-[10px] font-black text-white hover:text-blue-400 uppercase tracking-widest border border-white/10 hover:border-blue-500/30 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 shadow-md transition-all duration-300">Developer</a>
    </div>
  </footer>
);
