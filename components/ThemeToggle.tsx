"use client";

import { useEffect, useState } from "react";
import { applyTheme, theme, type Theme } from "@/lib/theme";

/** Sun / moon switch: day over the Creek, or the city lit up at blue hour. */
export default function ThemeToggle() {
  const [t, setT] = useState<Theme>("light");

  useEffect(() => {
    const dark = document.documentElement.classList.contains("dark");
    setT(dark ? "dark" : "light");
    // start the scene in the right light, without easing in from day
    theme.target = theme.night = dark ? 1 : 0;
  }, []);

  const next: Theme = t === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(next);
        setT(next);
      }}
      aria-label={next === "dark" ? "Switch to night view" : "Switch to day view"}
      title={next === "dark" ? "Night view" : "Day view"}
      className="grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-sand/30 text-ink transition hover:border-ink/40"
    >
      {t === "dark" ? (
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
      )}
    </button>
  );
}
