'use client';

import { useRef, useState, useCallback, useEffect, CSSProperties } from 'react';

type Falloff = 'linear' | 'smooth' | 'sharp';

export interface LineSidebarProps {
  items?: string[];
  accentColor?: string;
  textColor?: string;
  markerColor?: string;
  showIndex?: boolean;
  showMarker?: boolean;
  showScrollProgress?: boolean;
  proximityRadius?: number;
  maxShift?: number;
  falloff?: Falloff;
  markerLength?: number;
  markerGap?: number;
  tickScale?: number;
  scaleTick?: boolean;
  itemGap?: number;
  fontSize?: number;
  smoothing?: number;
  defaultActive?: number | null;
  onItemClick?: (index: number, label: string) => void;
  className?: string;
}

const FALLOFF_CURVES: Record<Falloff, (p: number) => number> = {
  linear: p => p,
  smooth: p => p * p * (3 - 2 * p),
  sharp: p => p * p * p
};

const DEFAULT_ITEMS = [
  'Overview',
  'Components',
  'Animations',
  'Backgrounds',
  'Showcase',
  'Playground',
  'Templates',
  'Changelog',
  'Community',
  'Resources',
  'Documentation',
  'Support'
];

export const LineSidebar = ({
  items = DEFAULT_ITEMS,
  accentColor = '#f6f6ef',
  textColor = 'rgba(246,246,239,0.58)',
  markerColor = 'rgba(246,246,239,0.42)',
  showIndex = true,
  showMarker = true,
  showScrollProgress = true,
  proximityRadius = 100,
  maxShift = 30,
  falloff = 'smooth',
  markerLength = 42,
  markerGap = 8,
  tickScale = 0.5,
  scaleTick = true,
  itemGap = 18,
  fontSize = 0.9,
  smoothing = 100,
  defaultActive = null,
  onItemClick,
  className = ''
}: LineSidebarProps) => {
  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const targetsRef = useRef<number[]>([]);
  const currentRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef(0);
  const activeRef = useRef<number | null>(defaultActive);
  const smoothingRef = useRef(smoothing);
  const [activeIndex, setActiveIndex] = useState<number | null>(defaultActive);
  const [scrollPct, setScrollPct] = useState(0);

  activeRef.current = activeIndex;
  smoothingRef.current = smoothing;

  useEffect(() => {
    setActiveIndex(defaultActive);
  }, [defaultActive]);

  // Live 00..100 scroll progress percentage (Era Residence `[data-s-bar]` rail)
  useEffect(() => {
    if (!showScrollProgress || typeof window === 'undefined') return;
    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (window.scrollY / maxScroll) * 100));
      setScrollPct(Math.round(pct));
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [showScrollProgress]);

  const runFrame = useCallback((now: number) => {
    const dt = Math.min((now - lastRef.current) / 1000, 0.05);
    lastRef.current = now;
    const tau = Math.max(smoothingRef.current, 1) / 1000;
    const k = 1 - Math.exp(-dt / tau);

    let moving = false;
    const itemsList = itemRefs.current;
    for (let i = 0; i < itemsList.length; i++) {
      const el = itemsList[i];
      if (!el) continue;
      const target = Math.max(targetsRef.current[i] || 0, activeRef.current === i ? 1 : 0);
      const cur = currentRef.current[i] || 0;
      const next = cur + (target - cur) * k;
      const settled = Math.abs(target - next) < 0.0015;
      const value = settled ? target : next;
      currentRef.current[i] = value;
      el.style.setProperty('--effect', value.toFixed(4));
      if (!settled) moving = true;
    }

    rafRef.current = moving ? requestAnimationFrame(runFrame) : null;
  }, []);

  const startLoop = useCallback(() => {
    if (rafRef.current != null) return;
    lastRef.current = performance.now();
    rafRef.current = requestAnimationFrame(runFrame);
  }, [runFrame]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLUListElement>) => {
      const list = listRef.current;
      if (!list) return;
      const rect = list.getBoundingClientRect();
      const pointerY = e.clientY - rect.top;
      const ease = FALLOFF_CURVES[falloff] ?? FALLOFF_CURVES.linear;
      const itemsList = itemRefs.current;
      for (let i = 0; i < itemsList.length; i++) {
        const el = itemsList[i];
        if (!el) continue;
        const center = el.offsetTop + el.offsetHeight / 2;
        const distance = Math.abs(pointerY - center);
        targetsRef.current[i] = ease(Math.max(0, 1 - distance / proximityRadius));
      }
      startLoop();
    },
    [falloff, proximityRadius, startLoop]
  );

  const handlePointerLeave = useCallback(() => {
    targetsRef.current = targetsRef.current.map(() => 0);
    startLoop();
  }, [startLoop]);

  const handleClick = useCallback(
    (index: number, label: string) => {
      setActiveIndex(index);
      onItemClick?.(index, label);
    },
    [onItemClick]
  );

  useEffect(() => {
    startLoop();
  }, [activeIndex, startLoop]);

  useEffect(
    () => () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    },
    []
  );

  const tickClass = showMarker
    ? `after:absolute after:left-[calc(-1*var(--marker-length)-var(--marker-gap))] after:top-[calc(100%+var(--item-gap)/2)] after:h-px after:opacity-35 after:content-[''] last:after:content-none after:[background-color:var(--marker-color)] after:[width:calc(var(--marker-length)*var(--tick-scale))] ${
        scaleTick
          ? "after:origin-left after:[transform:translateY(-50%)_scaleX(calc(0.65+var(--effect,0)*0.65))]"
          : 'after:-translate-y-1/2'
      }`
    : '';

  const formattedPct = String(scrollPct).padStart(2, '0');
  const isNearBottom = scrollPct >= 92;

  return (
    <nav
      aria-label="Section navigation and scroll progress"
      className={`relative flex flex-col items-start select-none${className ? ` ${className}` : ''}`}
      style={
        {
          '--accent-color': accentColor,
          '--text-color': textColor,
          '--marker-color': markerColor,
          '--marker-length': `${markerLength}px`,
          '--marker-gap': `${markerGap}px`,
          '--tick-scale': tickScale,
          '--max-shift': `${maxShift}px`,
          '--item-gap': `${itemGap}px`,
          '--font-size': `${fontSize}rem`,
          '--smoothing': `${smoothing}ms`
        } as CSSProperties
      }
    >
      {/* Era Residence-inspired Live Scroll Counter + Dual-Split Hairline Progress */}
      {showScrollProgress && (
        <div className="mb-4 flex items-center gap-3">
          <div className="relative h-14 w-px overflow-hidden bg-current/20">
            <div
              className="absolute inset-x-0 top-0 bg-current transition-[height] duration-150 ease-out"
              style={{ height: `${scrollPct}%` }}
            />
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-[11px] font-semibold tracking-[0.2em] tabular-nums">
              {formattedPct}
            </span>
            <button
              type="button"
              aria-label={isNearBottom ? 'Back to top' : 'Scroll down'}
              onClick={() =>
                window.scrollTo({
                  top: isNearBottom ? 0 : window.innerHeight * 0.92,
                  behavior: 'smooth',
                })
              }
              className="mt-1 inline-flex h-4 w-4 items-center justify-center opacity-70 hover:opacity-100 transition-transform duration-300 hover:translate-y-0.5 cursor-pointer"
            >
              <span aria-hidden="true" className="font-mono text-[10px] leading-none">
                {isNearBottom ? '↑' : '↓'}
              </span>
            </button>
          </div>
        </div>
      )}

      <div className={showMarker ? '[padding-left:calc(var(--marker-length)+var(--marker-gap))]' : ''}>
        <ul
          ref={listRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="m-0 flex list-none flex-col py-2 [gap:var(--item-gap)]"
        >
          {items.map((label, index) => (
            <li
              key={`${label}-${index}`}
              ref={el => {
                itemRefs.current[index] = el;
              }}
              aria-current={activeIndex === index ? 'true' : undefined}
              onClick={() => handleClick(index, label)}
              className={`relative cursor-pointer before:absolute before:-inset-x-10 before:-inset-y-[6px] before:content-[''] ${tickClass}`}
            >
              {showMarker && (
                <span
                  aria-hidden="true"
                  className="absolute left-[calc(-1*var(--marker-length)-var(--marker-gap))] top-1/2 h-px w-[var(--marker-length)] origin-left [background-color:color-mix(in_srgb,var(--accent-color)_calc(var(--effect,0)*100%),var(--marker-color))] [transform:translateY(-50%)_scaleX(calc(0.55+var(--effect,0)*0.65))]"
                />
              )}
              <span className="relative inline-flex items-baseline leading-[1.1] tracking-[0.12em] uppercase [color:color-mix(in_srgb,var(--accent-color)_calc(var(--effect,0)*100%),var(--text-color))] [font-size:var(--font-size)] [transform:translateX(calc(var(--effect,0)*var(--max-shift)))]">
                {showIndex && (
                  <span className="mr-[0.55rem] font-mono text-[0.78em] [opacity:calc(0.55+var(--effect,0)*0.45)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                )}
                <span className="font-mono text-[0.76em]">{label}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};

export default LineSidebar;
