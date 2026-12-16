import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Handshake,
  Briefcase,
  CalendarClock,
  ListChecks,
  BarChart3,
  Settings as SettingsIcon,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { SPRING } from "./motion-presets";
import { useAuth } from "@/context/AuthContext";
import { initials } from "@/lib/normalize";
import { BrandMark, BrandName } from "./BrandMark";

const GROUPS = [
  {
    label: "Sell",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/customers", label: "Customers", icon: Users },
      { to: "/leads", label: "Leads", icon: UserPlus },
      { to: "/deals", label: "Deals", icon: Handshake },
    ],
  },
  {
    label: "Plan",
    items: [
      { to: "/meetings", label: "Meetings", icon: CalendarClock },
      { to: "/tasks", label: "Tasks", icon: ListChecks },
    ],
  },
  {
    label: "Team",
    items: [
      { to: "/employees", label: "Employees", icon: Briefcase },
      { to: "/reports", label: "Reports", icon: BarChart3 },
    ],
  },
] as const;

export function AppSidebar({
  collapsed,
  onToggle,
  variant = "rail",
  onNavigate,
}: {
  collapsed: boolean;
  onToggle: () => void;
  /** "rail" is the desktop sidebar; "drawer" is the phone and tablet menu. */
  variant?: "rail" | "drawer";
  onNavigate?: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const drawer = variant === "drawer";

  const itemClass = (active: boolean) =>
    cn(
      "group relative flex min-h-10 items-center gap-3 rounded-full px-3 text-[14px] transition-colors",
      drawer && "min-h-11",
      active
        ? "text-sidebar-accent-foreground"
        : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
      collapsed && "justify-center px-0",
    );

  return (
    <aside
      aria-label="Main navigation"
      className={cn(
        "sticky top-0 z-30 flex h-dvh shrink-0 flex-col border-r border-sidebar-border text-sidebar-foreground transition-[width] duration-200",
        // The phone drawer covers the page, so it is solid; the rail sits beside it and stays frosted.
        drawer
          ? "w-full bg-[var(--glass-solid)] shadow-[var(--glass-shadow-lift)]"
          : cn("glass-bar", collapsed ? "w-[72px]" : "w-60"),
      )}
    >
      <div className={cn("flex h-16 items-center gap-2 px-4", collapsed && "justify-center px-0")}>
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2.5 rounded-md"
          aria-label="PulseCRM dashboard"
        >
          <BrandMark />
          {!collapsed && <BrandName className="truncate text-sidebar-accent-foreground" />}
        </Link>
        {drawer ? (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Close menu"
            className="ml-auto grid h-11 w-11 place-items-center rounded-md text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggle}
              aria-label="Collapse sidebar"
              aria-expanded={!collapsed}
              className="ml-auto grid h-9 w-9 place-items-center rounded-md text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {!drawer && collapsed && (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Expand sidebar"
          aria-expanded={false}
          className="mx-auto mb-2 grid h-9 w-9 place-items-center rounded-md text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      )}

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {GROUPS.map((group) => (
          <div key={group.label} className="mt-4 first:mt-1">
            {collapsed ? (
              <div className="mx-3 mb-2 h-px bg-sidebar-border" aria-hidden />
            ) : (
              <p className="mb-1.5 px-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-sidebar-muted">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.to || pathname.startsWith(item.to + "/");
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      title={collapsed ? item.label : undefined}
                      className={itemClass(active)}
                    >
                      {active && <ActivePill id={`${variant}-nav`} dot={!collapsed} />}
                      <Icon
                        className={cn(
                          "relative h-[18px] w-[18px] shrink-0",
                          active
                            ? "text-sidebar-accent-foreground"
                            : "text-sidebar-muted group-hover:text-sidebar-accent-foreground",
                        )}
                        strokeWidth={1.75}
                      />
                      {!collapsed && <span className="relative truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-sidebar-border p-3">
        <Link
          to="/settings"
          onClick={onNavigate}
          aria-current={pathname.startsWith("/settings") ? "page" : undefined}
          aria-label={collapsed ? "Settings" : undefined}
          title={collapsed ? "Settings" : undefined}
          className={itemClass(pathname.startsWith("/settings"))}
        >
          {pathname.startsWith("/settings") && (
            <ActivePill id={`${variant}-nav`} dot={!collapsed} />
          )}
          <SettingsIcon
            className="relative h-[18px] w-[18px] shrink-0 text-sidebar-muted group-hover:text-sidebar-accent-foreground"
            strokeWidth={1.75}
          />
          {!collapsed && <span className="relative">Settings</span>}
        </Link>

        <div
          className={cn(
            "flex items-center gap-2.5 rounded-md px-2 py-2",
            collapsed && "flex-col px-0",
          )}
        >
          <span
            aria-hidden
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-foreground text-[11px] font-medium text-background"
          >
            {initials(user?.name ?? "U")}
          </span>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-sidebar-accent-foreground">
                {user?.name ?? "Guest"}
              </p>
              <p className="truncate text-[12px] text-sidebar-muted">{user?.role}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              logout();
              navigate({ to: "/auth/login" });
            }}
            aria-label="Log out"
            title="Log out"
            className={cn(
              "grid shrink-0 place-items-center rounded-md text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              drawer ? "h-11 w-11" : "h-9 w-9",
            )}
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

/** The active item's background and accent bar; it glides to the next item on navigation. */
function ActivePill({ id, dot }: { id: string; dot: boolean }) {
  return (
    <motion.span
      layoutId={id}
      aria-hidden
      transition={SPRING}
      className={cn(
        "absolute inset-0 rounded-full bg-sidebar-accent shadow-[inset_0_1px_0_var(--glass-highlight),0_0_0_1px_var(--sidebar-border)]",
        dot &&
          "after:absolute after:right-3 after:top-1/2 after:h-1.5 after:w-1.5 after:-translate-y-1/2 after:rounded-full after:bg-sidebar-primary after:shadow-[0_0_10px_var(--primary-glow)]",
      )}
    />
  );
}
