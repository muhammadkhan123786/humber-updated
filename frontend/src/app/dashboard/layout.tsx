"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronRight,
  Menu,
  Zap,
  LogOut,
  X,
  Search,
} from "lucide-react";
import { getRoleBaseNavBarLinks } from "@/lib/UtilsFns";
import { Button } from "@/components/form/CustomButton";
import { useCurrencyStore } from "@/stores/currency.store";
import RiderLiveLocationShare from "@/components/rider/RiderLiveLocationShare";

interface NavItem {
  _id: string;
  label: string;
  href: string;
  icon?: any;
  roleId?: number[];
  subItems?: NavItem[];
}

interface LayoutProps {
  children: React.ReactNode;
  onLogout?: () => void;
}

function normalizePath(path: string) {
  if (!path || path === "#") return "";
  const bare = path.split("?")[0].split("#")[0];
  if (bare.length > 1 && bare.endsWith("/")) return bare.slice(0, -1);
  return bare;
}

/**
 * One active leaf only among siblings.
 * Prefer exact href; otherwise the longest prefix match (so parent routes
 * like /inventory-dashboard do not stay lit on /inventory-dashboard/product-catalog).
 */
function resolveActiveHref(pathname: string, items: NavItem[]): string | null {
  const path = normalizePath(pathname);
  if (!path) return null;

  const candidates = items
    .map((item) => normalizePath(item.href))
    .filter((href) => href && href !== "#");

  const exact = candidates.find((href) => href === path);
  if (exact) return exact;

  // Bare dashboard home must never prefix-match child routes.
  const prefixMatches = candidates
    .filter(
      (href) => href !== "/dashboard" && path.startsWith(`${href}/`),
    )
    .sort((a, b) => b.length - a.length);

  return prefixMatches[0] ?? null;
}

function itemMatchesQuery(item: NavItem, q: string) {
  const haystack = `${item.label} ${item.href}`.toLowerCase();
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

function filterNavItems(items: NavItem[], query: string): NavItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;

  return items
    .map((item) => {
      const parentMatch = itemMatchesQuery(item, q);
      const filteredSubs =
        item.subItems?.filter((sub) => itemMatchesQuery(sub, q)) ?? [];

      if (parentMatch && item.subItems?.length) {
        // Parent matched: keep full section so users can browse children.
        return item;
      }
      if (parentMatch) return item;
      if (filteredSubs.length) return { ...item, subItems: filteredSubs };
      return null;
    })
    .filter(Boolean) as NavItem[];
}

function findActiveParentId(items: NavItem[], pathname: string): string | null {
  const path = normalizePath(pathname);
  for (const item of items) {
    if (item.subItems?.length) {
      if (resolveActiveHref(path, item.subItems)) return item._id;
    } else if (normalizePath(item.href) === path) {
      return item._id;
    }
  }
  return null;
}

