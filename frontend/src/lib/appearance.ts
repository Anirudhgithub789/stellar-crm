// Accent colour and density chosen in Settings → Appearance.
// Stored with the other preferences in localStorage and applied as attributes on <html>,
// which the rules at the end of styles.css react to.

export const PREFS_KEY = "crm_preferences";

export type Accent = "sunset" | "terracotta" | "blue" | "teal" | "emerald";
export const ACCENTS: Accent[] = ["sunset", "terracotta", "blue", "teal", "emerald"];
export type Density = "comfortable" | "compact";
export type BackgroundMotion = "on" | "off";

export interface Appearance {
  accent?: Accent;
  density?: Density;
  /** The animated fluid background; "off" freezes it to a still frame. */
  backgroundMotion?: BackgroundMotion;
}

export function loadAppearance(): Appearance {
  if (typeof window === "undefined") return {};
  try {
    const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
    // Accents that no longer exist (violet, rose, magenta, amber) fall back to the default.
    const accent = ACCENTS.includes(prefs.accent) ? prefs.accent : undefined;
    return { accent, density: prefs.density, backgroundMotion: prefs.backgroundMotion };
  } catch {
    return {};
  }
}

export function applyAppearance({ accent, density, backgroundMotion }: Appearance) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (accent && accent !== "sunset" && ACCENTS.includes(accent)) root.dataset.accent = accent;
  else delete root.dataset.accent;
  if (density === "compact") root.dataset.density = "compact";
  else delete root.dataset.density;
  if (backgroundMotion === "off") root.dataset.bgMotion = "off";
  else delete root.dataset.bgMotion;
}
