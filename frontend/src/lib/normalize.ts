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

export function formatMoney(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits,
  }).format(Number.isFinite(value) ? value : 0);
}

/** Short relative time such as "5m ago", "3h ago", "2d ago". */
export function timeAgo(value: string | null | undefined): string {
  const d = parseLocal(value);
  if (!d) return "";
  const diff = Math.max(0, Date.now() - d.getTime());
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";
