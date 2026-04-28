"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import type { ReciterId } from "@/lib/audio/quran-audio";

const DEFAULT_RECITER: ReciterId = "Alafasy_128kbps";

const ReciterContext = createContext<{
  reciter: ReciterId;
  setReciter: (r: ReciterId) => void;
}>({
  reciter: DEFAULT_RECITER,
  setReciter: () => {},
});

export function ReciterProvider({ children }: { children: ReactNode }) {
  const [reciter, setReciterState] = useState<ReciterId>(DEFAULT_RECITER);

  const setReciter = useCallback((r: ReciterId) => {
    setReciterState(r);
  }, []);

  return (
    <ReciterContext.Provider value={{ reciter, setReciter }}>
      {children}
    </ReciterContext.Provider>
  );
}

export function useReciter() {
  const ctx = useContext(ReciterContext);
  return (
    ctx ?? {
      reciter: DEFAULT_RECITER as ReciterId,
      setReciter: () => {},
    }
  );
}
