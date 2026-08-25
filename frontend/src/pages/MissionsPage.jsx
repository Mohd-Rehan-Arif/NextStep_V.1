import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import { Rocket, Plus, Flame, CalendarDays, Check, Trash2, ArrowRight } from "lucide-react";

export default function MissionsPage() {
  const { goals, refreshGoals, switchGoal, refresh, summary } = useGoal();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const focusedId = summary?.goal?.id;

  const doDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await api.delete(`/goals/${confirm.id}`);
      await refreshGoals();
      await refresh().catch(() => {});
      toast.success("Mission removed");
      setConfirm(null);
    } catch {
      toast.error("Couldn't delete mission");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Missions</h1>
          <p className="mt-1.5 text-sm text-slate-500">Run several goals at once. Switch the one you're focused on today.</p>
        </div>
        <button
          onClick={() => navigate("/onboarding?new=1")}
          data-testid="missions-new-btn"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700"
        >
          <Plus className="h-4 w-4" /> New mission
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {goals.map((g, i) => {
          const isFocused = g.id === focusedId;
          return (
            <div
              key={g.id}
              className={`rounded-2xl border bg-white p-6 transition-all duration-200 ${isFocused ? "border-slate-900 shadow-[0_4px_12px_rgba(0,0,0,0.06)]" : "border-slate-200 hover:border-slate-300"}`}
              style={{ animation: `fade-up 0.4s ease-out both`, animationDelay: `${i * 55}ms` }}
              data-testid={`mission-card-${g.id}`}
            >
              <div className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white"><Rocket className="h-5 w-5" /></span>
                {isFocused ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                    <Check className="h-3 w-3" /> Focused
                  </span>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide capitalize text-slate-500">{g.category}</span>
                )}
              </div>

              <h3 className="mt-4 font-display text-lg font-medium text-slate-900">{g.mission_title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-slate-500">{g.raw_goal}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {g.days_remaining} days left</span>
                {g.streak > 0 && <span className="inline-flex items-center gap-1 text-mission-700"><Flame className="h-3.5 w-3.5" /> {g.streak} day streak</span>}
                {g.target && <span className="rounded bg-brand-50 px-2 py-0.5 text-brand-700">{g.target}</span>}
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Progress</span>
                  <span className="font-mono font-semibold text-slate-900">{g.percent}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-slate-900 transition-all duration-500" style={{ width: `${g.percent}%` }} />
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                {isFocused ? (
                  <button onClick={() => navigate("/dashboard")} data-testid={`mission-open-${g.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
                    Open today <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button onClick={() => switchGoal(g.id)} data-testid={`mission-focus-${g.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-900">
                    Focus this mission
                  </button>
                )}
                <button onClick={() => setConfirm(g)} data-testid={`mission-delete-${g.id}`} aria-label="Delete mission" className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-400 hover:border-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Add card */}
        <button
          onClick={() => navigate("/onboarding?new=1")}
          data-testid="missions-add-card"
          className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 p-6 text-center transition-colors hover:border-slate-400 hover:bg-white"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Plus className="h-5 w-5" /></span>
          <span className="mt-3 font-display text-base font-medium text-slate-900">Add another mission</span>
          <span className="mt-1 text-sm text-slate-500">Prep for another exam or pick up a new skill.</span>
        </button>
      </div>

      <Dialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <DialogContent data-testid="mission-delete-dialog">
          <DialogHeader>
            <DialogTitle>Delete this mission?</DialogTitle>
            <DialogDescription>"{confirm?.mission_title}" and its progress will be permanently removed.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button onClick={() => setConfirm(null)} className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
            <button onClick={doDelete} disabled={busy} data-testid="mission-delete-confirm" className="rounded-full bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              {busy ? "Deleting…" : "Delete"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
