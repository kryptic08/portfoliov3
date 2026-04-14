import { useTheme } from "@/context/ThemeProvider";
import { SendHorizontal, X, MessageCircleMore } from "lucide-react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { useEffect, useState } from "react";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import { ThemeToggle } from "../ui/theme-toggle";
import { cn } from "@/lib/utils";

// Reusable industrial Phillips head screw
const Screw = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "absolute w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-gradient-to-br from-zinc-400 to-zinc-600 shadow-[inset_0_1px_2px_rgba(255,255,255,0.6),0_1px_2px_rgba(0,0,0,0.5)] border border-zinc-700 flex items-center justify-center pointer-events-none z-10",
      className,
    )}
  >
    <div className="w-2 h-[1px] sm:h-[1.5px] bg-zinc-800 rotate-45 shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
    <div className="w-2 h-[1px] sm:h-[1.5px] bg-zinc-800 -rotate-45 absolute shadow-[inset_0_1px_0_rgba(0,0,0,0.8)]" />
  </div>
);

interface ChatBotUIProps {
  messages: Array<{
    role: "user" | "assistant";
    content: string;
    isResearching?: boolean; // Keep this for backwards compatibility
  }>;
  inputMessage: string;
  isLoading: boolean;
  isResearching?: boolean; // Keep this for backwards compatibility
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onSendMessage: () => void;
  onClose: () => void;
  inputRef: React.RefObject<HTMLInputElement>;
  messagesEndRef: React.RefObject<HTMLDivElement>;
  currentTheme?: string; // Add explicit theme prop
  position?: "left" | "right"; // Add position prop to control chat position
}

