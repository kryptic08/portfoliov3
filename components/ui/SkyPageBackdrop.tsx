"use client";

import React from "react";
import { LnTopographyPattern } from "@/components/home/LnBrandPrimitives";

/**
 * Crisp site-matched backdrop (Light: #F4F7FA, Dark: #001427) layered with
 * clean vector topographic contour lines for subtle glass refraction without blurry gradients.
 */
export function SkyPageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--md-sys-color-surface)] transition-colors duration-300"
    >
      <LnTopographyPattern
        stroke="#0B4B84"
        className="h-full w-full opacity-[0.06] dark:hidden"
      />
      <LnTopographyPattern
        stroke="#A3C9FF"
        className="hidden h-full w-full opacity-[0.08] dark:block"
      />
    </div>
  );
}

export default SkyPageBackdrop;
