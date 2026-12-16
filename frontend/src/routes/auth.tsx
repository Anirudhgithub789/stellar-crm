import { createFileRoute, Outlet } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { BrandMark, BrandName } from "@/components/app/BrandMark";
import { PipelinePulse } from "@/components/app/Illustrations";
import { FluidBackground } from "@/components/app/FluidBackground";
import { SPRING_SOFT } from "@/components/app/motion-presets";

export const Route = createFileRoute("/auth")({
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="relative grid min-h-dvh overflow-hidden lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <FluidBackground intensity="vivid" />
      {/* Keeps the editorial copy legible over the vivid fluid; the form side stays open. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--background)_55%,transparent),color-mix(in_oklab,var(--background)_20%,transparent))] lg:bg-[linear-gradient(90deg,var(--background)_0%,color-mix(in_oklab,var(--background)_70%,transparent)_38%,transparent_70%)]"
      />

      {/* Brand side */}
      <aside className="relative hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <BrandName className="text-[19px]" />
        </div>

        <motion.div
          className="max-w-xl"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_SOFT, delay: 0.1 }}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            Sales CRM · five-stage pipeline
          </p>
          <p className="mt-5 font-display text-[44px] font-medium leading-[1.02] tracking-[-0.045em] text-balance xl:text-[56px]">
            Every deal, from first call to won.
          </p>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            Customers, leads, deals, meetings and tasks for your sales team, with every deal moving
            through five stages.
          </p>
          <PipelinePulse className="mt-12 text-foreground" />
        </motion.div>

        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          © {new Date().getFullYear()} PulseCRM
        </p>
      </aside>

      {/* Form side */}
      <main className="relative flex min-h-dvh flex-col px-4 py-6 sm:px-10 sm:py-8">
        <div className="flex items-center gap-2.5 lg:hidden">
          <BrandMark />
          <BrandName />
        </div>
        <div className="flex flex-1 items-center justify-center py-8">
          <motion.div
            className="glass-strong w-full max-w-[440px] rounded-3xl p-6 sm:p-10"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SPRING_SOFT}
          >
            <Outlet />
          </motion.div>
        </div>
      </main>
    </div>
  );
}