export function ChatBotUI({
  messages,
  inputMessage,
  isLoading,
  isResearching,
  onInputChange,
  onKeyDown,
  onSendMessage,
  onClose,
  inputRef,
  messagesEndRef,
  currentTheme, // Accept current theme
  position = "right", // Default to right if not specified
}: ChatBotUIProps) {
  const { theme } = useTheme();

  // Use passed theme if available, otherwise use context theme
  const activeTheme = currentTheme || theme;

  // Add state to track if keyboard is visible (for mobile)
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  // Add viewport height state for mobile adjustments
  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== "undefined" ? window.innerHeight : 0,
  );

  // Add a state to track if we need to add sticky disclaimer
  const [hasScrolled, setHasScrolled] = useState(false);

  // Enhanced keyboard detection for mobile
  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleResize = () => {
        // Update viewport height
        setViewportHeight(window.innerHeight);

        // More reliable keyboard detection
        const isMobile = window.innerWidth < 768;
        if (isMobile) {
          // Detect keyboard by comparing current height to initial height
          const initialHeight = window.outerHeight;
          const isKeyboard = window.innerHeight < initialHeight * 0.75;
          setIsKeyboardVisible(isKeyboard);

          // When keyboard appears, trigger a scroll to latest message
          if (isKeyboard && messagesEndRef.current) {
            setTimeout(
              () =>
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }),
              100,
            );
          }
        } else {
          setIsKeyboardVisible(false);
        }
      };

      // Set initial viewport height
      setViewportHeight(window.innerHeight);

      // Handle orientation changes specifically
      const handleOrientationChange = () => {
        setTimeout(handleResize, 100);
      };

      window.addEventListener("resize", handleResize);
      window.addEventListener("orientationchange", handleOrientationChange);
      return () => {
        window.removeEventListener("resize", handleResize);
        window.removeEventListener(
          "orientationchange",
          handleOrientationChange,
        );
      };
    }
  }, [messagesEndRef]);

  // Add event listener for scroll to enhance glass effect
  useEffect(() => {
    const messagesContainer = document.querySelector(
      ".chat-messages-container",
    );
    if (messagesContainer) {
      const handleScroll = () => {
        if (messagesContainer.scrollTop > 10) {
          setHasScrolled(true);
        } else {
          setHasScrolled(false);
        }
      };

      messagesContainer.addEventListener("scroll", handleScroll);
      return () =>
        messagesContainer.removeEventListener("scroll", handleScroll);
    }
  }, [messages]); // Re-attach when messages change

  // Simplified Batman detection - much more lenient to catch any Batman response
  const isBatmanResponse = (content: string): boolean => {
    // Log all assistant messages in light mode for debugging
    if (activeTheme === "light" && content.includes("identity")) {
      console.log("Checking for Batman in:", content.substring(0, 50) + "...");
    }

    // Much more permissive detection - any mention of Batman in light mode
    return (
      activeTheme === "light" &&
      (content.includes("I AM BATMAN") ||
        content.toLowerCase().includes("batman"))
    );
  };

  // Batman easter egg in light mode - simplified to ensure it works
  const highlightIdentityMessage = (content: string, isAssistant: boolean) => {
    // Only apply special styling in light mode for assistant messages containing the Batman response
    if (activeTheme === "light" && isAssistant && isBatmanResponse(content)) {
      console.log("Batman detected! Applying special styling");

      return (
        <div className="identity-reveal">
          <div className="font-bold text-lg mb-1 text-left text-white">
            {content.includes("I AM BATMAN")
              ? content.substring(
                  0,
                  content.indexOf("I AM BATMAN") + "I AM BATMAN".length,
                )
              : "I AM BATMAN"}
          </div>
          <div className="text-white">
            {content.includes("I AM BATMAN")
              ? content.substring(
                  content.indexOf("I AM BATMAN") + "I AM BATMAN".length,
                )
              : content}
          </div>
        </div>
      );
    }

    return formatMessageContent(content);
  };

  useEffect(() => {
    const focusInput = () => {
      if (!isLoading && inputRef.current) {
        inputRef.current.focus();
      }
    };
    focusInput();
    const timeoutId = setTimeout(focusInput, 100);
    return () => clearTimeout(timeoutId);
  }, [inputRef, isLoading, messages]);

  const formatMessageContent = (content: string) => {
    // Convert plain URLs to markdown links for better display
    const processedContent = content.replace(
      /(?<![\[\(])(https?:\/\/[^\s\]\)]+)/g,
      (url) => `[${url}](${url})`,
    );

    return (
      <ReactMarkdown
        className="prose-sm dark:prose-invert max-w-none break-words"
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        components={{
          code({ node, inline, className, children, ...props }) {
            return inline ? (
              <code
                className="px-1 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-[11px]"
                {...props}
              >
                {children}
              </code>
            ) : (
              <div className="bg-gray-100 dark:bg-gray-700 rounded-md p-1 my-2 overflow-x-auto">
                <code className="text-[11px] block" {...props}>
                  {children}
                </code>
              </div>
            );
          },
          a({ node, className, children, href, ...props }) {
            let linkHref = href?.toString() || "#";
            if (linkHref !== "#" && !linkHref.startsWith("http")) {
              if (!linkHref.startsWith("/") && !linkHref.startsWith("#")) {
                linkHref = `https://${linkHref}`;
              } else if (linkHref.startsWith("/")) {
                const baseUrl =
                  process.env.NEXT_PUBLIC_SITE_URL ||
                  (typeof window !== "undefined" ? window.location.origin : "");
                linkHref = `${baseUrl}${linkHref}`;
              }
            }
            return (
              <a
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium inline-block"
                href={linkHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  textDecoration: "underline",
                  wordBreak: "break-word",
                  cursor: "pointer",
                  color: activeTheme === "light" ? "#2563eb" : "#60a5fa",
                }}
                onClick={(e) => {
                  if (!linkHref || linkHref === "#") {
                    e.preventDefault();
                    return;
                  }
                  e.stopPropagation();
                  if (linkHref.startsWith("http")) {
                    e.preventDefault();
                    window.open(linkHref, "_blank", "noopener,noreferrer");
                  }
                }}
                {...props}
              >
                {children}
              </a>
            );
          },
          p({ node, children, ...props }) {
            return (
              <p className="mb-2 last:mb-0 break-words" {...props}>
                {children}
              </p>
            );
          },
          ul({ node, children, ...props }) {
            return (
              <ul className="pl-4 mb-2 list-disc" {...props}>
                {children}
              </ul>
            );
          },
          ol({ node, children, ...props }) {
            return (
              <ol className="pl-4 mb-2 list-decimal" {...props}>
                {children}
              </ol>
            );
          },
          li({ node, children, ...props }) {
            return (
              <li className="mb-1" {...props}>
                {children}
              </li>
            );
          },
          h1({ node, children, ...props }) {
            return (
              <h1 className="text-base font-bold my-2" {...props}>
                {children}
              </h1>
            );
          },
          h2({ node, children, ...props }) {
            return (
              <h2 className="text-sm font-bold my-2" {...props}>
                {children}
              </h2>
            );
          },
          h3({ node, children, ...props }) {
            return (
              <h3 className="text-xs font-bold my-1" {...props}>
                {children}
              </h3>
            );
          },
        }}
      >
        {processedContent}
      </ReactMarkdown>
    );
  };

  const handleSendClick = () => {
    if (inputMessage?.trim()) {
      onSendMessage();
      // Ensure scrolling to bottom after sending a message
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
        inputRef.current?.focus();
      }, 100);
    }
  };

  // Enhanced scroll effect to ensure visibility of messages
  useEffect(() => {
    // More robust function to scroll to bottom of messages
    const scrollToBottom = () => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "auto" });
      }
    };

    // Immediate scroll
    scrollToBottom();

    // Multiple timed scrolls to ensure it happens after all rendering and after any keyboard appears
    const timeoutIds = [
      setTimeout(scrollToBottom, 100),
      setTimeout(scrollToBottom, 300),
      setTimeout(scrollToBottom, 500),
      // Additional delayed scrolls for mobile keyboard adjustments
      setTimeout(() => {
        if (typeof window !== "undefined" && window.innerWidth < 768) {
          scrollToBottom();
        }
      }, 800),
    ];

    return () => timeoutIds.forEach((id) => clearTimeout(id));
  }, [messages, isLoading]); // Add isLoading to dependency array to scroll when typing indicator appears/disappears

  // Additional effect to scroll when keyboard visibility changes
  useEffect(() => {
    if (isKeyboardVisible && messagesEndRef.current) {
      setTimeout(
        () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }),
        300,
      );
    }
  }, [isKeyboardVisible]);

  return (
    <div
      className={cn(
        "rounded-[24px] mb-2 flex flex-col overflow-hidden transition-all duration-300 border-2",
        activeTheme === "light"
          ? "bg-[#EAEAE8] border-white shadow-[0_20px_50px_rgba(0,0,0,0.2),inset_0_-4px_8px_rgba(0,0,0,0.05),inset_0_2px_4px_rgba(255,255,255,0.8)]"
          : "bg-[#1C1C1C] border-[#333] shadow-[0_20px_50px_rgba(0,0,0,0.8),inset_0_-4px_8px_rgba(0,0,0,0.4),inset_0_2px_4px_rgba(255,255,255,0.05)]",
      )}
      style={{
        // Mobile styles - improved keyboard handling
        ...(typeof window !== "undefined" && window.innerWidth < 768
          ? {
              position: "fixed",
              width: "100%", // Take full width on mobile
              maxWidth: "100%", // Allow full width
              minWidth: "280px", // Minimum width to prevent extreme shrinking
              height: isKeyboardVisible
                ? `${viewportHeight * 0.8}px` // More dynamic height based on viewport when keyboard is visible
                : "calc(100% - 80px)", // Subtract bottom spacing when keyboard is hidden
              minHeight: isKeyboardVisible ? "300px" : "400px", // Adjusted min height for keyboard state
              maxHeight: isKeyboardVisible
                ? `${viewportHeight * 0.8}px`
                : "85vh", // Dynamic max height
              bottom: 0,
              left: 0,
              right: 0,
              margin: "0 auto", // Center horizontally
              transform: "none", // Remove transform to prevent scaling issues
              zIndex: 999999, // Ensure it stays on top
              boxShadow: "none", // Remove shadow on mobile
              borderTopLeftRadius: "1rem",
              borderTopRightRadius: "1rem",
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
              // Add viewport meta fixes for mobile browsers
              WebkitOverflowScrolling: "touch",
              overscrollBehavior: "contain",
            }
          : // Desktop styles - position based on prop
            {
              position: "fixed",
              width: "380px", // Standard width for desktop
              height: "75vh",
              maxHeight: "600px",
              bottom: "20px", // Position at bottom
              [position]: "20px", // Use the position prop to determine left or right
              boxShadow:
                activeTheme === "light"
                  ? "0 4px 12px rgba(0,0,0,0.1)"
                  : "0 4px 12px rgba(0,0,0,0.3)",
              zIndex: 50,
            }),
      }}
    >
      {/* New structure - chat container is the base with fixed header and disclaimer overlays */}
      <div className="relative flex flex-col h-full overflow-hidden rounded-[20px] m-1.5 border border-black/5 dark:border-white/5">
        {/* Messages container first in DOM for proper scrolling */}
        <div
          className="chat-messages-container flex-1 overflow-y-auto px-4 pt-28 pb-4 space-y-3 auto-scroll" // Increased top padding
          style={{
            background: activeTheme === "light" ? "#EAEAE8" : "#1C1C1E",
            overscrollBehavior: "contain",
            position: "relative", // Ensure proper stacking context
            scrollBehavior: "smooth",
            backgroundImage:
              activeTheme === "light"
                ? "radial-gradient(#C4C4C0 1.5px, transparent 1.5px)"
                : "radial-gradient(#000000 1.5px, transparent 1.5px)",
            backgroundSize: "16px 16px",
            backgroundPosition: "0 0",
          }}
          onScroll={(e) => {
            setHasScrolled(e.currentTarget.scrollTop > 10);
          }}
        >
          {/* Add a spacer div at the top to push content down */}
          <div style={{ height: "10px" }} aria-hidden="true"></div>

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex items-end gap-2 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "assistant" && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden shadow-sm">
                  <div className="relative w-full h-full bg-white dark:bg-gray-800">
                    <Image
                      src={
                        isBatmanResponse(message.content)
                          ? "/we.png"
                          : "/profile.jpg"
                      }
                      alt={
                        isBatmanResponse(message.content)
                          ? "Batman"
                          : "Kirby Cope"
                      }
                      width={32}
                      height={32}
                      className="object-cover pointer-events-none"
                      priority
                    />
                  </div>
                </div>
              )}
              <div
                className={cn(
                  "max-w-[75%] px-3 py-2 text-[11px] font-mono overflow-hidden border",
                  message.role === "user"
                    ? activeTheme === "light"
                      ? "bg-[#D4D4D0] border-[#F0F0EE] text-black rounded-[8px] rounded-br-[2px] shadow-[inset_0_2px_4px_rgba(255,255,255,0.8),0_2px_4px_rgba(0,0,0,0.1)]"
                      : "bg-[#2A2A2C] border-[#333] text-white rounded-[8px] rounded-br-[2px] shadow-[inset_0_2px_4px_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.5)]"
                    : activeTheme === "light"
                      ? isBatmanResponse(message.content)
                        ? "bg-black text-white rounded-[8px] rounded-bl-[2px] shadow-md border-black"
                        : "bg-[#F9F9F8] border-[#D4D4D0] text-gray-800 rounded-[8px] rounded-bl-[2px] shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_2px_4px_rgba(0,0,0,0.05)]"
                      : "bg-[#111] border-[#2A2A2C] text-gray-200 rounded-[8px] rounded-bl-[2px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.3)]",
                )}
                style={{
                  wordWrap: "break-word",
                  overflowWrap: "break-word",
                }}
              >
                {/https?:\/\/[^\s]+/.test(message.content) &&
                  message.role === "assistant" && (
                    <div className="text-[8px] opacity-50 mb-1">Link Sent</div>
                  )}
                {/* Use the special handling for identity messages */}
                {highlightIdentityMessage(
                  message.content,
                  message.role === "assistant",
                )}
                <div className="mt-1 text-[9px] opacity-60">
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-end gap-2 justify-start">
              <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden shadow-sm">
                <div className="relative w-full h-full bg-white dark:bg-gray-800">
                  <Image
                    src={
                      messages.length > 0 &&
                      messages[messages.length - 1].role === "user" &&
                      activeTheme === "light" &&
                      messages[messages.length - 1].content
                        .toLowerCase()
                        .includes("secret identity")
                        ? "/we.png"
                        : "/profile.jpg"
                    }
                    alt="Kirby Cope"
                    width={32}
                    height={32}
                    className="object-cover pointer-events-none"
                    priority
                  />
                </div>
              </div>
              <div
                className={`rounded-lg px-3 py-2 ${
                  activeTheme === "light"
                    ? "bg-gray-200 text-gray-800"
                    : "bg-gray-800 text-white"
                }`}
                style={{
                  boxShadow:
                    activeTheme === "light"
                      ? "0 1px 3px rgba(0,0,0,0.1)"
                      : "0 1px 3px rgba(0,0,0,0.3)",
                }}
              >
                <div className="flex space-x-1 items-center h-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce" />
                  <div
                    className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce"
                    style={{ animationDelay: "200ms" }}
                  />
                  <div
                    className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce"
                    style={{ animationDelay: "400ms" }}
                  />
                </div>
              </div>
            </div>
          )}
          {/* Improved message end reference with more height */}
          <div
            ref={messagesEndRef}
            style={{ height: "20px", margin: "10px 0", opacity: 0 }}
            aria-hidden="true"
          />
        </div>

        {/* Fixed header overlay with high z-index */}
        <div
          className="absolute top-0 left-0 right-0 z-40 border-b-2"
          style={{
            borderColor:
              activeTheme === "light"
                ? "rgba(0,0,0,0.1)"
                : "rgba(255,255,255,0.05)",
          }}
        >
          <div
            className={cn(
              "py-3 px-4 transition-all duration-300",
              activeTheme === "light"
                ? "bg-[#D4D4D0]/90 text-gray-900 shadow-[inset_0_2px_4px_rgba(255,255,255,0.8),0_4px_20px_rgba(0,0,0,0.1)]"
                : "bg-[#111]/90 text-white shadow-[0_4px_20px_rgba(0,0,0,0.5),inset_0_2px_4px_rgba(255,255,255,0.05)]",
            )}
            style={{
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            }}
          >
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center space-x-3">
                <div className="relative h-10 w-10">
                  <div
                    className={cn(
                      "h-full w-full rounded-full overflow-hidden border-[1.5px] border-white/20 shadow-inner",
                      activeTheme === "light" ? "bg-white" : "bg-black",
                    )}
                  >
                    <div className="relative w-full h-full">
                      <Image
                        src="/profile.jpg"
                        alt="Kirby Cope Avatar"
                        fill
                        sizes="40px"
                        className="object-cover pointer-events-none mix-blend-luminosity opacity-90"
                        priority
                      />
                    </div>
                  </div>
                  <div
                    className={cn(
                      "absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border",
                      activeTheme === "light"
                        ? "bg-[#00FF66] border-[#00CC52] shadow-[0_0_10px_#00FF66,inset_0_1px_1px_rgba(255,255,255,0.8)]"
                        : "bg-[#00FF66] border-[#00CC52] shadow-[0_0_10px_#00FF66,inset_0_1px_1px_rgba(255,255,255,0.8)]",
                    )}
                  >
                    <div className="absolute inset-0 rounded-full bg-[#00FF66] animate-pulse opacity-60"></div>
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="font-mono font-bold tracking-widest uppercase text-[11px]">
                    System.AI
                  </span>
                  <div className="flex items-center">
                    <span
                      className={cn(
                        "text-[9px] flex items-center font-mono uppercase tracking-widest",
                        activeTheme === "light"
                          ? "text-gray-500"
                          : "text-gray-400",
                      )}
                    >
                      <span className="animate-pulse">Online & Ready</span>
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-2 items-center">
                <ThemeToggle />
                <button
                  onClick={onClose}
                  className={cn(
                    "p-1.5 rounded-[6px] border transition-colors",
                    activeTheme === "light"
                      ? "bg-[#EAEAE8] border-white shadow-[0_2px_4px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(0,0,0,0.05)] text-neutral-800 hover:bg-white"
                      : "bg-[#1C1C1E] border-[#333] shadow-[0_2px_4px_rgba(0,0,0,0.4),inset_0_1px_2px_rgba(0,0,0,0.8)] text-neutral-300 hover:text-white",
                  )}
                  aria-label="Close chat"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <Screw className="top-2 right-2 w-2 h-2 sm:w-2 sm:h-2" />
            <Screw className="top-2 left-2 w-2 h-2 sm:w-2 sm:h-2" />
          </div>
          {/* Fixed disclaimer overlay positioned right below the header */}
          <div
            className={cn(
              "absolute left-0 right-0 top-[60px] z-40 px-1 py-1 border-b-2 shadow-md",
              activeTheme === "light"
                ? "bg-[#FF5E00] border-[#CC4B00] text-black"
                : "bg-[#FF5E00] border-[#CC4B00] text-black",
            )}
          >
            <div className="text-[9px] font-mono tracking-widest uppercase text-center font-extrabold pb-0.5">
              Warning: Simulated Intelligence
            </div>
          </div>
        </div>

        {/* Input area fixed at bottom */}
        <div
          className={cn(
            "p-3 mt-auto border-t-2 relative z-40 transition-colors",
            activeTheme === "light"
              ? "bg-[#D4D4D0] border-[#F0F0EE] shadow-[0_-4px_20px_rgba(0,0,0,0.1),inset_0_2px_4px_rgba(255,255,255,0.8)]"
              : "bg-[#2A2A2C] border-[#333] shadow-[0_-4px_20px_rgba(0,0,0,0.5),inset_0_2px_4px_rgba(255,255,255,0.05)]",
          )}
        >
          <Screw className="bottom-2 left-2 w-1.5 h-1.5 sm:w-1.5 sm:h-1.5" />
          <Screw className="bottom-2 right-2 w-1.5 h-1.5 sm:w-1.5 sm:h-1.5" />
          <div
            className={cn(
              "flex items-center space-x-2 rounded-[6px] px-3 py-2 border relative mx-2 mb-1",
              activeTheme === "light"
                ? "bg-[#EAEAE8] border-[#C4C4C0] shadow-[inset_0_2px_4px_rgba(0,0,0,0.1),0_1px_2px_rgba(255,255,255,0.8)]"
                : "bg-[#111] border-[#1C1C1E] shadow-[inset_0_2px_4px_rgba(0,0,0,0.8),0_1px_2px_rgba(255,255,255,0.05)]",
            )}
          >
            <MessageCircleMore
              size={14}
              className={
                activeTheme === "light" ? "text-gray-500" : "text-gray-400"
              }
            />
            <input
              ref={inputRef}
              type="text"
              value={inputMessage || ""}
              onChange={onInputChange}
              onFocus={() => {
                // Enhanced scroll to bottom when input is focused
                if (messagesEndRef.current) {
                  setTimeout(() => {
                    messagesEndRef.current?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }, 100);
                }
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.ctrlKey &&
                  !e.altKey &&
                  inputMessage?.trim()
                ) {
                  e.preventDefault();
                  onSendMessage();
                  // Enhanced scrolling after sending via keyboard
                  setTimeout(() => {
                    if (messagesEndRef.current) {
                      messagesEndRef.current.scrollIntoView({
                        behavior: "smooth",
                      });
                    }
                    inputRef.current?.focus();
                  }, 100);
                } else {
                  onKeyDown(e);
                }
              }}
              placeholder={
                activeTheme === "light"
                  ? "What's happening, who am I?"
                  : "Type a message..."
              }
              className={cn(
                "flex-1 bg-transparent border-none outline-none text-xs font-mono font-bold tracking-tight",
                activeTheme === "light"
                  ? "text-gray-800 placeholder:text-gray-400"
                  : "text-white placeholder:text-gray-600",
              )}
              // Remove disabled state completely
              style={{
                // Prevent zoom on focus in iOS
                fontSize: "16px",
                // Enable scrolling when keyboard is open
                WebkitOverflowScrolling: "touch",
              }}
            />
            <button
              onClick={handleSendClick}
              disabled={!inputMessage?.trim() || isLoading}
              className={cn(
                "rounded-[4px] p-2 transition-all active:scale-95 border",
                !inputMessage?.trim() || isLoading
                  ? activeTheme === "light"
                    ? "bg-[#D4D4D0] border-[#C4C4C0] text-gray-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]"
                    : "bg-[#2A2A2C] border-[#1C1C1E] text-gray-600 shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)]"
                  : activeTheme === "light"
                    ? "bg-[#FF5E00] border-[#CC4B00] text-white shadow-[0_2px_4px_rgba(255,94,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.4)] hover:brightness-110"
                    : "bg-[#FF5E00] border-[#CC4B00] text-white shadow-[0_2px_4px_rgba(255,94,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)] hover:brightness-110",
              )}
            >
              <SendHorizontal size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