export default function Layout({ children, onLogout }: LayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [roleId, setRoleId] = useState<number | null>(null);
  const [today, setToday] = useState("");
  const [userLabel, setUserLabel] = useState("Admin");
  const [userEmail, setUserEmail] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuSearch, setMenuSearch] = useState("");
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>(
    {},
  );

  const fetchCurrency = useCurrencyStore((s: any) => s.fetchCurrency);

  useEffect(() => {
    fetchCurrency();
  }, [fetchCurrency]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/auth/signIn");
      return;
    }
    setIsAuthenticated(true);
    setIsCheckingAuth(false);

    try {
      const raw = localStorage.getItem("user");
      if (raw) {
        const user = JSON.parse(raw);
        setUserLabel(user.fullName || user.email || "Admin");
        setUserEmail(user.email || "");
      }
    } catch {
      /* ignore */
    }
  }, [router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const storedRoleId = localStorage.getItem("roleId");
    if (storedRoleId) setRoleId(Number(storedRoleId));
  }, [isAuthenticated]);

  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date()),
    );
  }, []);

  const navBarLinks = useMemo<NavItem[]>(() => {
    if (!roleId) return [];
    return getRoleBaseNavBarLinks(roleId);
  }, [roleId]);

  const filteredLinks = useMemo(
    () => filterNavItems(navBarLinks, menuSearch),
    [navBarLinks, menuSearch],
  );

  const isMenuSearching = menuSearch.trim().length > 0;

  // Accordion: while searching open only matches; otherwise only the active section.
  useEffect(() => {
    if (!navBarLinks.length) return;

    const next: Record<string, boolean> = {};

    if (isMenuSearching) {
      filteredLinks.forEach((item) => {
        if (item.subItems?.length) next[item._id] = true;
      });
    } else {
      const activeParentId = findActiveParentId(navBarLinks, pathname);
      if (activeParentId) next[activeParentId] = true;
    }

    setExpandedMenus(next);
  }, [pathname, navBarLinks, isMenuSearching, filteredLinks]);

  const handleLogout = () => {
    if (onLogout) onLogout();
    else {
      localStorage.clear();
      router.push("/auth/signIn");
    }
  };

  const toggleMenu = (id: string) => {
    setExpandedMenus((prev) => {
      const opening = !prev[id];
      if (!opening) return { ...prev, [id]: false };
      // Accordion on manual open: close other sections.
      const next: Record<string, boolean> = {};
      next[id] = true;
      return next;
    });
  };

  if (isCheckingAuth || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="mx-auto h-11 w-11 animate-spin rounded-full border-2 border-slate-200 border-t-[#4F39F6]" />
          <p className="mt-4 text-sm text-slate-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  const renderLeaf = (
    item: NavItem,
    isMobile: boolean,
    activeHref: string | null,
  ) => {
    const Icon = item.icon;
    const active =
      Boolean(activeHref) && normalizePath(item.href) === activeHref;

    return (
      <Link
        key={item._id}
        href={item.href}
        title={item.label}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          if (menuSearch) setMenuSearch("");
          if (isMobile) setSidebarOpen(false);
        }}
        className={[
          "group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm transition-all duration-200 outline-none",
          active
            ? "bg-linear-to-r from-[#4F39F6] to-[#9810FA] text-white shadow-md shadow-[#4F39F6]/25"
            : "text-slate-600 hover:bg-slate-100/90 hover:text-slate-900",
        ].join(" ")}
      >
        {active ? (
          <span
            className="absolute top-1/2 left-0 h-6 w-1 -translate-y-1/2 rounded-r-full bg-white/90"
            aria-hidden
          />
        ) : null}
        <span
          className={[
            "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
            active
              ? "bg-white/20 text-white"
              : "bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-[#4F39F6] group-hover:shadow-sm",
          ].join(" ")}
        >
          {Icon ? <Icon className="h-4 w-4" /> : null}
        </span>
        <span
          className={[
            "relative z-10 min-w-0 flex-1 leading-snug",
            active ? "font-semibold" : "font-medium",
          ].join(" ")}
        >
          {item.label}
        </span>
      </Link>
    );
  };

  const topLevelActiveHref = resolveActiveHref(pathname, filteredLinks);

  const renderNavItem = (item: NavItem, isMobile = false) => {
    const Icon = item.icon;
    const hasSubItems = Boolean(item.subItems?.length);
    const isOpen = Boolean(expandedMenus[item._id]);
    const sectionActiveHref = item.subItems?.length
      ? resolveActiveHref(pathname, item.subItems)
      : null;
    const sectionActive = Boolean(sectionActiveHref);

    if (!hasSubItems) {
      return (
        <div key={item._id} className="mb-0.5">
          {renderLeaf(item, isMobile, topLevelActiveHref)}
        </div>
      );
    }

    return (
      <div key={item._id}>
        <button
          type="button"
          onClick={() => toggleMenu(item._id)}
          title={item.label}
          className="group flex w-full items-center gap-2 rounded-xl bg-slate-100/60 px-2.5 py-2 text-left transition hover:bg-slate-100"
        >
          <span
            className={[
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
              isOpen || sectionActive
                ? "bg-[#4F39F6] text-white shadow-sm shadow-[#4F39F6]/30"
                : "bg-white text-slate-500 ring-1 ring-slate-200/90 group-hover:text-[#4F39F6]",
            ].join(" ")}
          >
            {Icon ? <Icon className="h-4 w-4" /> : null}
          </span>
          <span className="min-w-0 flex-1 whitespace-normal break-words text-[11px] font-bold uppercase leading-snug tracking-wider text-slate-800">
            {item.label}
          </span>
          <ChevronRight
            className={[
              "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200",
              isOpen ? "rotate-90 text-[#4F39F6]" : "",
            ].join(" ")}
            aria-hidden
          />
        </button>

        <AnimatePresence initial={false}>
          {isOpen ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="ml-6 mr-1.5 space-y-0.5 border-l border-slate-200/90 pb-2 pl-2">
                {item.subItems?.map((sub) =>
                  renderLeaf(sub, isMobile, sectionActiveHref),
                )}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    );
  };

  const sidebarInner = (isMobile = false) => (
    <>
      <div className="flex h-[68px] shrink-0 items-center justify-between border-b border-slate-200/80 px-4">
        <Link
          href="/dashboard"
          className="group flex min-w-0 items-center gap-3"
          onClick={() => isMobile && setSidebarOpen(false)}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-[#4F39F6] to-[#9810FA] text-white shadow-md shadow-[#4F39F6]/25">
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-slate-900">
              Humber Mobility
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#4F39F6]/80">
              Service &amp; Repair
            </p>
          </div>
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="shrink-0 px-3 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={menuSearch}
            onChange={(e) => setMenuSearch(e.target.value)}
            placeholder="Search menu…"
            aria-label="Search sidebar menu"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-[#4F39F6]"
          />
          {menuSearch ? (
            <button
              type="button"
              onClick={() => setMenuSearch("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Clear menu search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        {isMenuSearching ? (
          <p className="mt-2 px-0.5 text-[11px] font-medium text-slate-500">
            {filteredLinks.length === 0
              ? "No matches in sidebar"
              : `${filteredLinks.length} match${filteredLinks.length === 1 ? "" : "es"} — non-matches hidden`}
          </p>
        ) : null}
      </div>

      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        <p className="px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Main
        </p>

        {filteredLinks.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-slate-400">
            No menu items match your search.
          </p>
        ) : (
          filteredLinks.map((item) => renderNavItem(item, isMobile))
        )}
      </nav>

      <div className="shrink-0 border-t border-slate-200/80 p-3">
        <div className="mb-2 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#4F39F6] to-[#9810FA] text-xs font-bold text-white">
            {(userLabel[0] || "A").toUpperCase()}
          </div>
          <div className="min-w-0" title={userEmail || undefined}>
            <p className="truncate text-xs font-semibold text-slate-800">
              {userLabel}
            </p>
            {userEmail ? (
              <p className="truncate text-[10px] text-slate-500">{userEmail}</p>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="relative flex min-h-screen bg-slate-100">
      <RiderLiveLocationShare />
      {sidebarOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] lg:hidden"
          aria-label="Close sidebar overlay"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Mobile drawer */}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-[min(24rem,90vw)] flex-col border-r border-slate-200 bg-white shadow-2xl shadow-slate-900/10 transition-transform duration-300 ease-out lg:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        {sidebarInner(true)}
      </aside>

      {/* Desktop — slightly wider than HR SaaS default */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-96 flex-col border-r border-slate-200 bg-white lg:flex">
        {sidebarInner(false)}
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col lg:pl-96">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu />
          </Button>
          <div className="min-w-0">
            <p className="truncate text-sm font-black tracking-tight text-slate-900">
              Humber Mobility
            </p>
            <p className="truncate text-[10px] font-semibold text-slate-500">
              Service &amp; Repair System
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="hidden text-sm font-medium text-slate-600 sm:inline">
              {today}
            </span>
          </div>
        </header>
        <main className="p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
