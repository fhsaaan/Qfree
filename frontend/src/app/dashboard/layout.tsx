"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Cpu,
  Trophy,
  MessageSquareCode,
  Bookmark,
  BarChart3,
  Settings,
  Menu,
  X,
  User,
  LogOut,
  LogIn,
} from "lucide-react";
import { useUserStore } from "@/store/user";
import { useCircuitStore } from "@/store/circuit";
import { getAuthToken } from "@/lib/api";
import { useHasMounted } from "@/lib/use-has-mounted";

type NavItem = {
  id: string;
  label: string;
  path: string;
  Icon: React.ComponentType<{ className?: string }>;
};

const STUDENT_NAV: NavItem[] = [
  { id: "dashboard", label: "Dashboard", path: "/dashboard", Icon: LayoutDashboard },
  { id: "learn", label: "Curriculum", path: "/dashboard/learn", Icon: BookOpen },
  { id: "lab", label: "Circuit Lab", path: "/dashboard/lab", Icon: Cpu },
  { id: "challenges", label: "Challenges", path: "/dashboard/challenges", Icon: Trophy },
  { id: "tutor", label: "AI Tutor", path: "/dashboard/tutor", Icon: MessageSquareCode },
  { id: "saved", label: "Saved circuits", path: "/dashboard/saved", Icon: Bookmark },
];

const INSTRUCTOR_NAV: NavItem[] = [
  { id: "instructor", label: "Instructor Hub", path: "/dashboard/instructor", Icon: BarChart3 },
];

function getInitials(name?: string | null): string | null {
  if (!name) return null;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const mounted = useHasMounted();
  const {
    login,
    role: rawRole,
    user: rawUser,
    logoutUser,
    hydrateFromBackend,
  } = useUserStore();
  const { hydrateCircuitsFromBackend } = useCircuitStore();

  const role = mounted ? rawRole : "student";
  const user = mounted ? rawUser : null;

  useEffect(() => {
    login();
    if (getAuthToken()) {
      void hydrateFromBackend();
      void hydrateCircuitsFromBackend();
    }
  }, [login, hydrateFromBackend, hydrateCircuitsFromBackend]);

  useEffect(() => {
    if (!drawerOpen && !profileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, profileMenuOpen]);

  const navItems = role === "instructor" ? INSTRUCTOR_NAV : STUDENT_NAV;
  const initials = getInitials(user?.displayName);

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logoutUser();
    router.push("/");
  };

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <div className="flex flex-col flex-1 justify-between py-4">
      <nav aria-label="Workspace navigation" className="px-3 flex flex-col gap-1">
        {navItems.map(({ id, label, path, Icon }) => {
          const isActive =
            path === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(path);
          return (
            <Link
              key={id}
              href={path}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[#1A73E8] text-white"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-3 pt-4 border-t border-white/10">
        <Link
          href="/dashboard/settings"
          onClick={onNavigate}
          aria-current={pathname.startsWith("/dashboard/settings") ? "page" : undefined}
          className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            pathname.startsWith("/dashboard/settings")
              ? "bg-[#1A73E8] text-white"
              : "text-slate-300 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Settings</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#E6E9EC] text-[#0D1B2A]">
      {/* Desktop Left Rail (240px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:left-0 bg-[#0D1B2A] text-white z-30">
        <div className="h-16 px-5 flex items-center border-b border-white/10 shrink-0">
          <Link href="/" className="text-xl font-bold tracking-tight text-white">
            qFREE
          </Link>
        </div>
        {renderSidebarLinks()}
      </aside>

      {/* Mobile / Tablet Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0D1B2A]/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="relative w-64 max-w-[80vw] bg-[#0D1B2A] text-white flex flex-col h-full shadow-2xl z-10"
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="text-xl font-bold tracking-tight text-white"
              >
                qFREE
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderSidebarLinks(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#D5DBE1] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#0D1B2A] hover:bg-[#E6E9EC] transition-colors"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-medium text-[#475569] truncate">
              {role === "instructor" ? "Instructor workspace" : "Student workspace"}
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenuOpen((v) => !v)}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label={user ? `Account menu for ${user.displayName}` : "Guest account menu"}
              className="h-9 w-9 rounded-full bg-[#0D1B2A] text-white text-xs font-semibold flex items-center justify-center hover:bg-[#1A73E8] transition-colors"
            >
              {initials ? (
                <span>{initials}</span>
              ) : (
                <User className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {profileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setProfileMenuOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#D5DBE1] shadow-xl z-40 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#E6E9EC]">
                    <p className="text-sm font-semibold text-[#0D1B2A] truncate">
                      {user ? user.displayName : "Guest session"}
                    </p>
                    <p className="text-xs text-[#475569] truncate mt-0.5">
                      {user ? user.email : "Progress saved in this browser"}
                    </p>
                  </div>

                  {user ? (
                    <div className="p-1.5 flex flex-col gap-0.5">
                      <Link
                        href="/dashboard/settings"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#0D1B2A] hover:bg-[#E6E9EC] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                        <span>Account settings</span>
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#B42318] hover:bg-[#FEF2F2] transition-colors w-full text-left"
                      >
                        <LogOut className="w-4 h-4" aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-1.5 flex flex-col gap-0.5">
                      <Link
                        href="/auth/login"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#1A73E8] font-medium hover:bg-[#EBF3FE] transition-colors"
                      >
                        <LogIn className="w-4 h-4" aria-hidden="true" />
                        <span>Sign in to sync progress</span>
                      </Link>
                      <Link
                        href="/auth/register"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#0D1B2A] hover:bg-[#E6E9EC] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                        <span>Create account</span>
                      </Link>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
