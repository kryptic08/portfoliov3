"use client";

import React, { useEffect, useRef } from "react";

// ==============================
// Types
// ==============================
type Sender = "user" | "received";

interface Message {
  id: number;
  text: string;
  sender: Sender;
}

// ==============================
// Chat Data
// ==============================
const CHAT_MESSAGES: Message[] = [
  { id: 1, text: "Hey! Do you still wanna do CS?", sender: "received" },
  { id: 2, text: "AI is smarter than you know, you know?", sender: "received" },
  { id: 3, text: "I know right 💀", sender: "user" },
  {
    id: 4,
    text: "But can it design and animate like my portfolio though 😏",
    sender: "user",
  },
  { id: 5, text: "I mean...", sender: "received" },
  { id: 6, text: "Yeah.", sender: "received" },
  { id: 7, text: "Just wait more years 💀", sender: "received" },
  { id: 8, text: "💀", sender: "user" },
];

// ==============================
// SVG Tails
// ==============================
const ReceivedTail = () => (
  <svg
    viewBox="0 0 8 13"
    width="8"
    height="13"
    className="absolute bottom-0 -left-[7px] text-gray-200 fill-current"
  >
    <path d="M8 0C8 0 5.066 1.838 2.837 4.292C0.609 6.745 0 13 0 13L8 13L8 0Z" />
  </svg>
);

const UserTail = () => (
  <svg
    viewBox="0 0 8 13"
    width="8"
    height="13"
    className="absolute bottom-0 -right-[7px] text-blue-500 fill-current"
  >
    <path d="M0 0C0 0 2.934 1.838 5.163 4.292C7.391 6.745 8 13 8 13L0 13L0 0Z" />
  </svg>
);

// ==============================
// Component
// ==============================
export default function ChatHeads() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isLightweightModeRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const compactQuery = window.matchMedia(
      "(max-width: 1023px), (pointer: coarse), (prefers-reduced-motion: reduce)",
    );
    const sync = () => {
      isLightweightModeRef.current = compactQuery.matches;
    };

    sync();
    compactQuery.addEventListener("change", sync);

    return () => compactQuery.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let cleanupContext: { revert: () => void } | undefined;

    const init = async () => {
      if (typeof window === "undefined") return;

      const { gsap } = await import("gsap");
      const { ScrollTrigger } = await import("gsap/ScrollTrigger");

      if (cancelled) return;

      // Register plugin INSIDE effect (safe for Next.js)
      gsap.registerPlugin(ScrollTrigger);

      cleanupContext = gsap.context(() => {
        const bubbles = gsap.utils.toArray<HTMLElement>(".chat-bubble");

        if (isLightweightModeRef.current) {
          gsap.fromTo(
            bubbles,
            {
              opacity: 0,
              y: 28,
            },
            {
              opacity: 1,
              y: 0,
              duration: 0.4,
              ease: "power2.out",
              stagger: 0.08,
              scrollTrigger: {
                trigger: containerRef.current,
                start: "top 90%",
                once: true,
              },
            },
          );

          return;
        }

        // Animate ALL bubbles with stagger (cleaner + smoother)
        gsap.fromTo(
          bubbles,
          {
            opacity: 0,
            y: 90,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.12,
            scrollTrigger: {
              trigger: containerRef.current,
              start: "top 80%",
            },
          },
        );

        // Add left/right slide effect per bubble
        bubbles.forEach((bubble) => {
          const isUser = bubble.dataset.sender === "user";

          gsap.fromTo(
            bubble,
            { x: isUser ? 50 : -50 },
            {
              x: 0,
              duration: 0.6,
              ease: "power3.out",
              scrollTrigger: {
                trigger: bubble,
                start: "top 85%",
                toggleActions: "play none none reverse",
              },
            },
          );
        });
      }, containerRef);
    };

    void init();

    return () => {
      cancelled = true;
      cleanupContext?.revert();
    };
  }, []);

  return (
    <div className="relative font-sans z-30">
      <div
        ref={containerRef}
        className="max-w-md mx-auto p-4 flex flex-col gap-4 lg:gap-6 pb-8 lg:pb-64"
      >
        {CHAT_MESSAGES.map((msg) => {
          const isUser = msg.sender === "user";

          return (
            <div
              key={msg.id}
              data-sender={msg.sender}
              className={`chat-bubble relative max-w-[80%] px-4 py-2.5 text-[15px] shadow-sm ${
                isUser
                  ? "self-end bg-blue-500 text-white rounded-2xl rounded-br-sm"
                  : "self-start bg-gray-200 text-gray-800 rounded-2xl rounded-bl-sm"
              }`}
            >
              {msg.text}

              {isUser ? <UserTail /> : <ReceivedTail />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
