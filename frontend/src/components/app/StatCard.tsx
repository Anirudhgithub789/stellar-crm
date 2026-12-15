import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

const toneDot: Record<string, string> = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-destructive",
  accent: "bg-chart-5",
};

export function StatCard({
  label,
  value,
  delta,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  delta?: number;
  icon: LucideIcon;
  tone?: "primary" | "success" | "warning" | "destructive" | "accent";
}) {
  const up = (delta ?? 0) >= 0;

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex h-full flex-col gap-5 p-4 sm:p-5">
        <p className="flex items-start gap-2 text-[13px] leading-snug text-muted-foreground">
          <Icon aria-hidden className="mt-px h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{label}</span>
          <span
            aria-hidden
            className={cn("ml-auto mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", toneDot[tone])}
          />
        </p>
        <div className="mt-auto">
          <p className="font-display text-[24px] font-medium sm:text-[28px] leading-none tracking-[-0.03em] tabular-nums">
            {value}
          </p>
          {typeof delta === "number" && (
            <p
              className={cn(
                "mt-2 inline-flex items-center gap-1 text-xs font-medium",
                up ? "text-success" : "text-destructive",
              )}
            >
              {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {up ? "+" : ""}
              {delta}% vs last month
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
