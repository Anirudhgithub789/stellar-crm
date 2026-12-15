/**
 * Helpers for values that come back from the API.
 *
 * Older records in the database store statuses in different styles ("ACTIVE", "PROPOSAL_SENT",
 * "Proposal Sent"), so values are matched ignoring case, spaces and underscores.
 */
const squash = (v: unknown) =>
  String(v ?? "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();

export function matchOption<T extends string>(
  value: unknown,
  options: readonly T[],
  fallback: T,
  aliases: Record<string, T> = {},
): T {
  const key = squash(value);
  if (!key) return fallback;
  const direct = options.find((o) => squash(o) === key);
  if (direct) return direct;
  const aliasKey = Object.keys(aliases).find((a) => squash(a) === key);
  return aliasKey ? aliases[aliasKey] : fallback;
}

/** YYYY-MM-DD for a date in the user's own time zone (toISOString would shift it to UTC). */
export function localISODate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parses "YYYY-MM-DD" or "YYYY-MM-DDTHH:mm[:ss]" as local time. */
export function parseLocal(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(value);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
}

export const DATE_FORMATS = ["MMM D, YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The date format picked in Settings → Language & Region (kept in this browser). */
export function dateFormatPreference(): DateFormat {
  if (typeof window === "undefined") return "MMM D, YYYY";
  try {
    const fmt = JSON.parse(localStorage.getItem("crm_preferences") ?? "{}").dateFmt;
    return (DATE_FORMATS as readonly string[]).includes(fmt) ? fmt : "MMM D, YYYY";
  } catch {
    return "MMM D, YYYY";
  }
}

/** A date such as "2026-12-16" (or a date-time) in the user's chosen format. */
export function formatDate(
  value: string | null | undefined,
  format = dateFormatPreference(),
): string {
  const d = parseLocal(value);
  if (!d) return value || "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  switch (format) {
    case "DD/MM/YYYY":
      return `${dd}/${mm}/${yyyy}`;
    case "MM/DD/YYYY":
      return `${mm}/${dd}/${yyyy}`;
    case "YYYY-MM-DD":
      return `${yyyy}-${mm}-${dd}`;
    default:
      return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${yyyy}`;
  }
}

export function formatMoney(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits,
  }).format(Number.isFinite(value) ? value : 0);
}

/**
 * Short relative time: "5m ago", "3h ago", "in 2h", "in 3d".
 * A value with no time of day (e.g. a close date "2026-12-15") is shown as a date,
 * since counting hours from midnight would be misleading.
 */
export function timeAgo(value: string | null | undefined): string {
  const d = parseLocal(value);
  if (!d) return "";
  if (!/T\d{2}:\d{2}/.test(value ?? "")) return formatDate(value);
  const diff = Date.now() - d.getTime();
  const future = diff < 0;
  const min = Math.floor(Math.abs(diff) / 60000);
  const say = (n: number, unit: string) => (future ? `in ${n}${unit}` : `${n}${unit} ago`);
  if (min < 1) return future ? "in a moment" : "just now";
  if (min < 60) return say(min, "m");
  const h = Math.floor(min / 60);
  if (h < 24) return say(h, "h");
  const days = Math.floor(h / 24);
  if (days < 30) return say(days, "d");
  return formatDate(value);
}

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";
