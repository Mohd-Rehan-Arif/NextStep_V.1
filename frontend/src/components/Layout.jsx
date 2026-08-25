import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, Navigate, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Target, GitBranch, ListChecks, Library, MessageSquareText,
  TrendingUp, Compass, LogOut, Menu, X,
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { GoalContext } from "../context/GoalContext";
import Loader from "./common/Loader";

const NAV = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/goal", label: "My Goal", Icon: Target },
  { to: "/roadmap", label: "Roadmap", Icon: GitBranch },
  { to: "/tasks", label: "Today's Tasks", Icon: ListChecks },
  { to: "/resources", label: "Resources", Icon: Library },
  { to: "/coach", label: "AI Coach", Icon: MessageSquareText },
  { to: "/progress", label: "Progress", Icon: TrendingUp },
];

function NavItems({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1" data-testid="sidebar-nav">
      {NAV.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          data-testid={`nav-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 ${
              isActive ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`
          }
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(undefined); // undefined = loading
  const [mobileOpen, setMobileOpen] = useState(false);

  const refresh = useCallback(async () => {
    const res = await api.get("/goals/active");
    setSummary(res.data);
    return res.data;
  }, []);

  useEffect(() => {
    refresh().catch(() => setSummary({ goal: null }));
  }, [refresh]);

  const ctxValue = useMemo(() => ({ summary, setSummary, refresh, goalId: summary?.goal?.id }), [summary, refresh]);

  if (summary === undefined) return <Loader label="Loading your plan…" />;
  if (!summary.goal) return <Navigate to="/onboarding" replace />;

  return (
    <GoalContext.Provider value={ctxValue}>
      <div className="min-h-screen bg-[#FAFAF9]">
        {/* Sidebar (desktop) */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2 px-2" data-testid="brand-home">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
              <Compass className="h-4 w-4 text-white" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-semibold text-slate-900">NextStep</span>
          </button>

          <div className="mt-7 flex-1">
            <NavItems />
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="flex items-center gap-3 px-2">
              {user?.picture ? (
                <img src={user.picture} alt="" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                  {(user?.name || "U").charAt(0)}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{user?.name || "You"}</p>
                <p className="truncate text-xs text-slate-400">{user?.email}</p>
              </div>
              <button onClick={logout} className="text-slate-400 hover:text-slate-700" aria-label="Sign out" data-testid="logout-btn">
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile top bar */}
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => navigate("/dashboard")} className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900">
              <Compass className="h-3.5 w-3.5 text-white" aria-hidden="true" />
            </div>
            <span className="font-display text-base font-semibold text-slate-900">NextStep</span>
          </button>
          <button onClick={() => setMobileOpen(true)} aria-label="Open menu" data-testid="mobile-menu-btn">
            <Menu className="h-5 w-5 text-slate-700" />
          </button>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-slate-900/30" onClick={() => setMobileOpen(false)} />
            <div className="absolute inset-y-0 left-0 w-72 bg-white p-5 shadow-xl">
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-semibold">NextStep</span>
                <button onClick={() => setMobileOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
              </div>
              <div className="mt-6">
                <NavItems onNavigate={() => setMobileOpen(false)} />
              </div>
              <button onClick={logout} className="mt-6 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100" data-testid="logout-btn-mobile">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </div>
        )}

        {/* Main content */}
        <main className="lg:pl-64">
          <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-12">
            <Outlet />
          </div>
        </main>
      </div>
    </GoalContext.Provider>
  );
}
