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
  const lengthFactor = Math.min(1, Math.max(0, maxLen / (maxLen || 1)));

  const [isMounted, setIsMounted] = React.useState<boolean>(false);

  const calculateX = React.useCallback(
    (p: number, windowWidth?: number) => {
      const phase = config.progressScale * p;

      const width =
        windowWidth ??
        (typeof window !== "undefined" ? window.innerWidth : 1200);
      // Blend smoothly from centered mobile column (<680px -> 0 offset) to desktop left-offset rhythm (>=820px)
      const offsetBlend = Math.max(0, Math.min(1, (width - 680) / 140));
      const baseOffset =
        (config.baseOffsetFactor * width + config.baseExtra) * offsetBlend;

      const amplitudeScale = 1 - config.lengthEffect * lengthFactor;
      const viewportAmplitudeFactor = Math.max(0.38, Math.min(1, width / 960));
      const amplitude =
        config.baseAmplitude * amplitudeScale * viewportAmplitudeFactor;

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
  const shouldAnimateWave = !reducedMotion;
  const x = shouldAnimateWave ? springX : 0;

  React.useLayoutEffect(() => {
    setIsMounted(true);
  }, []);

  React.useEffect(() => {
    if (!scrollYProgress || !isMounted || !shouldAnimateWave) {
      rawX.set(0);
      return;
    }

    let cachedWidth =
      typeof window !== "undefined" ? window.innerWidth : 1200;

    const syncFromScroll = (p: number) => {
      const newX = calculateX(p, cachedWidth);
      rawX.set(newX);
    };

    syncFromScroll(scrollYProgress.get());
    const unsub = scrollYProgress.on("change", syncFromScroll);
    const onResize = () => {
      const nextWidth = window.innerWidth;
      if (Math.abs(nextWidth - cachedWidth) <= 2) return;
      cachedWidth = nextWidth;
      syncFromScroll(scrollYProgress.get());
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      unsub?.();
      window.removeEventListener("resize", onResize);
    };
  }, [scrollYProgress, rawX, calculateX, isMounted, shouldAnimateWave]);

  return (
    <motion.div
      style={{ x, ...style }}
      suppressHydrationWarning
      initial={initial ?? { opacity: 1, y: 0 }}
      animate={{ opacity: 1, y: 0 }}
      whileInView={whileInView}
      viewport={viewport}
      transition={transition}
      {...props}
    />
  );
}

export function WavyBlock({
  offset = ["start end", "end start"],
  ...props
}: React.ComponentPropsWithRef<"div"> & {
  offset?: NonNullable<Parameters<typeof useScroll>[0]>["offset"];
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
