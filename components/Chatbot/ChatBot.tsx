"use client";
import { useState, useRef, useEffect } from "react";
import { useTheme } from "@/context/ThemeProvider";
import Image from "next/image";
import { ChatBotUI } from "./ChatBotUI";
import { useChat, ChatMessage, MessageRole } from "@/context/ChatProvider";

// Define position options
export type ChatBotPosition = "right" | "left" | "center";

interface ChatBotProps {
  position?: ChatBotPosition;
}

const FALLBACK_RESPONSES = [
  "I'm here to help! What would you like to know?",
  "That's an interesting question! Let me think...",
  "I understand what you're asking. Here's my thoughts...",
  "Based on my knowledge, I would suggest...",
  "I'd be happy to help you with that. Here's what I think...",
];

const ChatBot: React.FC<ChatBotProps> = ({ position = "right" }) => {
  const { theme } = useTheme();
  // Use the chat context instead of local state
  const {
    messages,
    addMessage,
    setMessages,
    isOpen,
    setIsOpen,
    hasNotification,
    setHasNotification,
    showBubble,
    setShowBubble,
  } = useChat();

  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showChatButton, setShowChatButton] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const [prevTheme, setPrevTheme] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Delayed appearance of chat button after page loads
  useEffect(() => {
    // Delay the appearance of the chat button
    const timer = setTimeout(() => {
      setShowChatButton(true);
      // Start animation after button appears
      setTimeout(() => {
        setIsAnimating(true);
        setTimeout(() => {
          setIsAnimating(false);
          // Show the chat bubble if it hasn't been dismissed before
          if (localStorage.getItem("chatShowBubble") !== "false") {
            setShowBubble(true);
          }
        }, 1000);
      }, 500);
    }, 2000); // Reduced delay to 2 seconds for testing

    return () => clearTimeout(timer);
  }, [setShowBubble]);

  // Make the bubble stay visible until clicked
  useEffect(() => {
    if (showBubble && !isOpen) {
      // Keep bubble visible until chat is opened
      // Add pulsing animation every 10 seconds to draw attention
      const pulseInterval = setInterval(() => {
        if (!isAnimating) {
          setIsAnimating(true);
          setTimeout(() => setIsAnimating(false), 800);
        }
      }, 10000);

      return () => clearInterval(pulseInterval);
    }
  }, [showBubble, isOpen, isAnimating]);

  // Add notification animation cycle
  useEffect(() => {
    if (hasNotification && !isOpen && showChatButton) {
      // Create a pulsing animation effect every few seconds
      const animationInterval = setInterval(() => {
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 1000);
      }, 5000);

      return () => clearInterval(animationInterval);
    }
  }, [hasNotification, isOpen, showChatButton]);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, isResearching]);

  useEffect(() => {
    // Focus input when chat opens
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  // Track theme changes to notify user of mode switch
  useEffect(() => {
    // Skip the first render
    if (prevTheme !== null && prevTheme !== theme && messages.length > 1) {
      // Add a system message notifying about theme change
      addMessage({
        role: "assistant",
        content: ` ${
          theme === "light"
            ? "Yooo what is happening why is it day already?"
            : "Hi there! Ask me anything!."
        }`,
      });
    }

    setPrevTheme(theme);
  }, [theme, prevTheme, messages.length, addMessage]);

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  const handleOpenChat = () => {
    setIsOpen(true);
    setShowBubble(false); // Hide bubble when chat is opened
    setHasNotification(false); // Clear notification when chat is opened
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputMessage(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputMessage?.trim()) {
      sendMessage();
    }
  };

  const needsResearchResponse = (message: string) => {
    const messageLower = message.toLowerCase();

    // First check if this is a personal/identity question about the bot itself
    const personalQuestions = [
      "your name",
      "who are you",
      "about yourself",
      "tell me about you",
      "introduce yourself",
      "what are you",
    ];

    // If it's a personal question, don't trigger research mode
    if (personalQuestions.some((q) => messageLower.includes(q))) {
      return false;
    }

    // Check if the message contains keywords that might indicate a general knowledge question
    const researchTriggers = [
      "what is",
      "who is",
      "where is",
      "when was",
      "how do",
      "why is",
      "explain",
      "define",
      "tell me about",
      "know about",
      "information on",
      "details about",
      "help me understand",
      "research",
      "google",
    ];

    return researchTriggers.some((trigger) => messageLower.includes(trigger));
  };

  // Make sure to focus the input after sending a message
  const sendMessage = async () => {
    // If there's no message or we're already loading, don't proceed
    if (!inputMessage?.trim() || isLoading) return;

    const userMessage = {
      role: "user" as MessageRole,
      content: inputMessage.trim(),
    };

    // Add user message to global state
    addMessage(userMessage);
    setInputMessage("");
    setIsLoading(true);

    // Focus the input element after state update
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 0);

    try {
      // Special handling for identity questions in light mode - bypass API
      const isIdentityQuestion =
        userMessage.content.toLowerCase().includes("secret identity") ||
        userMessage.content.toLowerCase().includes("who are you") ||
        userMessage.content.toLowerCase().includes("identity");

      // Only show Batman response in light mode
      if (isIdentityQuestion && theme === "light") {
        console.log("BATMAN MODE ACTIVATED - Light theme detected");
        setIsLoading(false);
        addMessage({
          role: "assistant",
          content:
            "I AM BATMAN You found me! I have dual identities - student by day, coder by night.",
        });
        return;
      }

      // Determine if we should simulate research
      const shouldResearch = needsResearchResponse(userMessage.content);

      // Regular flow for all other messages
      if (shouldResearch) {
        // First, add the "researching" message
        const researchResponse = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...messages, userMessage],
            needsResearch: true,
            theme, // Pass current theme
          }),
        });

        const researchData = await researchResponse.json();
        setIsLoading(false);
        addMessage(researchData);

        // Then, after a delay, simulate getting the actual answer
        setIsResearching(true);
        setTimeout(async () => {
          try {
            const response = await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ messages: [...messages, userMessage] }),
            });

            const data = await response.json();
            setIsResearching(false);
            addMessage(data);
          } catch (error) {
            console.error("Error in follow-up research response:", error);
            setIsResearching(false);
          }
        }, 3000); // 3 second delay to simulate research
      } else {
        // Regular response with theme context
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...messages, userMessage],
            theme, // Always pass current theme
            themeChanged: prevTheme !== null && prevTheme !== theme, // Indicate if theme just changed
          }),
        });

        const data = await response.json();
        setIsLoading(false);
        addMessage(data);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setIsLoading(false);
      setIsResearching(false);
      addMessage({
        role: "assistant",
        content: "Sorry, I'm having trouble responding right now.",
      });
    } finally {
      setIsLoading(false);
      // Focus again after loading is complete
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 0);
    }
  };

  // Generate position classes based on the prop
  const getPositionClasses = () => {
    switch (position) {
      case "left":
        return "left-4 items-start";
      case "center":
        return "left-1/2 -translate-x-1/2 items-center";
      case "right":
      default:
        return "right-4 items-end";
    }
  };

  // Get bubble position classes
  const getBubblePositionClass = () => {
    if (position === "left") return "left-0";
    if (position === "center") return "left-1/2 -translate-x-1/2";
    return "right-0"; // default for right position
  };

  // Get pointer position class
  const getPointerPositionClass = () => {
    if (position === "left") return "left-6";
    if (position === "center") return "left-1/2 -translate-x-1/2";
    return "right-6"; // default for right position
  };

  // Calculate button position for fixed element
  const getButtonPositionClass = () => {
    switch (position) {
      case "left":
        return "left-10";
      case "center":
        return "left-1/2 -translate-x-1/2";
      case "right":
      default:
        return "right-10";
    }
  };

  return (
    <div
      className={`fixed bottom-4 ${getPositionClasses()} z-50 flex flex-col`}
    >
      {isOpen ? (
        <ChatBotUI
          messages={messages}
          inputMessage={inputMessage}
          isLoading={isLoading}
          isResearching={isResearching}
          onInputChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onSendMessage={sendMessage}
          onClose={() => setIsOpen(false)}
          inputRef={inputRef}
          messagesEndRef={messagesEndRef}
          currentTheme={theme} // Pass current theme explicitly
          position={position} // Pass the position prop to ChatBotUI
        />
      ) : (
        showChatButton && (
          <button
            onClick={handleOpenChat}
            className={`fixed bottom-6 ${getButtonPositionClass()} group transition-all duration-500 ease-in-out ${
              showChatButton ? "opacity-100 scale-100" : "opacity-0 scale-0"
            } ${isAnimating ? "animate-bounce" : ""}`}
          >
            {/* Redesigned notification bubble with slide-in animation */}
            {showBubble && (
              <div
                className={`absolute -top-20 ${getBubblePositionClass()} w-64 rounded-lg shadow-lg 
                  ${
                    theme === "light"
                      ? "bg-white border border-gray-200"
                      : "bg-gray-800 border border-gray-700"
                  } 
                  overflow-hidden transform transition-all duration-250 ease-in-out animate-slide-in`}
                style={{
                  transformOrigin:
                    position === "left"
                      ? "bottom left"
                      : position === "center"
                      ? "bottom center"
                      : "bottom right",
                }}
              >
                {/* Notification header */}
                <div
                  className={`px-3 py-2 ${
                    theme === "light" ? "bg-purple-500" : "bg-purple-700"
                  }`}
                >
                  <div className="flex items-center">
                    <div className="h-6 w-6 rounded-full overflow-hidden flex-shrink-0 mr-2">
                      <Image
                        src="/profile.jpg"
                        alt="Kirby Cope"
                        width={24}
                        height={24}
                        className="object-cover"
                      />
                    </div>
                    <p className="text-white text-xs font-semibold">
                      New message
                    </p>
                    <div className="ml-auto text-xs text-white/80">now</div>
                  </div>
                </div>

                {/* Notification content with improved text wrapping */}
                <div className="p-3">
                  <p
                    className={`text-sm ${
                      theme === "light" ? "text-gray-800" : "text-gray-200"
                    } text-left break-words`}
                  >
                    Yo! What are you doing here?
                  </p>
                </div>

                {/* Notification pointer */}
                <div
                  className={`absolute bottom-[-8px] ${getPointerPositionClass()} w-4 h-4 transform rotate-45 
                    ${
                      theme === "light"
                        ? "bg-white border-r border-b border-gray-200"
                        : "bg-gray-800 border-r border-b border-gray-700"
                    }`}
                ></div>
              </div>
            )}

            <div
              className={`relative h-14 w-14 rounded-full overflow-hidden flex items-center justify-center shadow-lg ring-2 ${
                theme === "light" ? "ring-purple-200" : "ring-gray-700"
              } hover:scale-105 transition-all duration-300`}
            >
              <Image
                src="/profile.jpg"
                alt="Kirby Cope"
                fill
                sizes="64px"
                className="object-cover select-none pointer-events-none"
                priority
              />
            </div>

            {/* Notification badge */}
            {hasNotification && (
              <div className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 border-2 border-white dark:border-gray-900 flex items-center justify-center z-20">
                <span className="text-white text-[10px] font-bold">1</span>
              </div>
            )}

            {/* Active indicator */}
            <div
              className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-green-500 border-2 ${
                theme === "light" ? "border-white" : "border-gray-900"
              } z-10`}
            >
              <div className="absolute inset-0 rounded-full bg-green-500 animate-ping opacity-75"></div>
            </div>
          </button>
        )
      )}
    </div>
  );
};

export default ChatBot;
