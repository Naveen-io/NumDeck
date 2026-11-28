"use client";
import { motion, useReducedMotion } from "motion/react";

/**
 * Aceternity UI LoaderOne (original source from ui.aceternity.com/registry/loader.json)
 * Adapted with reduced-motion fallback and clean light/dark visibility.
 */
export const LoaderOne = ({ className = "" }: { className?: string }) => {
  const reduce = useReducedMotion();
  const transition = (x: number) => ({
    duration: 1,
    repeat: Infinity,
    repeatType: "loop" as const,
    delay: x * 0.2,
    ease: "easeInOut" as const,
  });

  return (
    <div className={`flex items-center gap-2 ${className}`} role="status" aria-label="Loading">
      {[0, 1, 2].map((idx) => (
        <motion.div
          key={idx}
          initial={{ y: 0 }}
          animate={reduce ? { opacity: [0.45, 1, 0.45] } : { y: [0, 10, 0] }}
          transition={transition(idx)}
          className="h-3.5 w-3.5 rounded-full border border-[#397BFF]/50 bg-gradient-to-b from-[#60A5FA] to-[#2563EB] dark:border-neutral-300 dark:from-neutral-400 dark:to-neutral-300"
        />
      ))}
    </div>
  );
};
