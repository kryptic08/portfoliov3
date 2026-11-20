"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Home } from "lucide-react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useTheme } from "@/context/ThemeProvider";
import { EraNavbar } from "@/components/home/EraNavbar";
import { SkyPageBackdrop } from "@/components/ui/SkyPageBackdrop";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

const DotLottieReact = dynamic(
  () =>
    import("@lottiefiles/dotlottie-react").then((mod) => ({
      default: mod.DotLottieReact,
    })),
  {
    ssr: false,
    loading: () => <Skeleton className="h-full w-full rounded-lg" />,
  },
);

export default function NotFound() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [isClient, setIsClient] = useState(false);
  const [contentVisible, setContentVisible] = useState(false);

  useEffect(() => {
    setIsClient(true);
    document.title = "404 - Page Not Found";
    setContentVisible(true);
  }, []);

  const shakeAnimation = {
    initial: { rotate: 0 },
    animate: {
      rotate: [0, -4, 4, -4, 4, -3, 0],
      transition: {
        duration: 0.5,
        repeat: Infinity,
        repeatDelay: 1.8,
      },
    },
  };

  return (
    <>
      <EraNavbar />
      <main className="font-instrument-sans relative min-h-screen w-full bg-background text-foreground transition-colors duration-300 flex items-center justify-center px-4 sm:px-6 pt-28 pb-16">
        <SkyPageBackdrop />

        <div
          className={`relative z-10 w-full max-w-4xl transition-opacity duration-500 ${
            contentVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <Card className="overflow-hidden border-border bg-card shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Column: Clean shadcn Copy & Action */}
              <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-6 order-2 lg:order-1">
                <div className="flex items-center justify-between gap-4">
                  <div className="font-semibold text-6xl sm:text-7xl lg:text-8xl leading-none tracking-tighter text-foreground">
                    404
                  </div>

                  <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0">
                    <div
                      className={`w-full h-full ${
                        !isDark ? "invert" : ""
                      } transition-all duration-300`}
                    >
                      {isClient ? (
                        <DotLottieReact
                          src="https://lottie.host/198fc033-63f2-4c3b-809d-1e757c0e28e1/pbtSsgwAAG.lottie"
                          loop
                          autoplay
                          speed={1.95}
                          style={{ width: "100%", height: "100%" }}
                        />
                      ) : (
                        <Skeleton className="h-full w-full rounded-lg" />
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2.5">
                  <h1 className="text-sm sm:text-base font-medium text-muted-foreground">
                    Bruh who are you?{" "}
                    <span>
                      Exposing your ip address:{" "}
                      <span className="font-mono font-semibold text-foreground">
                        102.213.432{" "}
                      </span>
                      <span className="text-[11px] font-normal">
                        Just Kidding
                      </span>
                    </span>
                  </h1>

                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                    Oops! What are you doing here?!
                  </h2>

                  <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md">
                    The page you are looking for is not here, stop being nosy
                    hmmmph!
                  </p>
                </div>

                <div className="pt-1">
                  <Button size="lg" asChild>
                    <Link href="/">
                      <Home className="h-4 w-4" />
                      <span>Go Home!</span>
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Right Column: Clean Framed Image Panel */}
              <div className="lg:col-span-5 bg-muted/40 border-b lg:border-b-0 lg:border-l border-border p-8 flex items-center justify-center order-1 lg:order-2 select-none pointer-events-none">
                <motion.div
                  variants={shakeAnimation}
                  initial="initial"
                  animate="animate"
                  className="w-48 h-48 sm:w-60 sm:h-60 lg:w-64 lg:h-64 rounded-xl overflow-hidden border border-border bg-card p-2 shadow-sm"
                >
                  <Image
                    src="/angrycat.webp"
                    alt="Angry Cat"
                    width={384}
                    height={384}
                    className="w-full h-full object-cover rounded-lg"
                    priority
                  />
                </motion.div>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
