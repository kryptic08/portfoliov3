"use client";

import React from "react";
import { motion, MotionValue } from "framer-motion";

export interface BusStickerSlot {
  id: string;
  src: string;
  alt: string;
  className: string;
}

/**
 * Die-cut RGBA PNG sticker slots applied to the solid theme-colored exterior hull.
 * Replace files in `public/stickers/` (`*.png` with RGBA alpha channel) to customize the look.
 */
export const BUS_EXTERIOR_STICKERS: BusStickerSlot[] = [
  {
    id: "ai-drive-slap",
    src: "/stickers/bus-sticker-1.png",
    alt: "Can AI Drive? Yeah Unforch street sticker",
    className:
      "left-[8%] sm:left-[11.5%] bottom-[11.5%] sm:bottom-[10.5%] w-[36%] sm:w-[31%] max-w-[500px] -rotate-[1.8deg]",
  },
  {
    id: "hows-my-coding",
    src: "/stickers/bus-sticker-2.png",
    alt: "How's My Coding? Let's Work! Call Me decal",
    className:
      "left-[54%] sm:left-[52%] bottom-[9.5%] sm:bottom-[8.5%] w-[28%] sm:w-[23.5%] max-w-[375px] rotate-[2.2deg]",
  },
  {
    id: "albay-bicol-sign",
    src: "/stickers/bus-sticker-3.png",
    alt: "Albay Bicol Philippines route sticker",
    className:
      "left-[33%] sm:left-[38%] top-[41%] sm:top-[45.5%] w-[33%] sm:w-[26.5%] max-w-[450px] -rotate-[2deg]",
  },
];

interface BusExteriorOverlayProps {
  isDark: boolean;
  isMobile?: boolean;
  opacity: MotionValue<number>;
  zoomScale: MotionValue<number>;
  zoomX: MotionValue<number> | MotionValue<string>;
  zoomY: MotionValue<number> | MotionValue<string>;
}

const LUGGAGE_BAYS = [
  { id: "BAY 01", x: 160, w: 385 },
  { id: "BAY 02", x: 565, w: 400 },
  { id: "BAY 03", x: 985, w: 440 },
];

const ROOF_MARKERS = [240, 620, 1000, 1380, 1740];
const ROCKER_MARKERS = [210, 640, 1070, 1500];
const STAR_STUDS = [215, 305, 395, 485, 615, 705, 795, 885];
const VALANCE_LEFT = Array.from({ length: 22 }, (_, i) => 228 + i * 36);
const VALANCE_RIGHT = Array.from({ length: 19 }, (_, i) => 1103 + i * 36);
const CORRUGATED_RIBS = [718, 748, 778, 808, 838];

/**
 * Option 1: Full-Bleed Solid-Body Rectangular Exterior (`#030712` dark / `#f3f4f6` light, zero gradients,
 * zero wheels) using the native panoramic window cutouts (`32.55% 34.72%`) so the zoom-out transition
 * from `buss.png` is 100% seamless without clipping, sculpted with realistic 3D `<feDropShadow>` panels
 * and Philippine Jeepney details (stepped diagonal speed stripes, window valance scallops, star studs,
 * corrugated rear ribs, and 3 die-cut stickers).
 */
