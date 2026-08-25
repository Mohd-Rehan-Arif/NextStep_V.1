import { useEffect, useMemo, useState } from "react";
import { toast } from "@/components/ui/sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import Loader from "../components/common/Loader";
import TaskItem from "../components/common/TaskItem";
import EmptyState from "../components/common/EmptyState";
import { fmtMinutes } from "../lib/meta";
import { PartyPopper, TrendingDown, ClipboardCheck, Timer, Sparkles } from "lucide-react";

const TIME_OPTIONS = [
  { label: "1 hour", minutes: 60 },
  { label: "2 hours", minutes: 120 },
  { label: "3 hours", minutes: 180 },
  { label: "Full plan", minutes: null },
];

export default function TasksPage() {
  const { summary, setSummary, goalId } = useGoal();
  const [goal, setGoal] = useState(null);
  const [coachNote, setCoachNote] = useState(summary.coach_insight);
  const [busy, setBusy] = useState(false);
  const [assessOpen, setAssessOpen] = useState(false);
  const [assess, setAssess] = useState({ topic_id: "", score: "", max_score: "20" });

  useEffect(() => {
    api.get(`/goals/${goalId}`).then((res) => setGoal(res.data)).catch(() => setGoal(null));
  }, [goalId]);

  const topics = useMemo(() => {
    if (!goal) return [];
    const out = [];
    goal.phases.forEach((ph) => ph.milestones.forEach((ms) => ms.topics.forEach((t) => out.push({ id: t.id, title: t.title, phase: ph.name }))));
    return out;
  }, [goal]);

  const today = summary.today;

  const toggle = async (task, done) => {
    try {
      const res = await api.post(`/goals/${goalId}/activities/${task.id}/complete`, { done });
      setSummary(res.data);
      if (done) toast.success("Task complete");
    } catch {
      toast.error("Couldn't update task");
    }
  };

  const setTime = async (minutes) => {
    setBusy(true);
    try {
      if (minutes == null) {
        const res = await api.get(`/goals/${goalId}/today`);
        setSummary(res.data);
        toast.success("Showing your full plan");
      } else {
        const res = await api.post(`/goals/${goalId}/adapt`, { type: "less_time", minutes });
        setSummary(res.data.summary);
        setCoachNote(res.data.coach_note);
        toast.success("Adjusted for today");
      }
    } catch {
      toast.error("Couldn't adjust plan");
    } finally {
      setBusy(false);
    }
  };

  const fellBehind = async () => {
    setBusy(true);
    try {
      const res = await api.post(`/goals/${goalId}/adapt`, { type: "behind" });
      setSummary(res.data.summary);
      setCoachNote(res.data.coach_note);
      toast.success("Coach updated your focus");
    } catch {
      toast.error("Couldn't update");
    } finally {
      setBusy(false);
    }
  };

  const submitAssessment = async () => {
    if (!assess.topic_id || !assess.score || !assess.max_score) {
      toast.error("Fill in all fields");
      return;
    }
    setBusy(true);
    try {
      const topic = topics.find((t) => t.id === assess.topic_id);
      const res = await api.post(`/goals/${goalId}/assessments`, {
        topic_id: assess.topic_id,
        title: topic?.title,
        score: Number(assess.score),
        max_score: Number(assess.max_score),
      });
      setSummary(res.data.summary);
      setCoachNote(res.data.coach_note);
      setAssessOpen(false);
      const pct = Math.round((Number(assess.score) / Number(assess.max_score)) * 100);
      toast.success(`Logged ${pct}%`, { description: res.data.action === "review" ? "Added review to your plan" : "Nice work" });
    } catch {
      toast.error("Couldn't log assessment");
    } finally {
      setBusy(false);
    }
  };

  if (!goal) return <Loader full={false} label="Loading today's tasks…" />;

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Today's Tasks</h1>
      <p className="mt-1.5 text-sm text-slate-500">Your focused checklist for today. Adjust it to the time you actually have.</p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white"><Timer className="h-4 w-4" /></span>
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">{today.tasks.length} tasks</h2>
                  <p className="text-xs text-slate-500">{fmtMinutes(today.total_minutes)} planned today</p>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {TIME_OPTIONS.map((t) => (
                <button
                  key={t.label}
                  onClick={() => setTime(t.minutes)}
                  disabled={busy}
                  data-testid={`tasks-time-${t.minutes ?? "full"}`}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 disabled:opacity-40"
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-3">
              {today.tasks.length === 0 ? (
                <EmptyState icon={PartyPopper} title="Nothing left for today" description="You've cleared today's tasks. Take a break or explore your roadmap." testid="tasks-empty" />
              ) : (
                today.tasks.map((task, i) => <TaskItem key={task.id} task={task} done={false} onToggle={toggle} index={i} />)
              )}
            </div>
          </div>
        </section>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900">Coach note</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600" data-testid="tasks-coach-note">{coachNote}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-base font-semibold text-slate-900">Adapt your plan</h3>
            <p className="mt-1 text-sm text-slate-500">Life happens. Tell NextStep and it adjusts.</p>
            <div className="mt-4 space-y-2">
              <button onClick={fellBehind} disabled={busy} data-testid="fell-behind-btn" className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-40">
                <TrendingDown className="h-4 w-4 text-mission-600" aria-hidden="true" /> I fell behind — help me recover
              </button>
              <button onClick={() => setAssessOpen(true)} data-testid="log-assessment-btn" className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left text-sm font-medium text-slate-700 transition-colors hover:border-slate-400">
                <ClipboardCheck className="h-4 w-4 text-brand-600" aria-hidden="true" /> Log an assessment score
              </button>
            </div>
          </div>
        </aside>
      </div>

      <Dialog open={assessOpen} onOpenChange={setAssessOpen}>
        <DialogContent data-testid="assessment-dialog">
          <DialogHeader>
            <DialogTitle>Log an assessment</DialogTitle>
            <DialogDescription>Tell the coach how you did. A low score adds targeted review to your plan.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Topic</label>
              <select
                value={assess.topic_id}
                onChange={(e) => setAssess((a) => ({ ...a, topic_id: e.target.value }))}
                data-testid="assessment-topic-select"
                className="mt-2 w-full rounded-lg border border-slate-200 p-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              >
                <option value="">Select a topic…</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.phase} · {t.title}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-slate-700">Your score</label>
                <input type="number" value={assess.score} onChange={(e) => setAssess((a) => ({ ...a, score: e.target.value }))} data-testid="assessment-score" className="mt-2 w-full rounded-lg border border-slate-200 p-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20" placeholder="14" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Out of</label>
                <input type="number" value={assess.max_score} onChange={(e) => setAssess((a) => ({ ...a, max_score: e.target.value }))} data-testid="assessment-max" className="mt-2 w-full rounded-lg border border-slate-200 p-2.5 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20" placeholder="20" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <button onClick={() => setAssessOpen(false)} className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
            <button onClick={submitAssessment} disabled={busy} data-testid="assessment-submit" className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50">
              {busy ? "Saving…" : "Log score"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
