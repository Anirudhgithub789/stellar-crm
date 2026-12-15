import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";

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
  const toneMap: Record<string, string> = {
    primary: "from-primary/15 to-primary/5 text-primary",
    success: "from-success/15 to-success/5 text-success",
    warning: "from-warning/20 to-warning/5 text-warning",
    destructive: "from-destructive/15 to-destructive/5 text-destructive",
    accent: "from-chart-5/15 to-chart-5/5 text-chart-5",
  };
  const up = (delta ?? 0) >= 0;

  return (
    <Card className="group overflow-hidden border-border/60 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-glow">
      <CardContent className="flex items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">{value}</p>
          {typeof delta === "number" && (
            <p
              className={cn(
                "mt-1 inline-flex items-center gap-1 text-xs font-semibold",
                up ? "text-success" : "text-destructive",
              )}
            >
              {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {up ? "+" : ""}
              {delta}% vs last month
            </p>
          )}
        </div>
        <div
          className={cn(
            "grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br transition-transform group-hover:scale-110",
            toneMap[tone],
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
      </CardContent>
    </Card>
  );
}
