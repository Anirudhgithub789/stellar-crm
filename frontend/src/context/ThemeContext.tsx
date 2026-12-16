import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { applyAppearance, loadAppearance } from "@/lib/appearance";

type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

interface ThemeContextValue {
  /** The theme actually shown. */
  theme: Theme;
  /** What the user picked: light, dark, or follow the operating system. */
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  /** Switch between light and dark (used by the top bar button). */
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
// v2: the espresso redesign is dark by default, so earlier saved choices start fresh once.
const STORAGE_KEY = "crm_theme_v2";

const systemTheme = (): Theme =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>("dark");
  const [system, setSystem] = useState<Theme>("light");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") setPreference(saved);
    setSystem(systemTheme());
    applyAppearance(loadAppearance());

    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onChange = () => setSystem(systemTheme());
    media?.addEventListener?.("change", onChange);
    return () => media?.removeEventListener?.("change", onChange);
  }, []);

  const theme: Theme = preference === "system" ? system : preference;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    // Native scrollbars, inputs and the browser chrome follow the theme too.
    document.documentElement.style.colorScheme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#15120f" : "#efe8e1");
    localStorage.setItem(STORAGE_KEY, preference);
  }, [theme, preference]);

  const toggle = () => setPreference(theme === "dark" ? "light" : "dark");

  return (
    <ThemeContext.Provider value={{ theme, preference, setPreference, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
