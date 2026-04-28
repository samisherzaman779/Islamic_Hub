"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";

export type TranslationLanguage = "urdu" | "english";

const STORAGE_KEY = "translation-language";

interface TranslationContextValue {
  language: TranslationLanguage;
  setLanguage: (lang: TranslationLanguage) => void;
}

const TranslationContext = createContext<TranslationContextValue | null>(null);

function getStoredLanguage(): TranslationLanguage {
  if (typeof window === "undefined") return "urdu";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "urdu" || stored === "english") return stored;
  return "urdu";
}

export function TranslationProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<TranslationLanguage>("urdu");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setLanguageState(getStoredLanguage());
    setMounted(true);
  }, []);

  const setLanguage = useCallback((lang: TranslationLanguage) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, lang);
    }
  }, []);

  const value: TranslationContextValue = {
    language: mounted ? language : "urdu",
    setLanguage,
  };

  return (
    <TranslationContext.Provider value={value}>
      {children}
    </TranslationContext.Provider>
  );
}

export function useTranslationLanguage() {
  const ctx = useContext(TranslationContext);
  if (!ctx) {
    throw new Error("useTranslationLanguage must be used within TranslationProvider");
  }
  return ctx;
}
