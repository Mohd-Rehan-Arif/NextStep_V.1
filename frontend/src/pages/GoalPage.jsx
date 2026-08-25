import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/common/Loader";
import { areaStyle } from "../lib/meta";
import {
  Target, CalendarDays, Gauge, Clock, CalendarRange, Layers, BookMarked, RefreshCcw, Quote,
} from "lucide-react";

const Fact = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <div className="flex items-center gap-2 text-slate-500">
      <Icon className="h-4 w-4" aria-hidden="true" />
      <span className="text-xs font-medium uppercase tracking-[0.12em]">{label}</span>
    </div>
    <p className="mt-2 font-display text-lg font-medium text-slate-900">{value || "—"}</p>
  </div>
);

export default function GoalPage() {
  const { summary, goalId, setSummary } = useGoal();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [goal, setGoal] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get(`/goals/${goalId}`).then((res) => setGoal(res.data)).catch(() => setGoal(null));
  }, [goalId]);

  if (!goal) return <Loader full={false} label="Loading your goal…" />;

  const g = summary.goal;
  const topicCount = goal.phases.reduce((a, p) => a + p.milestones.reduce((b, m) => b + m.topics.length, 0), 0);

  const restart = async () => {
    setDeleting(true);
    try {
      await api.delete(`/goals/${goalId}`);
      localStorage.removeItem("nextstep_goal");
      setSummary({ goal: null });
      toast.success("Goal cleared — let's set a new one");
      navigate("/onboarding", { replace: true });
    } catch {
      setDeleting(false);
      toast.error("Couldn't reset. Try again.");
    }
  };

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">My Goal</h1>
      <p className="mt-1.5 text-sm text-slate-500">The mission you're on, and everything shaping your plan.</p>

      {/* Mission */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 p-8 text-white">
        <p className="text-xs font-medium uppercase tracking-[0.15em] text-mission-600">Mission</p>
        <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">{g.mission_title}</h2>
        <p className="mt-2 max-w-xl text-sm text-slate-300">{g.mission_subtitle}</p>
        <div className="mt-6 flex items-start gap-2 rounded-xl bg-white/5 p-4">
          <Quote className="mt-0.5 h-4 w-4 flex-none text-slate-400" aria-hidden="true" />
          <p className="text-sm text-slate-200">{goal.raw_goal}</p>
        </div>
      </div>

      {/* Facts */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Fact icon={Target} label="Target" value={g.target_score || g.target_outcome} />
        <Fact icon={CalendarDays} label="Deadline" value={g.deadline || "Flexible"} />
        <Fact icon={Gauge} label={g.current_score ? "Current score" : "Current level"} value={g.current_score || g.current_level} />
        <Fact icon={Clock} label="Study / day" value={`${Math.floor(g.study_minutes_per_day / 60)}h ${g.study_minutes_per_day % 60 ? g.study_minutes_per_day % 60 + "m" : ""}`} />
        <Fact icon={CalendarRange} label="Days / week" value={`${g.days_per_week} days`} />
        <Fact icon={Layers} label="Roadmap" value={`${goal.phases.length} phases · ${topicCount} topics`} />
      </div>

      {/* Weak areas + resources */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {goal.weak_areas?.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-semibold text-slate-900">Prioritized weak areas</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {goal.weak_areas.map((a) => (
                <span key={a} className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${areaStyle(a)}`}>{a}</span>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">These topics are pulled earlier in your plan so you improve where it matters most.</p>
          </div>
        )}
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900">Curated resources</h3>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {goal.resources.length} hand-picked resources · {goal.resources.filter((r) => r.is_free).length} free.
          </p>
          <button onClick={() => navigate("/resources")} className="mt-3 text-xs font-medium text-brand-700 hover:underline" data-testid="goal-view-resources">
            Browse resources →
          </button>
        </div>
      </div>

      {/* Restart */}
      <div className="mt-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">Start a new goal</h3>
          <p className="mt-1 text-sm text-slate-500">This clears your current plan and progress, then walks you through a fresh setup.</p>
        </div>
        <button
          onClick={() => setConfirm(true)}
          data-testid="restart-goal-btn"
          className="inline-flex flex-none items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" /> New goal
        </button>
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent data-testid="restart-confirm-dialog">
          <DialogHeader>
            <DialogTitle>Start over?</DialogTitle>
            <DialogDescription>
              Your current mission, roadmap and progress will be permanently removed. This can't be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button onClick={() => setConfirm(false)} className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
            <button onClick={restart} disabled={deleting} data-testid="restart-confirm-btn" className="rounded-full bg-mission-600 px-4 py-2 text-sm font-medium text-white hover:bg-mission-700 disabled:opacity-50">
              {deleting ? "Clearing…" : "Yes, start over"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
