/**
 * Light / dark theme. Light shows Dubai in late-afternoon sun; dark shows it at blue hour,
 * with windows, street lights and headlights on. The 3D scene eases `night` toward `target`.
 */
export const theme = { target: 0, night: 0 };

export type Theme = "light" | "dark";
export const THEME_KEY = "alora-theme";

export function applyTheme(t: Theme) {
  document.documentElement.classList.toggle("dark", t === "dark");
  document.documentElement.style.colorScheme = t;
  theme.target = t === "dark" ? 1 : 0;
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {}
}

/** Runs in <head> before first paint so the page never flashes the wrong theme. */
export const themeBootScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";if(t==="dark"){document.documentElement.classList.add("dark");document.documentElement.style.colorScheme="dark"}}catch(e){}})();`;
