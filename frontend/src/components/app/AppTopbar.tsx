import { Moon, Search, Sun, LogOut, User as UserIcon, Menu } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { initials } from "@/lib/normalize";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BrandMark } from "./BrandMark";

export function AppTopbar({
  onMenuClick,
  menuOpen,
}: {
  onMenuClick: () => void;
  menuOpen: boolean;
}) {
  const { theme, toggle } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-background/95 px-3 supports-[backdrop-filter]:bg-background/80 supports-[backdrop-filter]:backdrop-blur md:px-8">
      <Button
        variant="ghost"
        size="icon"
        className="h-11 w-11 lg:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
        aria-expanded={menuOpen}
        aria-controls="mobile-menu"
      >
        <Menu className="h-5 w-5" />
      </Button>
      <Link to="/dashboard" className="rounded-md lg:hidden" aria-label="PulseCRM dashboard">
        <BrandMark className="h-8 w-8" />
      </Link>

      <form
        role="search"
        className="relative hidden w-full max-w-md md:block"
        onSubmit={(e) => {
          e.preventDefault();
          const q = search.trim();
          navigate({ to: "/customers", search: q ? { q } : {} });
        }}
      >
        <label htmlFor="global-search" className="sr-only">
          Search customers
        </label>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id="global-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers…"
          autoComplete="off"
          spellCheck={false}
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-14 text-sm placeholder:text-muted-foreground hover:border-input focus-visible:border-ring"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1.5 font-mono text-[10.5px] text-muted-foreground lg:block">
          Enter
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 md:hidden"
          aria-label="Search customers"
          onClick={() => navigate({ to: "/customers" })}
        >
          <Search className="h-5 w-5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11"
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={toggle}
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="ml-1 flex h-11 items-center gap-2.5 rounded-md px-1.5 transition-colors hover:bg-muted sm:pr-3"
              aria-label={`Account menu for ${user?.name ?? "guest"}`}
            >
              <span
                aria-hidden
                className="grid h-8 w-8 place-items-center rounded-full bg-foreground text-[11px] font-medium text-background"
              >
                {initials(user?.name ?? "U")}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block max-w-40 truncate text-sm font-medium leading-tight">
                  {user?.name ?? "Guest"}
                </span>
                <span className="block max-w-40 truncate text-xs text-muted-foreground">
                  {user?.role ?? "—"}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
              {user?.email ?? "Not signed in"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate({ to: "/settings" })}>
              <UserIcon className="mr-2 h-4 w-4" /> Profile and settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                logout();
                navigate({ to: "/auth/login" });
              }}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="mr-2 h-4 w-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
