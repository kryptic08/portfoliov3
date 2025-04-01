"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";

// Define the message type
export type MessageRole = "user" | "assistant";

export interface ChatMessage {
  role: MessageRole;
  content: string;
  isResearching?: boolean;
}

// Define the context shape
interface ChatContextType {
  messages: ChatMessage[];
  addMessage: (message: ChatMessage) => void;
  setMessages: (messages: ChatMessage[]) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  hasNotification: boolean;
  setHasNotification: (hasNotification: boolean) => void;
  showBubble: boolean;
  setShowBubble: (showBubble: boolean) => void;
  resetChat: () => void;
}

// Single welcome message - removed the spacer message
const defaultMessages: ChatMessage[] = [
  {
    role: "assistant",
    content: "Yo! What are you doing here?",
  },
];

// Create the context
const ChatContext = createContext<ChatContextType | undefined>(undefined);

// Create a provider component
export function ChatProvider({ children }: { children: ReactNode }) {
  // Initialize with the enhanced default messages
  const [messages, setMessages] = useState<ChatMessage[]>(defaultMessages);
  const [isOpen, setIsOpen] = useState(false);
  const [hasNotification, setHasNotification] = useState(true);
  const [showBubble, setShowBubble] = useState(false);

  // Only use session storage for page navigation, not reloads
  useEffect(() => {
    if (typeof window !== "undefined") {
      // During page navigation in Next.js, the React state persists
      // but sessionStorage will still be available
      const savedNavigation = sessionStorage.getItem("chatNavigation");

      if (savedNavigation === "true") {
        // This is navigation within the app, restore from session
        try {
          const savedMessages = sessionStorage.getItem("chatMessages");
          const savedIsOpen = sessionStorage.getItem("chatIsOpen");
          const savedHasNotification = sessionStorage.getItem(
            "chatHasNotification"
          );
          const savedShowBubble = sessionStorage.getItem("chatShowBubble");

          if (savedMessages) setMessages(JSON.parse(savedMessages));
          if (savedIsOpen) setIsOpen(savedIsOpen === "true");
          if (savedHasNotification)
            setHasNotification(savedHasNotification === "true");
          if (savedShowBubble) setShowBubble(savedShowBubble === "true");
        } catch (e) {
          console.error("Failed to restore chat state:", e);
        }
      }

      // Set navigation flag for future navigation within the app
      sessionStorage.setItem("chatNavigation", "true");

      // Clear sessionStorage on page unload (refresh/close)
      const handleBeforeUnload = () => {
        sessionStorage.removeItem("chatNavigation");
      };

      window.addEventListener("beforeunload", handleBeforeUnload);

      return () => {
        window.removeEventListener("beforeunload", handleBeforeUnload);
      };
    }
  }, []);

  // Save state to session storage for navigation
  useEffect(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("chatMessages", JSON.stringify(messages));
      sessionStorage.setItem("chatIsOpen", isOpen.toString());
      sessionStorage.setItem("chatHasNotification", hasNotification.toString());
      sessionStorage.setItem("chatShowBubble", showBubble.toString());
    }
  }, [messages, isOpen, hasNotification, showBubble]);

  // Function to add a message to the conversation
  const addMessage = (message: ChatMessage) => {
    setMessages((prev) => [...prev, message]);
  };

  // Function to reset chat to initial state
  const resetChat = () => {
    setMessages(defaultMessages);
    setIsOpen(false);
    setHasNotification(true);
    setShowBubble(true);
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        addMessage,
        setMessages,
        isOpen,
        setIsOpen,
        hasNotification,
        setHasNotification,
        showBubble,
        setShowBubble,
        resetChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

// Custom hook to use the chat context
export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}
