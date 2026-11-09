import {
  HTMLMotionProps,
  motion,
  MotionValue,
  SpringOptions,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";
import React from "react";

interface WavyTextsConfig {
  baseOffsetFactor: number;
  baseExtra: number;
  baseAmplitude: number;
  lengthEffect: number;
  frequency: number;
  progressScale: number;
  phaseShiftDeg: number;
  spring: SpringOptions;
}
interface WavyBlockItemProps extends HTMLMotionProps<"div"> {
  index: number;
  config?: WavyTextsConfig;
}
interface WavyBlockContextValue {
  scrollYProgress: MotionValue<number>;
  maxLen: number;
}

const WavyBlockContext = React.createContext<WavyBlockContextValue | undefined>(
  undefined,
);

function useWavyBlockContext() {
  const context = React.useContext(WavyBlockContext);
  if (context === undefined) {
    throw new Error("useWavyBlockContext must be used within a WavyBlock");
  }
  return context;
}
const toRadian = (deg: number) => (deg * Math.PI) / 180;

export function WavyBlockItem({
  index,
  config = {
    baseOffsetFactor: 0.1,
    baseExtra: 0,
    baseAmplitude: 160,
    lengthEffect: 0.6,
    frequency: 35,
    progressScale: 6,
    phaseShiftDeg: -180,
    spring: { damping: 22, stiffness: 300 },
  },
  style,
  initial,
  whileInView,
  viewport,
  transition,
  ...props
}: WavyBlockItemProps) {
  const { scrollYProgress, maxLen } = useWavyBlockContext();
  const reducedMotion = useReducedMotion();
  const [isDesktopMotion, setIsDesktopMotion] = React.useState(false);
  const lengthFactor = Math.min(1, Math.max(0, maxLen / (maxLen || 1)));

  const [isMounted, setIsMounted] = React.useState<boolean>(false);

  const calculateX = React.useCallback(
    (p: number, windowWidth?: number) => {
      const phase = config.progressScale * p;

      const width =
        windowWidth ??
        (typeof window !== "undefined" ? window.innerWidth : 1200);
      const baseOffset = config.baseOffsetFactor * width + config.baseExtra;

      const amplitudeScale = 1 - config.lengthEffect * lengthFactor;
      const amplitude = config.baseAmplitude * amplitudeScale;

      const angle =
        toRadian(config.frequency * index) +
        phase +
        toRadian(config.phaseShiftDeg);

      return baseOffset + amplitude * Math.cos(angle);
    },
    [config, lengthFactor, index],
  );

  const initialX = calculateX(0, 1200);
  const rawX = useMotionValue(initialX);
  const springX = useSpring(rawX, config.spring);
  const shouldAnimateWave = !reducedMotion && isDesktopMotion;
  const shouldUseLightweightReveal = !reducedMotion && !isDesktopMotion;
  const x = shouldAnimateWave ? springX : 0;

  React.useLayoutEffect(() => {
    setIsMounted(true);
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const desktopMotionQuery = window.matchMedia(
      "(min-width: 1024px) and (pointer: fine)",
    );

    const sync = () => {
      setIsDesktopMotion(desktopMotionQuery.matches);
    };

    sync();
    desktopMotionQuery.addEventListener("change", sync);

    return () => desktopMotionQuery.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    if (!scrollYProgress || !isMounted || !shouldAnimateWave) {
      rawX.set(0);
      return;
    }

    const unsub = scrollYProgress.onChange((p) => {
      const windowWidth =
        typeof window !== "undefined" ? window.innerWidth : 1200;
      const newX = calculateX(p, windowWidth);
      rawX.set(newX);
    });

    return () => {
      if (unsub) unsub();
    };
  }, [scrollYProgress, rawX, calculateX, isMounted, shouldAnimateWave]);

  const lightweightInitial = initial ?? { opacity: 0, y: 28 };
  const lightweightWhileInView = whileInView ?? { opacity: 1, y: 0 };
  const lightweightViewport = viewport ?? { once: true, amount: 0.8 };
  const lightweightTransition = transition ?? {
    duration: 0.4,
    delay: index * 0.08,
    ease: "easeOut",
  };

  return (
    <motion.div
      style={{ x, ...style }}
      suppressHydrationWarning
      initial={
        shouldUseLightweightReveal
          ? lightweightInitial
          : (initial ?? { opacity: 1, y: 0 })
      }
      animate={isDesktopMotion ? { opacity: 1, y: 0 } : undefined}
      whileInView={
        shouldUseLightweightReveal ? lightweightWhileInView : whileInView
      }
      viewport={shouldUseLightweightReveal ? lightweightViewport : viewport}
      transition={
        shouldUseLightweightReveal ? lightweightTransition : transition
      }
      {...props}
    />
  );
}

export function WavyBlock({
  offset = ["start end", "end start"],
  ...props
}: React.ComponentPropsWithRef<"div"> & {
  offset?: [string, string] | string[];
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const { current } = containerRef;

  const maxLen = React.useMemo(() => {
    if (!current?.children || current.children.length === 0) return 1;
    const childrenArray = Array.from(current.children);
    return Math.max(
      ...childrenArray.map((child) => (child ? String(child).length : 0)),
    );
  }, [current?.children]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: offset,
  });
  return (
    <WavyBlockContext.Provider value={{ scrollYProgress, maxLen }}>
      <div ref={containerRef} {...props} />
    </WavyBlockContext.Provider>
  );
}
