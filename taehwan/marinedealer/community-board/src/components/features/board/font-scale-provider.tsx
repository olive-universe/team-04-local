"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type FontScale = "normal" | "large" | "xlarge";

interface FontScaleContextValue {
  scale: FontScale;
  setScale: (next: FontScale) => void;
  isLarge: boolean;
}

const FontScaleContext = createContext<FontScaleContextValue>({
  scale: "normal",
  setScale: () => {},
  isLarge: false,
});

const SCALE_PX: Record<FontScale, string> = {
  normal: "16px",
  large: "18.5px",
  xlarge: "21px",
};

export function FontScaleProvider({ children }: { children: React.ReactNode }) {
  const [scale, setScaleState] = useState<FontScale>("normal");

  const applyScale = (next: FontScale) => {
    setScaleState(next);
    if (typeof document !== "undefined") {
      document.documentElement.style.fontSize = SCALE_PX[next] ?? "16px";
      document.documentElement.dataset.fontScale = next;
    }
    try {
      window.localStorage.setItem("marine-font-scale", next);
    } catch {}
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("marine-font-scale") as FontScale | null;
      if (saved && SCALE_PX[saved]) {
        applyScale(saved);
      }
    } catch {}
  }, []);

  return (
    <FontScaleContext.Provider
      value={{
        scale,
        setScale: applyScale,
        isLarge: scale !== "normal",
      }}
    >
      {children}
    </FontScaleContext.Provider>
  );
}

export function useFontScale() {
  return useContext(FontScaleContext);
}

export function FontScaleToggleBar() {
  const { scale, setScale } = useFontScale();

  const options: { key: FontScale; label: string }[] = [
    { key: "normal", label: "보통" },
    { key: "large", label: "크게" },
    { key: "xlarge", label: "최대" },
  ];

  return (
    <div
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs"
      role="group"
      aria-label="글씨 크기 조절"
    >
      <span className="px-1.5 font-medium text-slate-500">글씨</span>
      {options.map((opt) => {
        const active = scale === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => setScale(opt.key)}
            aria-pressed={active}
            className={`rounded-md px-2 py-1 font-semibold transition-colors duration-75 ${
              active
                ? "bg-sky-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-white hover:text-slate-900"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
