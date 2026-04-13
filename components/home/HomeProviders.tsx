"use client";

import type { ReactNode } from "react";
import PerformanceOptimizer from "@/components/PerformanceOptimizer";
import { ChatProvider } from "@/context/ChatProvider";
import { LottieProvider } from "@/context/LottieProvider";

export default function HomeProviders({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <LottieProvider>
      <ChatProvider>
        <PerformanceOptimizer />
        {children}
      </ChatProvider>
    </LottieProvider>
  );
}
