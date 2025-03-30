import { useTheme } from "@/context/ThemeProvider";
import { SendHorizontal, X, MessageCircleMore } from "lucide-react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { useEffect } from "react";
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
}: ChatBotUIProps) {
  const { theme } = useTheme();

  // Use passed theme if available, otherwise use context theme
  const activeTheme = currentTheme || theme;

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
        activeTheme === "light" ? "bg-white shadow-lg" : "bg-gray-900 shadow-lg"
      } rounded-lg mb-2 w-[340px] sm:w-[380px] max-h-[600px] h-[75vh] flex flex-col overflow-hidden transition-all duration-300`}
      style={{ boxShadow: "0 2px 20px rgba(0,0,0,0.15)" }}
    >
      {/* Chat header with theme-aware styling */}
      <div
        className={`py-3 px-4 flex items-center justify-between ${
          activeTheme === "light"
            ? "bg-gradient-to-r from-purple-500 to-purple-700 text-white"
            : "bg-gradient-to-r from-gray-800 to-gray-900 text-white"
        }`}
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

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-pattern">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex items-end gap-2 ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {/* Avatar for assistant messages - improved visibility with Batman easter egg */}
            {message.role === "assistant" && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden ring-2 ring-purple-300 dark:ring-purple-700 shadow-md">
                <div className="relative w-full h-full bg-white dark:bg-gray-800">
                  <Image
                    src={
                      isBatmanResponse(message.content)
                        ? "/we.png" // Make sure this image exists in your public folder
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
            {/* Message bubble with enhanced content rendering */}
            <div
              className={`max-w-[75%] px-3 py-2 text-xs overflow-hidden ${
                message.role === "user"
                  ? activeTheme === "light"
                    ? "bg-purple-500 text-white rounded-t-lg rounded-bl-lg"
                    : "bg-purple-600 text-white rounded-t-lg rounded-bl-lg"
                  : activeTheme === "light"
                  ? isBatmanResponse(message.content)
                    ? "bg-black text-white rounded-t-lg rounded-br-lg" // Changed to black for Batman
                    : "bg-gray-200 text-gray-800 rounded-t-lg rounded-br-lg"
                  : "bg-gray-800 text-white rounded-t-lg rounded-br-lg"
              }`}
              style={{ wordWrap: "break-word", overflowWrap: "break-word" }}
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
            <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden ring-2 ring-purple-300 dark:ring-purple-700 shadow-md">
              <div className="relative w-full h-full bg-white dark:bg-gray-800">
                <Image
                  src={
                    messages.length > 0 &&
                    messages[messages.length - 1].role === "user" &&
                    activeTheme === "light" &&
                    messages[messages.length - 1].content
                      .toLowerCase()
                      .includes("secret identity")
                      ? "/we.png" // Make sure this image exists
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

      {/* Input area with theme-aware styling */}
      <div
        className={`p-3 ${
          activeTheme === "light" ? "bg-gray-100" : "bg-gray-800"
        } border-t ${
          activeTheme === "light" ? "border-gray-200" : "border-gray-700"
        }`}
      >
        <div className="flex items-center space-x-2 rounded-lg bg-white dark:bg-gray-700 px-3 py-2 shadow-sm">
          <MessageCircleMore size={14} className="text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={inputMessage || ""} // Add fallback empty string
            onChange={onInputChange}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.ctrlKey &&
                !e.altKey &&
                inputMessage?.trim() // Add null check here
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
                ? "Ask about my secret identity..."
                : "Type a message..."
            }
            className="flex-1 bg-transparent border-none outline-none text-xs text-gray-700 dark:text-white placeholder:text-gray-400"
            disabled={isLoading}
          />
          <button
            onClick={handleSendClick}
            disabled={!inputMessage?.trim() || isLoading} // Add null check here
            className={`rounded-md p-1 ${
              !inputMessage.trim() || isLoading
                ? "text-gray-400"
                : activeTheme === "light"
                ? "bg-purple-500 text-white hover:bg-purple-600"
                : "bg-purple-600 text-white hover:bg-purple-700"
            } transition-colors`}
          >
            <SendHorizontal size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
