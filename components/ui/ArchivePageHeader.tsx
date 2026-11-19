"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const EDITORIAL_EASE: [number, number, number, number] = [0.2, 0, 0, 1];

interface ArchivePageHeaderProps {
  title: string;
  description: string;
  className?: string;
}

/**
 * Clean editorial Material 3 header pairing an Instrument Serif display title
 * with Inter Tight body copy and grounded entrance motion.
 */
export function ArchivePageHeader({
  title,
  description,
  className,
}: ArchivePageHeaderProps) {
  return (
    <header className={cn("pt-28 sm:pt-32 pb-6 sm:pb-8", className)}>
      <div className="max-w-2xl space-y-3">
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EDITORIAL_EASE }}
          className="font-instrument-serif text-5xl sm:text-6xl lg:text-[68px] font-normal tracking-[-0.015em] leading-[1.02] text-[var(--md-sys-color-on-surface)]"
        >
          {title}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.06, ease: EDITORIAL_EASE }}
          className="font-inter-tight text-base sm:text-[17px] leading-relaxed text-[var(--md-sys-color-on-surface-variant)]"
        >
          {description}
        </motion.p>
      </div>
    </header>
  );
}

export default ArchivePageHeader;
