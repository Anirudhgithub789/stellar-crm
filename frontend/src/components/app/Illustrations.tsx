import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
  Hand-drawn SVG brand visuals for PulseCRM.
  Brand idea: the pulse of the pipeline. One line moves through the five deal stages and
  rises at Won. Drawn in currentColor and the action colour, so they follow theme and accent.
*/

const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won"];

/** The sign-in panel visual: the five deal stages with the pulse line drawn through them. */
export function PipelinePulse({ className }: { className?: string }) {
  const w = 560;
  const h = 300;
  const lane = w / STAGES.length;
  // One point per stage boundary; the line climbs as deals move right.
  const path =
    "M0 238 H46 L62 214 L78 252 L96 230 H158 L174 196 L190 236 L208 206 H270 L286 168 L304 214 L322 178 H382 L398 132 L418 190 L438 140 H494 L512 66 L532 112 L548 84 H560";

  return (
    <svg
      viewBox={`0 0 ${w} ${h + 40}`}
      className={cn("w-full", className)}
      role="img"
      aria-label="A pulse line rising through the five deal stages: New, Qualified, Proposal, Negotiation and Won"
    >
      {/* lanes */}
      {STAGES.map((s, i) => (
        <g key={s}>
          <rect
            x={i * lane + 1}
            y={0}
            width={lane - 2}
            height={h}
            rx={10}
            fill="currentColor"
            opacity={i === STAGES.length - 1 ? 0.07 : 0.035}
          />
          <text
            x={i * lane + 14}
            y={h + 28}
            fill="currentColor"
            opacity={i === STAGES.length - 1 ? 0.95 : 0.55}
            style={{
              font: "500 11px 'JetBrains Mono', ui-monospace, monospace",
              letterSpacing: "0.08em",
            }}
          >
            {s.toUpperCase()}
          </text>
        </g>
      ))}
      {/* fine horizontal guides */}
      {[60, 120, 180, 240].map((y) => (
        <line key={y} x1={0} x2={w} y1={y} y2={y} stroke="currentColor" opacity={0.06} />
      ))}
      {/* the pulse */}
      <path
        d={path}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        className="pulse-draw"
      />
      <circle cx={548} cy={84} r={5} fill="var(--primary)" className="pulse-dot" />
      <circle cx={548} cy={84} r={12} fill="var(--primary)" opacity={0.18} className="pulse-dot" />
      <style>{`
        .pulse-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: pulse-draw 1.4s cubic-bezier(.22,1,.36,1) .2s forwards; }
        .pulse-dot { opacity: 0; animation: pulse-dot .3s ease-out 1.5s forwards; }
        @keyframes pulse-draw { to { stroke-dashoffset: 0; } }
        @keyframes pulse-dot { to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
          .pulse-draw { animation: none; stroke-dashoffset: 0; }
          .pulse-dot { animation: none; opacity: 1; }
        }
      `}</style>
    </svg>
  );
}

type EmptyKind =
  "customers" | "leads" | "deals" | "meetings" | "tasks" | "people" | "activity" | "chart";

/** Small line drawings for empty lists, one per kind of record. */
function EmptyGlyph({ kind }: { kind: EmptyKind }) {
  const stroke = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const accent = { ...stroke, stroke: "var(--primary)" };
  switch (kind) {
    case "customers":
    case "people":
      return (
        <>
          <rect x="10" y="14" width="44" height="34" rx="6" {...stroke} />
          <circle cx="26" cy="28" r="5" {...stroke} />
          <path d="M18 42c1.5-4 4.5-6 8-6s6.5 2 8 6" {...stroke} />
          <path d="M40 26h8M40 32h6" {...stroke} />
          <circle cx="50" cy="16" r="6" {...accent} />
          <path d="M50 13.5v5M47.5 16h5" {...accent} />
        </>
      );
    case "leads":
      return (
        <>
          <path d="M10 14h44l-16 18v14l-12 6V32z" {...stroke} />
          <circle cx="46" cy="44" r="7" {...accent} />
          <path d="M46 41v6M43 44h6" {...accent} />
        </>
      );
    case "deals":
      return (
        <>
          <rect x="8" y="16" width="14" height="32" rx="3" {...stroke} />
          <rect x="25" y="16" width="14" height="32" rx="3" {...stroke} />
          <rect x="42" y="16" width="14" height="32" rx="3" {...accent} />
          <path d="M12 24h6M29 24h6M29 30h4" {...stroke} />
          <path d="M46 26l3 3 5-6" {...accent} />
        </>
      );
    case "meetings":
      return (
        <>
          <rect x="10" y="14" width="44" height="38" rx="6" {...stroke} />
          <path d="M10 24h44M22 10v8M42 10v8" {...stroke} />
          <rect x="34" y="32" width="12" height="10" rx="2" {...accent} />
        </>
      );
    case "tasks":
      return (
        <>
          <rect x="14" y="10" width="36" height="44" rx="5" {...stroke} />
          <path d="M22 24l3 3 5-6M34 24h8M34 36h8" {...stroke} />
          <rect x="21" y="32" width="8" height="8" rx="2" {...accent} />
        </>
      );
    case "activity":
      return (
        <>
          <path d="M8 36h10l5-12 8 22 6-16 4 6h15" {...accent} />
          <path d="M8 50h48" {...stroke} />
        </>
      );
    case "chart":
    default:
      return (
        <>
          <path d="M10 50h44M10 50V12" {...stroke} />
          <rect x="16" y="36" width="7" height="14" rx="1.5" {...stroke} />
          <rect x="28" y="28" width="7" height="22" rx="1.5" {...stroke} />
          <rect x="40" y="20" width="7" height="30" rx="1.5" {...accent} />
        </>
      );
  }
}

/** An empty list or chart: a small drawing, one line saying what is missing, and an optional action. */
export function EmptyState({
  kind,
  title,
  description,
  action,
  className,
  compact,
}: {
  kind: EmptyKind;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2 py-6" : "gap-3 py-12",
        className,
      )}
    >
      <svg
        viewBox="0 0 64 64"
        aria-hidden
        className={cn("text-muted-foreground/70", compact ? "h-10 w-10" : "h-14 w-14")}
      >
        <EmptyGlyph kind={kind} />
      </svg>
      <div>
        <p className="text-sm font-medium">{title}</p>
        {description && (
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
