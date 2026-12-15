// Accent colour and density chosen in Settings → Appearance.
// Stored with the other preferences in localStorage and applied as attributes on <html>,
// which the rules at the end of styles.css react to.

export const PREFS_KEY = "crm_preferences";

export type Accent = "magenta" | "blue" | "teal" | "emerald" | "amber";
export const ACCENTS: Accent[] = ["magenta", "blue", "teal", "emerald", "amber"];
export type Density = "comfortable" | "compact";

export interface Appearance {
  accent?: Accent;
  density?: Density;
}

export function loadAppearance(): Appearance {
  if (typeof window === "undefined") return {};
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    // Accents that no longer exist (violet, rose) fall back to the default.
    const accent = ACCENTS.includes(prefs.accent) ? prefs.accent : undefined;
    return { accent, density: prefs.density };
  } catch {
    return {};
  }
}

export function applyAppearance({ accent, density }: Appearance) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (accent && accent !== "magenta" && ACCENTS.includes(accent)) root.dataset.accent = accent;
  else delete root.dataset.accent;
  if (density === "compact") root.dataset.density = "compact";
  else delete root.dataset.density;
}
