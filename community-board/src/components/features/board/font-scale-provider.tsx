"use client";

import { createContext, useContext, useEffect, useState } from "react";

type FontScale = "normal" | "large";

const STORAGE_KEY = "marine-board-font-scale";

const FontScaleContext = createContext<{
  scale: FontScale;
  setScale: (next: FontScale) => void;
}>({
  scale: "normal",
  setScale: () => {},
});

export function FontScaleProvider({ children }: { children: React.ReactNode }) {
  const [scale, setScaleState] = useState<FontScale>("normal");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "large" || saved === "normal") {
        setScaleState(saved);
        document.documentElement.dataset.fontScale = saved;
      }
    } catch {}
  }, []);

  function setScale(next: FontScale) {
    setScaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.dataset.fontScale = next;
    } catch {}
  }

  return (
    <FontScaleContext.Provider value={{ scale, setScale }}>
      {children}
    </FontScaleContext.Provider>
  );
}

export function useFontScale() {
  return useContext(FontScaleContext);
}

export function FontScaleToggleBar() {
  const { scale, setScale } = useFontScale();

  return (
    <div
      role="group"
      aria-label="글자 크기 조절"
      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-[#FAF9F6] p-1"
    >
      <span className="px-2 text-xs font-bold text-slate-700">글자</span>
      <button
        type="button"
        aria-pressed={scale === "normal"}
        onClick={() => setScale("normal")}
        className={`min-h-[38px] rounded-md px-3 text-sm font-bold transition-colors ${
          scale === "normal"
            ? "bg-navy text-white"
            : "bg-white text-slate-800 hover:bg-slate-100"
        }`}
      >
        보통
      </button>
      <button
        type="button"
        aria-pressed={scale === "large"}
        onClick={() => setScale("large")}
        className={`min-h-[38px] rounded-md px-3 text-base font-bold transition-colors ${
          scale === "large"
            ? "bg-navy text-white"
            : "bg-white text-slate-800 hover:bg-slate-100"
        }`}
      >
        크게
      </button>
    </div>
  );
}
