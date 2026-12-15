import { cn } from "@/lib/utils";

/** A shimmering placeholder bar. Screen readers hear one "Loading" status per region instead. */
export function SkeletonBar({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton block h-3", className)} />;
}

/** Placeholder rows for a table while its data loads. */
export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="border-b border-border/60" aria-hidden>
          <td colSpan={99} className="px-3 py-3.5">
            <div className="flex items-center gap-4">
              <span className="skeleton h-8 w-8 shrink-0 rounded-full" />
              <SkeletonBar className="w-40" />
              <SkeletonBar className="hidden w-28 sm:block" />
              <SkeletonBar className="hidden w-36 md:block" />
              <SkeletonBar className="ml-auto w-16" />
            </div>
          </td>
        </tr>
      ))}
      <tr className="sr-only">
        <td role="status">Loading…</td>
      </tr>
    </>
  );
}

/** Placeholder cards for boards and grids while their data loads. */
export function SkeletonCards({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("space-y-2.5", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} aria-hidden className="glass space-y-3 rounded-xl p-4">
          <SkeletonBar className="w-3/4" />
          <SkeletonBar className="h-2.5 w-1/2" />
          <div className="flex gap-2 pt-1">
            <SkeletonBar className="h-5 w-14 rounded-full" />
            <SkeletonBar className="h-5 w-10 rounded-full" />
          </div>
        </div>
      ))}
      <span role="status" className="sr-only">
        Loading…
      </span>
    </div>
  );
}
