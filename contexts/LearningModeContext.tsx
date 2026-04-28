"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

export type LearningSubMode = "repeat" | "memorize" | "test" | null;

export interface LearningModeState {
  mode: "read" | "learning";
  subMode: LearningSubMode;
  slowMode: boolean;
}

const defaultState: LearningModeState = {
  mode: "read",
  subMode: null,
  slowMode: false,
};

const LearningModeContext = createContext<{
  state: LearningModeState;
  setMode: (mode: "read" | "learning") => void;
  setSubMode: (sub: LearningSubMode) => void;
  setSlowMode: (slow: boolean) => void;
}>({
  state: defaultState,
  setMode: () => {},
  setSubMode: () => {},
  setSlowMode: () => {},
});

export function LearningModeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LearningModeState>(defaultState);

  const setMode = useCallback((mode: "read" | "learning") => {
    setState((s) => ({
      ...s,
      mode,
      subMode: mode === "learning" ? s.subMode : null,
      slowMode: mode === "learning" ? s.slowMode : false,
    }));
  }, []);

  const setSubMode = useCallback((subMode: LearningSubMode) => {
    setState((s) => ({ ...s, subMode }));
  }, []);

  const setSlowMode = useCallback((slowMode: boolean) => {
    setState((s) => ({ ...s, slowMode }));
  }, []);

  return (
    <LearningModeContext.Provider
      value={{ state, setMode, setSubMode, setSlowMode }}
    >
      {children}
    </LearningModeContext.Provider>
  );
}

export function useLearningMode() {
  const ctx = useContext(LearningModeContext);
  return ctx ?? {
    state: { mode: "read" as const, subMode: null, slowMode: false },
    setMode: () => {},
    setSubMode: () => {},
    setSlowMode: () => {},
  };
}
