"use client";
import { useState, useRef, useEffect } from "react";
import { useTheme } from "@/context/ThemeProvider";
import Image from "next/image";
import { ChatBotUI } from "./ChatBotUI";

type MessageRole = "user" | "assistant";

interface Message {
  role: MessageRole;
  content: string;
  isResearching?: boolean;
}

const FALLBACK_RESPONSES = [
  "I'm here to help! What would you like to know?",
  "That's an interesting question! Let me think...",
  "I understand what you're asking. Here's my thoughts...",
  "Based on my knowledge, I would suggest...",
  "I'd be happy to help you with that. Here's what I think...",
];

const ChatBot: React.FC = () => {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Yo! What are you doing here?",
    },
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasNotification, setHasNotification] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showChatButton, setShowChatButton] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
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
          // Show the chat bubble immediately after animation
          setShowBubble(true);
        }, 1000);
      }, 500);
    }, 2000); // Reduced delay to 2 seconds for testing

    return () => clearTimeout(timer);
  }, []);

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
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: ` ${
            theme === "light"
              ? "Yooo what is happening why is it day already?"
              : "Hi there! Ask me anything!."
          }`,
        },
      ]);
    }

    setPrevTheme(theme);
  }, [theme, prevTheme, messages.length]);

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

    const messageLower = message.toLowerCase();
    return researchTriggers.some((trigger) => messageLower.includes(trigger));
  };

  // Make sure to focus the input after sending a message
  const sendMessage = async () => {
    // If there's no message or we're already loading, don't proceed
    if (!inputMessage?.trim() || isLoading) return;

    const userMessage = { role: "user" as const, content: inputMessage.trim() };

    // Check for identity questions immediately for debugging
    const isIdentityQuestion =
      userMessage.content.toLowerCase().includes("secret identity") ||
      userMessage.content.toLowerCase().includes("who are you") ||
      userMessage.content.toLowerCase().includes("identity");

    // Debug identity questions
    if (isIdentityQuestion) {
      console.log("IDENTITY QUESTION DETECTED:", userMessage.content);
      console.log("Current theme:", theme);
    }

    setMessages((prev) => [...prev, userMessage]);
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
      if (isIdentityQuestion && theme === "light") {
        console.log("FORCE BATMAN MODE - DIRECT RESPONSE");
        setIsLoading(false);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "I AM BATMAN. You found me! I have dual identities - student by day, coder by night.",
          },
        ]);
        return;
      }

      // Determine if we should simulate research
      const shouldResearch =
        needsResearchResponse(userMessage.content) && !isIdentityQuestion;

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
        setMessages((prev) => [...prev, researchData]);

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
            setMessages((prev) => [...prev, data]);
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

        // Debug Batman response
        if (data.content && data.content.includes("I AM BATMAN")) {
          console.log("Batman response received from API!");
        }

        setIsLoading(false);
        setMessages((prev) => [...prev, data]);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setIsLoading(false);
      setIsResearching(false);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, I'm having trouble responding right now.",
        },
      ]);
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

  return (
    <div className={`fixed bottom-4 right-4 z-50 flex flex-col items-end`}>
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
        />
      ) : (
        showChatButton && (
          <button
            onClick={handleOpenChat}
            className={`fixed bottom-6 right-10 group transition-all duration-500 ease-in-out ${
              showChatButton ? "opacity-100 scale-100" : "opacity-0 scale-0"
            } ${isAnimating ? "animate-bounce" : ""}`}
          >
            {/* Redesigned notification bubble with slide-in animation */}
            {showBubble && (
              <div
                className={`absolute -top-20 right-0 w-64 rounded-lg shadow-lg 
                  ${
                    theme === "light"
                      ? "bg-white border border-gray-200"
                      : "bg-gray-800 border border-gray-700"
                  } 
                  overflow-hidden transform transition-all duration-500 ease-in-out animate-slide-in`}
                style={{
                  transformOrigin: "bottom right",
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
                  className={`absolute bottom-[-8px] right-6 w-4 h-4 transform rotate-45 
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