export default function BusExteriorOverlay({
  isDark,
  isMobile,
  opacity,
  zoomScale,
  zoomX,
  zoomY,
}: BusExteriorOverlayProps) {
  const solidHullColor = isDark ? "#001427" : "#F4F7FA";
  const seamGapColor = isDark ? "#000A14" : "#CBD6E2";
  const panelStroke = isDark ? "rgba(245,247,250,0.16)" : "rgba(0,20,39,0.15)";
  const topHighlight = isDark ? "rgba(255,255,255,0.14)" : "rgba(255,255,255,0.92)";
  const subtleStroke = isDark ? "rgba(245,247,250,0.10)" : "rgba(0,20,39,0.08)";
  const surroundGlass = isDark ? "#000A14" : "#001427";

  const shadowColorStrong = isDark ? "rgba(0,0,0,0.92)" : "rgba(15,23,42,0.22)";
  const shadowColorSoft = isDark ? "rgba(0,0,0,0.75)" : "rgba(15,23,42,0.14)";

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[38] overflow-hidden will-change-transform"
      style={{ opacity }}
    >
      <motion.div
        className="relative h-full w-full will-change-transform"
        style={{
          transformOrigin: isMobile ? "32.55% 34.72%" : "32.55% 34.72%",
          scale: zoomScale,
          x: zoomX,
          y: zoomY,
        }}
      >
        <svg
          viewBox="0 0 1920 1080"
          preserveAspectRatio="none"
          className="block h-full w-full"
        >
          <defs>
            <mask id="coachSolidRectMask">
              <rect x="0" y="0" width="1920" height="1080" fill="#ffffff" />
              {/* Forward panoramic rectangular window cutout */}
              <rect x="220" y="135" width="810" height="480" rx="6" fill="#000000" />
              {/* Rear panoramic rectangular window cutout framing Kirby */}
              <rect x="1095" y="135" width="695" height="480" rx="6" fill="#000000" />
            </mask>

            {/* 3D raised panel drop shadow for body-colored luggage bays & Jeepney panels */}
            <filter id="coachPanelShadow" x="-8%" y="-8%" width="116%" height="124%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor={shadowColorStrong} />
              <feDropShadow dx="0" dy="12" stdDeviation="11" floodColor={shadowColorSoft} />
            </filter>

            {/* Deep extruded molding drop shadow for beltline rub-rails & window frames */}
            <filter id="coachMoldingShadow" x="-5%" y="-20%" width="110%" height="160%">
              <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor={shadowColorStrong} />
              <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor={shadowColorSoft} />
            </filter>

            {/* Recessed handle pocket, rib & window depth shadow */}
            <filter id="coachRecessShadow" x="-12%" y="-12%" width="124%" height="130%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor={shadowColorStrong} />
            </filter>
          </defs>

          {/* 100% solid site-body coach shell */}
          <rect
            x="0"
            y="0"
            width="1920"
            height="1080"
            fill={solidHullColor}
            mask="url(#coachSolidRectMask)"
          />

          <g mask="url(#coachSolidRectMask)">
            {/* Upper cant-rail body panel lip casting downward shadow onto window header */}
            <rect
              x="64"
              y="72"
              width="1792"
              height="30"
              rx="3"
              fill={solidHullColor}
              stroke={panelStroke}
              strokeWidth="1.2"
              filter="url(#coachMoldingShadow)"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="66"
              y1="73.5"
              x2="1854"
              y2="73.5"
              stroke={topHighlight}
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            {ROOF_MARKERS.map((mx) => (
              <g key={mx} filter="url(#coachRecessShadow)">
                <rect
                  x={mx - 3}
                  y="80"
                  width="32"
                  height="11"
                  rx="2"
                  fill={solidHullColor}
                  stroke={panelStroke}
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                <rect x={mx} y="83" width="26" height="5" rx="1" fill="#FFFFFF" opacity="0.85" />
              </g>
            ))}

            {/* Left A-Pillar 3D body-colored aerodynamic vent slats with drop shadows */}
            <rect
              x="76"
              y="135"
              width="116"
              height="480"
              rx="4"
              fill={solidHullColor}
              stroke={panelStroke}
              strokeWidth="1.4"
              filter="url(#coachPanelShadow)"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="78"
              y1="136.5"
              x2="190"
              y2="136.5"
              stroke={topHighlight}
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            {[168, 194, 220, 246, 272].map((vy) => (
              <rect
                key={vy}
                x="96"
                y={vy}
                width="76"
                height="12"
                rx="2"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1"
                filter="url(#coachRecessShadow)"
                vectorEffect="non-scaling-stroke"
              />
            ))}

            {/* Center B-Pillar 3D molded body-colored structural post between windows */}
            <rect
              x="1040"
              y="131"
              width="45"
              height="488"
              rx="4"
              fill={solidHullColor}
              stroke={panelStroke}
              strokeWidth="1.5"
              filter="url(#coachPanelShadow)"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="1042"
              y1="132.5"
              x2="1083"
              y2="132.5"
              stroke={topHighlight}
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x="1051"
              y="160"
              width="23"
              height="36"
              rx="2"
              fill={solidHullColor}
              stroke={panelStroke}
              strokeWidth="1"
              filter="url(#coachRecessShadow)"
              vectorEffect="non-scaling-stroke"
            />
            <rect x="1055" y="166" width="15" height="6" fill="#C1121F" />
            <rect x="1055" y="176" width="15" height="6" fill="#FFFFFF" opacity="0.85" />

            {/* 3D Extruded Body-Color Beltline / Waist Rub-Rail Molding (y = 634..670) */}
            <rect
              x="64"
              y="634"
              width="1820"
              height="36"
              rx="4"
              fill={solidHullColor}
              stroke={panelStroke}
              strokeWidth="1.6"
              filter="url(#coachMoldingShadow)"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="68"
              y1="635.5"
              x2="1880"
              y2="635.5"
              stroke={topHighlight}
              strokeWidth="1.8"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="68"
              y1="652"
              x2="1880"
              y2="652"
              stroke={subtleStroke}
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />

            {/* 3D Sculpted Body-Color Underfloor Bay Doors (BAY 01..03) with Drop Shadows */}
            {LUGGAGE_BAYS.map((bay) => (
              <g key={bay.id}>
                <rect
                  x={bay.x - 2}
                  y="692"
                  width={bay.w + 4}
                  height="276"
                  rx="6"
                  fill={seamGapColor}
                />
                <rect
                  x={bay.x}
                  y="694"
                  width={bay.w}
                  height="272"
                  rx="5"
                  fill={solidHullColor}
                  stroke={panelStroke}
                  strokeWidth="1.6"
                  filter="url(#coachPanelShadow)"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1={bay.x + 5}
                  y1="695.5"
                  x2={bay.x + bay.w - 5}
                  y2="695.5"
                  stroke={topHighlight}
                  strokeWidth="1.6"
                  vectorEffect="non-scaling-stroke"
                />
                <rect
                  x={bay.x + 14}
                  y="710"
                  width={bay.w - 28}
                  height="200"
                  rx="3"
                  fill={solidHullColor}
                  stroke={subtleStroke}
                  strokeWidth="1.2"
                  filter="url(#coachRecessShadow)"
                  vectorEffect="non-scaling-stroke"
                />
                <rect
                  x={bay.x + 36}
                  y="689"
                  width="32"
                  height="11"
                  rx="2"
                  fill={solidHullColor}
                  stroke={panelStroke}
                  strokeWidth="1.2"
                  filter="url(#coachRecessShadow)"
                  vectorEffect="non-scaling-stroke"
                />
                <rect
                  x={bay.x + bay.w - 68}
                  y="689"
                  width="32"
                  height="11"
                  rx="2"
                  fill={solidHullColor}
                  stroke={panelStroke}
                  strokeWidth="1.2"
                  filter="url(#coachRecessShadow)"
                  vectorEffect="non-scaling-stroke"
                />
                {/* Recessed pneumatic latch pocket + body-color flush pull handle */}
                <rect
                  x={bay.x + bay.w / 2 - 42}
                  y="920"
                  width="84"
                  height="30"
                  rx="4"
                  fill={seamGapColor}
                  stroke={panelStroke}
                  strokeWidth="1.2"
                  vectorEffect="non-scaling-stroke"
                />
                <rect
                  x={bay.x + bay.w / 2 - 36}
                  y="924"
                  width="72"
                  height="22"
                  rx="3"
                  fill={solidHullColor}
                  stroke={panelStroke}
                  strokeWidth="1.2"
                  filter="url(#coachRecessShadow)"
                  vectorEffect="non-scaling-stroke"
                />
                <rect
                  x={bay.x + bay.w / 2 - 18}
                  y="931"
                  width="36"
                  height="8"
                  rx="2"
                  fill={solidHullColor}
                  stroke={topHighlight}
                  strokeWidth="1"
                  filter="url(#coachRecessShadow)"
                  vectorEffect="non-scaling-stroke"
                />
                <rect
                  x={bay.x + bay.w / 2 + 24}
                  y="932"
                  width="5"
                  height="6"
                  rx="1"
                  fill="#C1121F"
                />
              </g>
            ))}

            {/* Stepped Diagonal Jeepney Speed Stripes harmonized with #C1121F, #001427 & White */}
            <g filter="url(#coachRecessShadow)">
              <path
                d="M 690,966 L 950,636 L 1765,636 L 1825,546 L 1852,546 L 1782,652 L 966,652 L 718,966 Z"
                fill="#C1121F"
                opacity="0.94"
              />
              <path
                d="M 722,966 L 970,654 L 1785,654 L 1854,548 L 1874,556 L 1800,668 L 986,668 L 750,966 Z"
                fill="#FFFFFF"
                opacity="0.90"
              />
              <path
                d="M 754,966 L 990,670 L 1804,670 L 1876,560 L 1886,572 L 1816,682 L 1004,682 L 778,966 Z"
                fill={isDark ? "#4D79A8" : "#001427"}
                opacity="0.88"
              />
            </g>

            {/* 4-Point Jeepney Diamond Star Studs along lower bay panel */}
            {STAR_STUDS.map((sx) => (
              <g key={sx} transform={`translate(${sx}, 952)`} filter="url(#coachRecessShadow)">
                <polygon
                  points="0,-7 2.8,-2 10,0 2.8,2 0,7 -2.8,2 -10,0 -2.8,-2"
                  fill={isDark ? "#E8EFF7" : "#001427"}
                  opacity="0.85"
                />
                <circle cx="0" cy="0" r="1.5" fill="#ffffff" />
              </g>
            ))}

            {/* Rear Jeepney Corrugated Side Panel + Lower Intercooler Access Door (Solid Body Color + Drop Shadow) */}
            <g>
              <rect
                x="1446"
                y="692"
                width="346"
                height="168"
                rx="6"
                fill={seamGapColor}
              />
              <rect
                x="1448"
                y="694"
                width="342"
                height="164"
                rx="5"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1.6"
                filter="url(#coachPanelShadow)"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="1453"
                y1="695.5"
                x2="1785"
                y2="695.5"
                stroke={topHighlight}
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
              {/* 3D Stamped Body-Color Horizontal Corrugated Jeepney Ribs */}
              {CORRUGATED_RIBS.map((ry) => (
                <rect
                  key={ry}
                  x="1468"
                  y={ry}
                  width="302"
                  height="12"
                  rx="3"
                  fill={solidHullColor}
                  stroke={panelStroke}
                  strokeWidth="1.1"
                  filter="url(#coachRecessShadow)"
                  vectorEffect="non-scaling-stroke"
                />
              ))}

              {/* Lower rear service door in solid body color with drop shadow */}
              <rect
                x="1446"
                y="870"
                width="346"
                height="98"
                rx="6"
                fill={seamGapColor}
              />
              <rect
                x="1448"
                y="872"
                width="342"
                height="94"
                rx="5"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1.6"
                filter="url(#coachPanelShadow)"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="1453"
                y1="873.5"
                x2="1785"
                y2="873.5"
                stroke={topHighlight}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
              <rect
                x="1474"
                y="908"
                width="42"
                height="16"
                rx="2"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1.2"
                filter="url(#coachRecessShadow)"
                vectorEffect="non-scaling-stroke"
              />
              <rect
                x="1660"
                y="906"
                width="104"
                height="18"
                rx="3"
                fill="#FFFFFF"
                stroke={panelStroke}
                strokeWidth="1"
                filter="url(#coachRecessShadow)"
                vectorEffect="non-scaling-stroke"
              />
            </g>

            {/* 3D Recessed Multi-Chamber Vertical Rear Tail & Marker Lamp Housing */}
            <g filter="url(#coachPanelShadow)">
              <rect
                x="1832"
                y="694"
                width="54"
                height="198"
                rx="5"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
              <rect
                x="1839"
                y="701"
                width="40"
                height="184"
                rx="3"
                fill={seamGapColor}
              />
              <rect x="1842" y="704" width="34" height="50" rx="2" fill="#C1121F" filter="url(#coachRecessShadow)" />
              <rect x="1842" y="760" width="34" height="36" rx="2" fill="#FFFFFF" filter="url(#coachRecessShadow)" />
              <rect x="1842" y="802" width="34" height="48" rx="2" fill="#C1121F" filter="url(#coachRecessShadow)" />
              <rect x="1842" y="856" width="34" height="24" rx="2" fill="#F4F7FA" filter="url(#coachRecessShadow)" />
            </g>

            {/* Front side clearance reflectors in 3D body-colored bezel */}
            <g filter="url(#coachRecessShadow)">
              <rect
                x="60"
                y="878"
                width="82"
                height="24"
                rx="3"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              <rect x="66" y="883" width="44" height="14" rx="2" fill="#FFFFFF" />
              <rect x="116" y="886" width="18" height="8" rx="1" fill="#C1121F" />
            </g>

            {/* 3D Molded Body-Color Lower Skirt / Rocker Rail (y = 974..998) */}
            <rect
              x="64"
              y="974"
              width="1820"
              height="24"
              rx="3"
              fill={solidHullColor}
              stroke={panelStroke}
              strokeWidth="1.5"
              filter="url(#coachMoldingShadow)"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="68"
              y1="975.5"
              x2="1880"
              y2="975.5"
              stroke={topHighlight}
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
            {ROCKER_MARKERS.map((rx) => (
              <g key={rx} filter="url(#coachRecessShadow)">
                <rect
                  x={rx - 3}
                  y="979"
                  width="48"
                  height="14"
                  rx="2"
                  fill={solidHullColor}
                  stroke={panelStroke}
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                <rect x={rx} y="982" width="42" height="8" rx="1" fill="#FFFFFF" opacity="0.85" />
              </g>
            ))}
          </g>

          {/* Deep 3D Molded Window Frames + Jeepney Upper Window Valance Scallops */}
          {[
            { x: 220, w: 810, scallops: VALANCE_LEFT },
            { x: 1095, w: 695, scallops: VALANCE_RIGHT },
          ].map((win) => (
            <g key={win.x}>
              {/* Outer body-colored window frame molding casting realistic drop shadow */}
              <rect
                x={win.x - 8}
                y="127"
                width={win.w + 16}
                height="496"
                rx="8"
                fill="none"
                stroke={solidHullColor}
                strokeWidth="12"
                filter="url(#coachMoldingShadow)"
                vectorEffect="non-scaling-stroke"
              />
              {/* Inner recessed rubber window gasket casting shadow onto glass */}
              <rect
                x={win.x}
                y="135"
                width={win.w}
                height="480"
                rx="6"
                fill="none"
                stroke={surroundGlass}
                strokeWidth="11"
                filter="url(#coachRecessShadow)"
                vectorEffect="non-scaling-stroke"
              />
              {/* Crisp outer architectural bezel trim + top catch-light */}
              <rect
                x={win.x - 5}
                y="130"
                width={win.w + 10}
                height="490"
                rx="7"
                fill="none"
                stroke={panelStroke}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={win.x - 2}
                y1="130.5"
                x2={win.x + win.w + 2}
                y2="130.5"
                stroke={topHighlight}
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
              {/* Classic Philippine Jeepney window valance scallops along upper transom */}
              {win.scallops.map((sx) => (
                <path
                  key={sx}
                  d={`M ${sx},139 Q ${sx + 15},154 ${sx + 30},139 Z`}
                  fill="#FFFFFF"
                  opacity="0.82"
                />
              ))}
              {/* Upper hopper transom bar with realistic drop shadow */}
              <line
                x1={win.x + 4}
                y1="206"
                x2={win.x + win.w - 4}
                y2="206"
                stroke={surroundGlass}
                strokeWidth="5"
                filter="url(#coachRecessShadow)"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={win.x + 4}
                y1="210"
                x2={win.x + win.w - 4}
                y2="210"
                stroke={panelStroke}
                strokeWidth="1.2"
                vectorEffect="non-scaling-stroke"
              />
              {/* Center vertical transom mullion + 3D sliding latches */}
              <line
                x1={win.x + win.w / 2}
                y1="138"
                x2={win.x + win.w / 2}
                y2="206"
                stroke={surroundGlass}
                strokeWidth="4"
                vectorEffect="non-scaling-stroke"
              />
              <rect
                x={win.x + win.w / 2 - 28}
                y="163"
                width="16"
                height="8"
                rx="1.5"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1"
                filter="url(#coachRecessShadow)"
                vectorEffect="non-scaling-stroke"
              />
              <rect
                x={win.x + win.w / 2 + 12}
                y="163"
                width="16"
                height="8"
                rx="1.5"
                fill={solidHullColor}
                stroke={panelStroke}
                strokeWidth="1"
                filter="url(#coachRecessShadow)"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          ))}
        </svg>

        {/* Die-cut RGBA PNG Stickers with multi-layered physical contact + ambient drop shadows */}
        {BUS_EXTERIOR_STICKERS.map((sticker) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={sticker.id}
            src={sticker.src}
            alt={sticker.alt}
            draggable={false}
            style={{
              filter: isDark
                ? "drop-shadow(0 3px 4px rgba(0,0,0,0.92)) drop-shadow(0 12px 20px rgba(0,0,0,0.78)) drop-shadow(0 24px 38px rgba(0,0,0,0.55))"
                : "drop-shadow(0 3px 4px rgba(15,23,42,0.34)) drop-shadow(0 12px 20px rgba(15,23,42,0.24)) drop-shadow(0 22px 32px rgba(15,23,42,0.16))",
            }}
            className={`pointer-events-none absolute h-auto select-none object-contain ${sticker.className}`}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}
