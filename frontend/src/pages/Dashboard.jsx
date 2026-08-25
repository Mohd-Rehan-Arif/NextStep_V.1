import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useGoal } from "../context/GoalContext";
import TaskItem from "../components/common/TaskItem";
import EmptyState from "../components/common/EmptyState";
import StatCard from "../components/common/StatCard";
import {
  Flame, CalendarDays, Clock, Flag, Sparkles, ArrowRight, PartyPopper, Timer, CheckCircle2,
} from "lucide-react";
import { fmtMinutes } from "../lib/meta";

const greet = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};

const TIME_OPTIONS = [
  { label: "1h", minutes: 60 },
  { label: "2h", minutes: 120 },
  { label: "3h", minutes: 180 },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { summary, setSummary, goalId, refresh } = useGoal();
  const [busy, setBusy] = useState(false);
  const [adjusting, setAdjusting] = useState(false);

  const g = summary.goal;
  const prog = summary.progress;
  const today = summary.today;

  const budgetLabel = useMemo(() => fmtMinutes(today.total_minutes), [today.total_minutes]);

  const toggle = async (task, done) => {
    try {
      const res = await api.post(`/goals/${goalId}/activities/${task.id}/complete`, { done });
      setSummary(res.data);
      if (done) toast.success("Nice — task complete");
    } catch {
      toast.error("Couldn't update that task");
    }
  };

  const adjustTime = async (minutes) => {
    setAdjusting(true);
    try {
      const res = await api.post(`/goals/${goalId}/adapt`, { type: "less_time", minutes });
      setSummary(res.data.summary);
      toast.success("Plan adjusted for today", { description: res.data.coach_note?.slice(0, 120) });
    } catch {
      toast.error("Couldn't adjust the plan");
    } finally {
      setAdjusting(false);
    }
  };

  const resetPlan = async () => {
    setBusy(true);
    try {
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">{greet()}, {user?.name?.split(" ")[0] || "there"}.</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900" data-testid="mission-title">{g.mission_title}</h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-500">{g.mission_subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {summary.streak > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-mission-50 px-3 py-1 text-xs font-semibold text-mission-700" data-testid="dashboard-streak">
              <Flame className="h-3.5 w-3.5" /> {summary.streak} day streak
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-600">{g.category}</span>
          {(g.target_score || g.target_outcome) && (
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">Target: {g.target_score || g.target_outcome}</span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Flame} label="Progress" value={`${prog.percent}%`} hint={`${prog.completed_topics}/${prog.total_topics} topics`} testid="stat-progress" />
        <StatCard icon={CalendarDays} label="Days left" value={g.days_remaining} hint={`of ${g.total_days} planned`} accent={g.days_remaining < 0 ? "text-mission-600" : "text-slate-900"} testid="stat-days" />
        <StatCard icon={Clock} label="Today" value={budgetLabel} hint={`goal ${fmtMinutes(g.study_minutes_per_day)}`} testid="stat-today-time" />
        <StatCard icon={Flag} label="Current" value={prog.current_phase || "Done"} hint={prog.current_milestone || "All phases complete"} testid="stat-current" />
      </div>

      {/* Main grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Today's Mission */}
        <section className="lg:col-span-8">
          <div className="rounded-2xl border-2 border-mission-100 bg-white p-6 shadow-[0_4px_12px_rgba(0,0,0,0.04)]" data-testid="today-mission-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mission-600 text-white">
                  <Timer className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">Today's Mission</h2>
                  <p className="text-xs text-slate-500">
                    {(summary.completed_today?.length || 0) > 0 && <span className="font-medium text-emerald-600">{summary.completed_today.length} done · </span>}
                    {today.tasks.length} to go · {budgetLabel}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="hidden text-xs text-slate-400 sm:inline">Short on time?</span>
                {TIME_OPTIONS.map((t) => (
                  <button
                    key={t.label}
                    onClick={() => adjustTime(t.minutes)}
                    disabled={adjusting}
                    data-testid={`adjust-time-${t.label}`}
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:opacity-40"
                  >
                    {t.label}
                  </button>
                ))}
                <button onClick={resetPlan} disabled={busy} className="rounded-md px-2 py-1 text-xs text-slate-400 hover:text-slate-700" data-testid="reset-plan">Reset</button>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {today.tasks.length === 0 ? (
                <EmptyState
                  icon={PartyPopper}
                  title="You're all caught up for today"
                  description="Every task in your current focus is done. Come back tomorrow, or jump ahead in your roadmap."
                  action={<Link to="/roadmap" className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700">View roadmap <ArrowRight className="h-4 w-4" /></Link>}
                  testid="today-empty"
                />
              ) : (
                today.tasks.map((task, i) => <TaskItem key={task.id} task={task} done={false} onToggle={toggle} index={i} />)
              )}
            </div>

            {today.tasks.length > 0 && (
              <div className="mt-5 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                Check off tasks as you finish. Your progress and roadmap update automatically.
              </div>
            )}
          </div>
        </section>

        {/* Right rail */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6" data-testid="coach-insight-card">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-display text-base font-semibold text-slate-900">Coach insight</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{summary.coach_insight}</p>
            <Link
              to="/coach"
              data-testid="ask-coach-link"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400"
            >
              Ask the coach <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">Phase progress</h2>
            <div className="mt-4 space-y-4">
              {prog.phase_stats.map((p) => (
                <div key={p.name}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{p.name}</span>
                    <span className="font-mono text-slate-400">{p.percent}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-slate-900 transition-all duration-500" style={{ width: `${p.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <Link to="/progress" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline" data-testid="view-progress-link">
              View full progress <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
