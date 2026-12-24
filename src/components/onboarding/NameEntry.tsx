"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { titleCase } from "@/lib/utils";

interface NameEntryProps {
  onComplete: (name: string) => void;
}

export default function NameEntry({ onComplete }: NameEntryProps) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length > 0) onComplete(trimmed);
  };

  return (
    <motion.div
      className="fixed inset-0 flex flex-col items-center justify-center-safe overflow-y-auto px-6 py-6 bg-base"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, x: -40 }}
      transition={{ duration: 0.4 }}
    >
      {/* Step indicator */}
      <motion.p
        className="text-xs tracking-[0.3em] uppercase mb-12 text-white/30 font-cb"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        01 / 02 · The Byline
      </motion.p>

      <motion.h2
        className="text-5xl md:text-7xl font-bold text-white text-center mb-4 leading-tight font-kind"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        Sign your{' '}
        <em className="not-italic font-script text-[#E30118]">name</em>
      </motion.h2>

      {/* Name preview */}
      {name && (
        <motion.div
          className="mb-6 w-full max-w-md text-center [overflow-wrap:anywhere]"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <span className="text-4xl md:text-5xl font-script text-[#E30118]">
            {titleCase(name)}&apos;s
          </span>
          <span className="text-4xl md:text-5xl ml-3 font-kind text-white">
            Pit Wall.
          </span>
        </motion.div>
      )}

      <motion.form
        onSubmit={handleSubmit}
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <div className="relative">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            aria-label="Your name"
            maxLength={24}
            autoFocus
            className="w-full px-6 py-4 text-xl text-white outline-none rounded-lg bg-white/[0.06] border border-white/[0.12] font-cb caret-[#E30118] transition-colors focus:border-[#E30118]/50"
          />
        </div>

        <button
          type="submit"
          disabled={!name.trim()}
          className={`mt-4 w-full flex items-center justify-center gap-3 py-4 rounded-lg text-sm font-medium tracking-widest uppercase transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed text-white font-cb ${
            name.trim() ? "bg-[#E30118]" : "bg-white/[0.06]"
          }`}
        >
          Continue <ArrowRight size={16} />
        </button>
      </motion.form>
    </motion.div>
  );
}
