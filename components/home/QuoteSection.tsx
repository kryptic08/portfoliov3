"use client";

import Image from "next/image";
import TextScroll from "@/components/TextScroll";
import TurbulentImage from "@/components/TurbulentImage";

export default function QuoteSection() {
  return (
    <section className="relative z-30">
      <div className="mx-auto max-w-7xl px-5 py-6 sm:px-8 md:py-10 lg:px-10">
        <TextScroll
          enableBlur={true}
          baseOpacity={0.15}
          baseRotation={-3}
          textClassName="text-center text-[clamp(2.5rem,10vw,8.75rem)] text-red-900 dark:text-red-900"
        >
          "AI will replace you"
        </TextScroll>
        <TextScroll
          enableBlur={true}
          baseOpacity={0.15}
          baseRotation={2}
          blurStrength={30}
          textClassName="text-center text-[clamp(2.5rem,10vw,8.75rem)] text-gray-900 dark:text-white"
        >
          Why fall against your will,
        </TextScroll>
        <TextScroll
          enableBlur={true}
          baseOpacity={0.15}
          baseRotation={2}
          blurStrength={30}
          textClassName="text-center text-[clamp(2.5rem,10vw,8.75rem)] text-[#22C55E]"
        >
          when you can rise above it?
        </TextScroll>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-[-10vh] z-10 h-[34vh] select-none md:h-[42vh]">
        <TurbulentImage
          className="relative h-full w-full scale-125"
          baseFrequency={0.02}
          numOctaves={5}
          scale={10}
          animationSpeed={0.25}
        >
          <Image
            className="object-cover"
            src="/Sky/Transi.webp"
            alt="transition cloud"
            fill
            loading="lazy"
            sizes="100vw"
          />
        </TurbulentImage>
      </div>
    </section>
  );
}
