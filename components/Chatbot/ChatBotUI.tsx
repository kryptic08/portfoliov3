import { useTheme } from "@/context/ThemeProvider";
import { SendHorizontal, X, MessageCircleMore } from "lucide-react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { useEffect, useState } from "react";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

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

  // Add effect to detect keyboard visibility on mobile
  useEffect(() => {
    if (typeof window !== "undefined") {
      const handleResize = () => {
        // A simple heuristic: if window height changes significantly on mobile, keyboard is likely visible
        const isMobile = window.innerWidth < 768;
        if (isMobile) {
          // Approximate way to detect keyboard - if window height is less than 85% of screen height
          const isKeyboard = window.innerHeight < window.screen.height * 0.85;
          setIsKeyboardVisible(isKeyboard);
        }
      };

      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }
  }, []);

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
                  content.indexOf("I AM BATMAN") + "I AM BATMAN".length
                )
              : "I AM BATMAN"}
          </div>
          <div className="text-white">
            {content.includes("I AM BATMAN")
              ? content.substring(
                  content.indexOf("I AM BATMAN") + "I AM BATMAN".length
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
      (url) => `[${url}](${url})`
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
                  process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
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
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    }
  };

  return (
    <div
      className={`${
        activeTheme === "light" ? "bg-white" : "bg-gray-900"
      } rounded-lg mb-2 flex flex-col overflow-hidden transition-all duration-300`}
      style={{
        // Mobile styles - improved keyboard handling
        ...(typeof window !== "undefined" && window.innerWidth < 768
          ? {
              position: "fixed",
              width: "92%", // Wider for mobile
              maxWidth: "420px", // Increased max width
              // Maintain consistent height regardless of keyboard
              height: "70vh",
              maxHeight: "500px", // Fixed max height regardless of keyboard
              // Just move up when keyboard opens without changing size
              bottom: isKeyboardVisible ? window.innerHeight * 0.3 : "80px",
              left: "50%",
              transform: "translateX(-50%)", // Center horizontally only
              zIndex: 50,
              boxShadow:
                activeTheme === "light"
                  ? "0 10px 25px rgba(0,0,0,0.2)"
                  : "0 10px 25px rgba(0,0,0,0.4)",
              transition: "bottom 0.3s ease", // Smooth transition for position change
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
      {/* Chat header with simplified styling - removed neumorphic effect */}
      <div
        className={`py-3 px-4 flex items-center justify-between ${
          activeTheme === "light"
            ? "bg-gradient-to-r from-purple-500 to-purple-700 text-white"
            : "bg-gradient-to-r from-gray-800 to-gray-900 text-white"
        }`}
        style={{
          borderRadius: "0.5rem 0.5rem 0 0",
        }}
      >
        <div className="flex items-center space-x-3">
          <div className="relative h-10 w-10">
            <div className="h-full w-full rounded-full overflow-hidden ring-2 ring-purple-700 shadow-inner">
              <div className="relative w-full h-full rounded-full">
                <Image
                  src="/profile.jpg"
                  alt="Kirby Cope Avatar"
                  fill
                  sizes="40px"
                  className="object-cover pointer-events-none"
                  priority
                />
              </div>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-white dark:border-gray-900">
              <div className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-60"></div>
            </div>
          </div>
          <div className="flex flex-col">
            <span className="font-medium text-l">Kirby Cope</span>
            <span className="text-[10px] flex items-center opacity-90">
              <span className="animate-pulse">Active Now</span>
            </span>
          </div>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Close chat"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Messages area with simplified bubbles - removed neumorphic effect */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-3 bg-pattern"
        style={{
          background: activeTheme === "light" ? "#f0f0f0" : "#171f2e",
          overscrollBehavior: "contain",
        }}
      >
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
              className={`max-w-[75%] px-3 py-2 text-xs overflow-hidden ${
                message.role === "user"
                  ? activeTheme === "light"
                    ? "bg-purple-500 text-white rounded-t-lg rounded-bl-lg"
                    : "bg-purple-600 text-white rounded-t-lg rounded-bl-lg"
                  : activeTheme === "light"
                  ? isBatmanResponse(message.content)
                    ? "bg-black text-white rounded-t-lg rounded-br-lg"
                    : "bg-gray-200 text-gray-800 rounded-t-lg rounded-br-lg"
                  : "bg-gray-800 text-white rounded-t-lg rounded-br-lg"
              }`}
              style={{
                wordWrap: "break-word",
                overflowWrap: "break-word",
                boxShadow:
                  activeTheme === "light"
                    ? "0 1px 3px rgba(0,0,0,0.1)"
                    : "0 1px 3px rgba(0,0,0,0.3)",
              }}
            >
              {/https?:\/\/[^\s]+/.test(message.content) &&
                message.role === "assistant" && (
                  <div className="text-[8px] opacity-50 mb-1">Link Sent</div>
                )}
              {/* Use the special handling for identity messages */}
              {highlightIdentityMessage(
                message.content,
                message.role === "assistant"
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
        <div ref={messagesEndRef} />
      </div>

      {/* Input area with simplified styling - removed neumorphic effect */}
      <div
        className={`p-3 ${
          activeTheme === "light" ? "bg-gray-100" : "bg-gray-800"
        } border-t ${
          activeTheme === "light" ? "border-gray-200" : "border-gray-700"
        }`}
        style={{
          position: "sticky",
          bottom: 0,
          zIndex: 10,
        }}
      >
        <div
          className="flex items-center space-x-2 rounded-lg px-3 py-2"
          style={{
            background: activeTheme === "light" ? "#f8f8f8" : "#121928",
            boxShadow:
              activeTheme === "light"
                ? "inset 0 1px 2px rgba(0,0,0,0.05)"
                : "inset 0 1px 2px rgba(0,0,0,0.2)",
          }}
        >
          <MessageCircleMore size={14} className="text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={inputMessage || ""}
            onChange={onInputChange}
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
                setTimeout(() => {
                  inputRef.current?.focus();
                }, 0);
              } else {
                onKeyDown(e);
              }
            }}
            placeholder={
              activeTheme === "light"
                ? "What is happening, who am I?"
                : "Type a message..."
            }
            className="flex-1 bg-transparent border-none outline-none text-xs text-gray-700 dark:text-white placeholder:text-gray-400"
            disabled={isLoading}
          />
          <button
            onClick={handleSendClick}
            disabled={!inputMessage?.trim() || isLoading}
            className={`rounded-md p-2 ${
              !inputMessage?.trim() || isLoading
                ? "text-gray-400"
                : activeTheme === "light"
                ? "text-purple-500 hover:text-purple-600"
                : "text-purple-400 hover:text-purple-300"
            } transition-colors`}
            style={{
              boxShadow:
                !inputMessage?.trim() || isLoading
                  ? "none"
                  : activeTheme === "light"
                  ? "2px 2px 5px #d1d1d1, -2px -2px 5px #ffffff"
                  : "2px 2px 5px #1a1a1a, -2px -2px 5px #3a3a3a",
              transform:
                !inputMessage?.trim() || isLoading ? "none" : "translateY(0)",
              transition: "all 0.2s ease",
              ":active": {
                boxShadow:
                  "inset 2px 2px 5px rgba(0,0,0,0.1), inset -2px -2px 5px rgba(255,255,255,0.1)",
                transform: "translateY(1px)",
              },
            }}
          >
            <SendHorizontal size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
