import { cn } from "@/lib/utils";

/**
 * The PulseCRM mark: a pulse line rising through a rounded square.
 * Drawn in currentColor on the action colour, so it follows the accent setting.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-[62%] w-[62%]">
        <path
          d="M2.5 13.5h4l2.2-5 3.6 10 2.6-7.2 1.6 2.2h5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function BrandName({ className }: { className?: string }) {
  return (
    <span className={cn("font-display text-[17px] font-medium tracking-[-0.03em]", className)}>
      PulseCRM
    </span>
  );
}
