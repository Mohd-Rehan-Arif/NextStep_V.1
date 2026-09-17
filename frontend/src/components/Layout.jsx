import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, Navigate, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Target, GitBranch, ListChecks, Library, MessageSquareText,
  TrendingUp, Compass, LogOut, Menu, X, Rocket, ChevronsUpDown, Check, Plus, Flame, Dumbbell, Crown,
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { GoalContext } from "../context/GoalContext";
import { isDemo } from "../lib/demoData";
import ThemeToggle from "./ThemeToggle";
import DemoBanner from "./DemoBanner";
import Loader from "./common/Loader";

const NAV = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/missions", label: "Missions", Icon: Rocket },
  { to: "/goal", label: "My Goal", Icon: Target },
  { to: "/roadmap", label: "Roadmap", Icon: GitBranch },
  { to: "/tasks", label: "Today's Tasks", Icon: ListChecks },
  { to: "/resources", label: "Resources", Icon: Library },
  { to: "/practice", label: "Practice", Icon: Dumbbell },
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

function GoalSwitcher({ goals, focusedId, onSwitch, onAdd, compact }) {
  const [open, setOpen] = useState(false);
  const current = goals.find((g) => g.id === focusedId) || goals[0];
  if (!current) return null;
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        data-testid="goal-switcher-btn"
        className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-slate-300"
      >
        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md bg-slate-900 text-white"><Rocket className="h-3 w-3" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-slate-900">{current.mission_title}</span>
          <span className="block text-[10px] text-slate-400">{current.percent}% · {goals.length} mission{goals.length > 1 ? "s" : ""}</span>
        </span>
        <ChevronsUpDown className="h-3.5 w-3.5 flex-none text-slate-400" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 z-50 mt-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg" data-testid="goal-switcher-menu">
            {goals.map((g) => (
              <button
                key={g.id}
                onClick={() => { setOpen(false); if (g.id !== focusedId) onSwitch(g.id); }}
                data-testid={`goal-switch-${g.id}`}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-slate-50 ${g.id === focusedId ? "bg-slate-50" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-slate-900">{g.mission_title}</span>
                  <span className="block text-[10px] text-slate-400 capitalize">{g.category} · {g.percent}%</span>
                </span>
                {g.id === focusedId && <Check className="h-3.5 w-3.5 flex-none text-brand-600" />}
              </button>
            ))}
            <button
              onClick={() => { setOpen(false); onAdd(); }}
              data-testid="goal-add-btn"
              className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-2.5 py-2 text-left text-xs font-medium text-brand-700 hover:bg-brand-50"
            >
              <Plus className="h-3.5 w-3.5" /> New mission
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(undefined); // undefined = loading
  const [goals, setGoals] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);

  const refresh = useCallback(async () => {
    const res = await api.get("/goals/active");
    setSummary(res.data);
    return res.data;
  }, []);

  const refreshGoals = useCallback(async () => {
    try {
      const res = await api.get("/goals");
      setGoals(res.data.goals || []);
    } catch {
      setGoals([]);
    }
  }, []);

  const switchGoal = useCallback(async (id) => {
    const res = await api.post(`/goals/${id}/focus`);
    setSummary(res.data);
    refreshGoals();
    navigate("/dashboard");
  }, [navigate, refreshGoals]);

  useEffect(() => {
    refresh().catch(() => setSummary({ goal: null }));
    refreshGoals();
  }, [refresh, refreshGoals]);

  const ctxValue = useMemo(
    () => ({ summary, setSummary, refresh, goalId: summary?.goal?.id, goals, refreshGoals, switchGoal }),
    [summary, refresh, goals, refreshGoals, switchGoal]
  );

  if (summary === undefined) return <Loader label="Loading your plan…" />;
  if (!summary.goal) return <Navigate to="/onboarding" replace />;

  const streak = summary.streak || 0;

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

          <div className="mt-5">
            <GoalSwitcher goals={goals} focusedId={summary.goal.id} onSwitch={switchGoal} onAdd={() => navigate("/onboarding?new=1")} />
            {streak > 0 && (
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-mission-50 px-2.5 py-1 text-[11px] font-semibold text-mission-700" data-testid="sidebar-streak">
                <Flame className="h-3 w-3" /> {streak} day streak
              </div>
            )}
          </div>

          <div className="mt-5 flex-1">
            <NavItems />
          </div>

          <div className="border-t border-slate-100 pt-4">
            {!user?.entitled && (
              <button onClick={() => navigate("/upgrade")} data-testid="sidebar-upgrade" className="mb-3 flex w-full items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700">
                <Crown className="h-4 w-4 text-mission-600" /> Upgrade to Pro
              </button>
            )}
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
              <ThemeToggle className="h-8 w-8" />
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
          <div className="flex items-center gap-2">
            <ThemeToggle className="h-8 w-8" />
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" data-testid="mobile-menu-btn">
              <Menu className="h-5 w-5 text-slate-700" />
            </button>
          </div>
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
              <div className="mt-5">
                <GoalSwitcher goals={goals} focusedId={summary.goal.id} onSwitch={(id) => { setMobileOpen(false); switchGoal(id); }} onAdd={() => { setMobileOpen(false); navigate("/onboarding?new=1"); }} />
              </div>
              <div className="mt-5">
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
          {isDemo() && <DemoBanner />}
          <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:py-12">
            <Outlet />
          </div>
        </main>
      </div>
    </GoalContext.Provider>
  );
}
