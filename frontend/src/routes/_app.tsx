import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppSidebar } from "@/components/app/AppSidebar";
import { AppTopbar } from "@/components/app/AppTopbar";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { PageTransition } from "@/components/app/motion";
import { FluidBackground } from "@/components/app/FluidBackground";
import { SPRING } from "@/components/app/motion-presets";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const { isAuthenticated, hydrated } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !isAuthenticated) navigate({ to: "/auth/login" });
  }, [hydrated, isAuthenticated, navigate]);

  // The phone menu closes whenever the page changes.
  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-dvh w-full">
      <FluidBackground intensity="bold" />
      <a
        href="#main"
        className="sr-only z-[200] rounded-md bg-foreground px-4 py-2 text-background focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <div className="hidden lg:block">
        <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      {/* Phone and tablet menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="scrim"
            className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[2px] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
        )}
      </AnimatePresence>
      <motion.div
        id="mobile-menu"
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen || undefined}
        aria-label={mobileOpen ? "Menu" : undefined}
        inert={!mobileOpen}
        initial={false}
        animate={{ x: mobileOpen ? 0 : "-105%" }}
        transition={SPRING}
        className="fixed inset-y-0 left-0 z-50 w-[min(18rem,86vw)] lg:hidden"
      >
        <AppSidebar
          variant="drawer"
          collapsed={false}
          onToggle={() => setMobileOpen(false)}
          onNavigate={() => setMobileOpen(false)}
        />
      </motion.div>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppTopbar menuOpen={mobileOpen} onMenuClick={() => setMobileOpen(true)} />
        <main id="main" tabIndex={-1} className="main-veil relative isolate flex-1 outline-none">
          <div className="mx-auto w-full max-w-[1320px] px-4 py-6 md:px-8 md:py-8">
            <PageTransition id={pathname}>
              <Outlet />
            </PageTransition>
          </div>
        </main>
      </div>
    </div>
  );
}
