// Accent colour and density chosen in Settings → Appearance.
// Stored with the other preferences in localStorage and applied as attributes on <html>,
// which the rules at the end of styles.css react to.

export const PREFS_KEY = "crm_preferences";

export type Accent = "blue" | "violet" | "emerald" | "rose" | "amber";
export type Density = "comfortable" | "compact";

export interface Appearance {
  accent?: Accent;
  density?: Density;
}

export function loadAppearance(): Appearance {
  if (typeof window === "undefined") return {};
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    return { accent: prefs.accent, density: prefs.density };
  } catch {
    return {};
  }
}

export function applyAppearance({ accent, density }: Appearance) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (accent && accent !== "blue") root.dataset.accent = accent;
  else delete root.dataset.accent;
  if (density === "compact") root.dataset.density = "compact";
  else delete root.dataset.density;
}
