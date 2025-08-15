import { useTheme } from "@/context/ThemeProvider";
import { SendHorizontal, X, MessageCircleMore } from "lucide-react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { useEffect, useState } from "react";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import { ThemeToggle } from "../ui/theme-toggle";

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
    typeof window !== "undefined" ? window.innerHeight : 0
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
              100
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
          handleOrientationChange
        );
      };
    }
  }, [messagesEndRef]);

  // Add event listener for scroll to enhance glass effect
  useEffect(() => {
    const messagesContainer = document.querySelector(
      ".chat-messages-container"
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
        300
      );
    }
  }, [isKeyboardVisible]);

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
      <div className="relative flex flex-col h-full overflow-hidden">
        {/* Messages container first in DOM for proper scrolling */}
        <div
          className="chat-messages-container flex-1 overflow-y-auto px-4 pt-28 pb-4 space-y-3 auto-scroll" // Increased top padding
          style={{
            background: activeTheme === "light" ? "#f0f0f0" : "#171f2e",
            overscrollBehavior: "contain",
            position: "relative", // Ensure proper stacking context
            scrollBehavior: "smooth",
            backgroundImage:
              activeTheme === "light"
                ? 'url(\'data:image/svg+xml,%3Csvg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="%239C92AC" fill-opacity="0.07" fill-rule="evenodd"%3E%3Ccircle cx="3" cy="3" r="3"/%3E%3Ccircle cx="13" cy="13" r="3"/%3E%3C/g%3E%3C/svg%3E\')'
                : 'url(\'data:image/svg+xml,%3Csvg width="20" height="20" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="%23ffffff" fill-opacity="0.04" fill-rule="evenodd"%3E%3Ccircle cx="3" cy="3" r="3"/%3E%3Ccircle cx="13" cy="13" r="3"/%3E%3C/g%3E%3C/svg%3E\')',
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
          {/* Improved message end reference with more height */}
          <div
            ref={messagesEndRef}
            style={{ height: "20px", margin: "10px 0", opacity: 0 }}
            aria-hidden="true"
          />
        </div>

        {/* Fixed header overlay with high z-index */}
        <div
          className="absolute top-0 left-0 right-0 z-40"
          style={{
            borderRadius: "0.5rem 0.5rem 0 0",
          }}
        >
          <div
            className={`py-3 px-4 ${
              activeTheme === "light"
                ? "bg-white/95 text-gray-800"
                : "bg-gray-900/95 text-white"
            }`}
            style={{
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              boxShadow: hasScrolled
                ? activeTheme === "light"
                  ? "0 4px 20px rgba(0, 0, 0, 0.1)"
                  : "0 4px 20px rgba(0, 0, 0, 0.3)"
                : "none",
              transition: "all 0.3s ease",
              borderBottom: "none",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative h-10 w-10">
                  <div
                    className={`h-full w-full rounded-full overflow-hidden ring-2 ${
                      activeTheme === "light"
                        ? "ring-purple-500/40"
                        : "ring-white/40"
                    } shadow-inner`}
                  >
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
                  <div
                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 ${
                      activeTheme === "light"
                        ? "border-2 border-white"
                        : "border-2 border-gray-900"
                    }`}
                  >
                    <div className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-60"></div>
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="font-medium text-l">Kirby Cope</span>
                  <div className="flex items-center">
                    <span
                      className={`text-[10px] flex items-center ${
                        activeTheme === "light"
                          ? "text-gray-600"
                          : "text-gray-300"
                      }`}
                    >
                      <span className="animate-pulse">Active Now</span>
                    </span>
                  </div>
                </div>
              </div>
              <ThemeToggle />
              <div className="flex space-x-2">
                <button
                  onClick={onClose}
                  className={`p-1 rounded-full ${
                    activeTheme === "light"
                      ? "hover:bg-gray-200/70"
                      : "hover:bg-white/10"
                  } transition-colors`}
                  aria-label="Close chat"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Fixed disclaimer overlay positioned right below the header */}
        <div
          className={`absolute left-0 right-0 top-[59px] z-40 px-4 py-2.5 ${
            activeTheme === "light" ? "text-gray-700" : "text-gray-300"
          }`}
          style={{
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            boxShadow: hasScrolled
              ? activeTheme === "light"
                ? "0 6px 20px rgba(0, 0, 0, 0.1)"
                : "0 6px 20px rgba(0, 0, 0, 0.25)"
              : "none",
            background:
              activeTheme === "light"
                ? "linear-gradient(to bottom, rgba(243, 232, 255, 0.7), rgba(243, 232, 255, 0.6))"
                : "linear-gradient(to bottom, rgba(30, 41, 59, 0.7), rgba(30, 41, 59, 0.6))",
            borderBottom:
              activeTheme === "light"
                ? "1px solid rgba(0, 0, 0, 0.08)"
                : "1px solid rgba(255, 255, 255, 0.08)",
            transition: "all 0.3s ease",
          }}
        >
          <div className="text-[10px] font-medium tracking-wide text-left">
            This is a chatbot pretending as me based on the data I have given,
            for a real conversation ask for my Facebook account!
          </div>
        </div>

        {/* Input area fixed at bottom */}
        <div
          className={`p-3 mt-auto ${
            activeTheme === "light" ? "bg-gray-100" : "bg-gray-800"
          } border-t ${
            activeTheme === "light" ? "border-gray-200" : "border-gray-700"
          }`}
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
                  ? "What is happening, who am I?"
                  : "Type a message..."
              }
              className="flex-1 bg-transparent border-none outline-none text-xs text-gray-700 dark:text-white placeholder:text-gray-400"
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
    </div>
  );
}
