"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import type { StoneFinish } from "@/lib/stones";

const listeners = new Set<() => void>();

function readFinish(): StoneFinish {
  if (typeof window === "undefined") return "polished";
  return window.localStorage.getItem("gb-stone-finish") === "earth" ? "earth" : "polished";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setFinish(next: StoneFinish) {
  window.localStorage.setItem("gb-stone-finish", next);
  listeners.forEach((listener) => listener());
}

const FinishContext = createContext<{ finish: StoneFinish; setFinish: (finish: StoneFinish) => void }>({
  finish: "polished",
  setFinish,
});

export function StoneFinishProvider({ children }: { children: ReactNode }) {
  const finish = useSyncExternalStore(subscribe, readFinish, () => "polished" as const);
  return <FinishContext.Provider value={{ finish, setFinish }}>{children}</FinishContext.Provider>;
}

export function useStoneFinish() {
  return useContext(FinishContext);
}

export function StoneFinishToggle({ quiet = false }: { quiet?: boolean }) {
  const { finish, setFinish: choose } = useStoneFinish();
  return (
    <div className={`stone-finish${quiet ? " quiet" : ""}`} role="group" aria-label="Stone finish">
      <button type="button" className={finish === "polished" ? "on" : ""} aria-pressed={finish === "polished"} onClick={() => choose("polished")}>
        Polished
      </button>
      <button type="button" className={finish === "earth" ? "on" : ""} aria-pressed={finish === "earth"} onClick={() => choose("earth")}>
        Earth
      </button>
    </div>
  );
}
