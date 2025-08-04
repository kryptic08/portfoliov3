"use client";
import { createContext, useContext, useState, useRef, ReactNode } from "react";

type NavigationSource =
  | "route-change"
  | "modal-toggle"
  | "content-update"
  | "initial-load";

interface NavigationContextType {
  navigationSource: NavigationSource;
  setNavigationSource: (source: NavigationSource) => void;
  shouldTriggerTransition: boolean;
  setShouldTriggerTransition: (should: boolean) => void;
  storedScrollPosition: number;
  storeScrollPosition: () => void;
  restoreScrollPosition: () => void;
  preventScrollReset: () => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(
  undefined
);

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error("useNavigation must be used within a NavigationProvider");
  }
  return context;
};

interface NavigationProviderProps {
  children: ReactNode;
}

export const NavigationProvider = ({ children }: NavigationProviderProps) => {
  const [navigationSource, setNavigationSource] =
    useState<NavigationSource>("initial-load");
  const [shouldTriggerTransition, setShouldTriggerTransition] = useState(true);
  const storedScrollPositionRef = useRef(0);
  const preventScrollResetRef = useRef(false);

  const storeScrollPosition = () => {
    if (typeof window !== "undefined") {
      storedScrollPositionRef.current = window.scrollY;
    }
  };

  const restoreScrollPosition = () => {
    if (typeof window !== "undefined" && !preventScrollResetRef.current) {
      setTimeout(() => {
        window.scrollTo(0, storedScrollPositionRef.current);
      }, 100);
    }
    preventScrollResetRef.current = false;
  };

  const preventScrollReset = () => {
    preventScrollResetRef.current = true;
  };

  const value: NavigationContextType = {
    navigationSource,
    setNavigationSource,
    shouldTriggerTransition,
    setShouldTriggerTransition,
    storedScrollPosition: storedScrollPositionRef.current,
    storeScrollPosition,
    restoreScrollPosition,
    preventScrollReset,
  };

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
};
