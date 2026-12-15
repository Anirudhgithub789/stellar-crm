import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BrandMark, BrandName } from "@/components/app/BrandMark";
import { PipelinePulse } from "@/components/app/Illustrations";

export const Route = createFileRoute("/auth")({
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand side */}
      <aside className="relative hidden overflow-hidden bg-sidebar text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <BrandName className="text-[19px] text-white" />
        </div>

        <div className="max-w-xl">
          <p className="font-display text-[40px] font-medium leading-[1.08] tracking-[-0.04em] text-balance xl:text-[46px]">
            The sales CRM for every deal, from first call to won.
          </p>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
            Customers, leads, deals, meetings and tasks for your sales team, with every deal moving
            through five stages.
          </p>
          <PipelinePulse className="mt-12 text-white" />
        </div>

        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/45">
          © {new Date().getFullYear()} PulseCRM
        </p>
      </aside>

      {/* Form side */}
      <main className="flex min-h-dvh flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center gap-2.5 lg:hidden">
          <BrandMark />
          <BrandName />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
