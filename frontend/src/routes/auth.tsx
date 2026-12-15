import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/auth")({
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      {/* Illustration side */}
      <div className="relative hidden overflow-hidden bg-gradient-primary lg:block">
        <div className="absolute inset-0 bg-gradient-hero opacity-70" />
        <div className="absolute -left-24 top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -right-24 bottom-10 h-[28rem] w-[28rem] rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 flex h-full flex-col justify-between p-12 text-primary-foreground">
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 backdrop-blur">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold">PulseCRM</span>
          </div>

          <div>
            <h2 className="font-display text-4xl font-bold leading-tight xl:text-5xl">
              Close more deals with a workspace built for revenue teams.
            </h2>
            <p className="mt-4 max-w-md text-primary-foreground/80">
              Track customers, orchestrate pipelines, and celebrate every win — all from one
              beautifully simple dashboard.
            </p>

            <div className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                { k: "12k+", v: "Deals closed" },
                { k: "98%", v: "Retention" },
                { k: "4.9★", v: "Team rating" },
              ].map((s) => (
                <div key={s.v} className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <p className="font-display text-2xl font-bold">{s.k}</p>
                  <p className="text-xs text-primary-foreground/80">{s.v}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-primary-foreground/70">
            © {new Date().getFullYear()} PulseCRM
          </p>
        </div>
      </div>

      {/* Form side */}
      <div className="flex min-h-screen items-center justify-center bg-background p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
