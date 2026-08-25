import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import { Rocket, Plus, Flame, CalendarDays, Check, Trash2, ArrowRight, Archive, RotateCcw } from "lucide-react";

export default function MissionsPage() {
  const { goals, refreshGoals, switchGoal, refresh, summary } = useGoal();
  const navigate = useNavigate();
  const [tab, setTab] = useState("active");
  const [archived, setArchived] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const focusedId = summary?.goal?.id;

  const fetchArchived = async () => {
    try {
      const res = await api.get("/goals?status=archived");
      setArchived(res.data.goals || []);
    } catch {
      setArchived([]);
    }
  };

  useEffect(() => { fetchArchived(); }, []);

  const doArchive = async (g) => {
    setBusy(true);
    try {
      await api.post(`/goals/${g.id}/archive`);
      await Promise.all([refreshGoals(), refresh().catch(() => {}), fetchArchived()]);
      toast.success("Mission archived", { description: "Reopen it anytime from the Archived tab." });
    } catch {
      toast.error("Couldn't archive mission");
    } finally {
      setBusy(false);
    }
  };

  const doReopen = async (g) => {
    setBusy(true);
    try {
      await api.post(`/goals/${g.id}/reopen`);
      await Promise.all([refreshGoals(), refresh().catch(() => {}), fetchArchived()]);
      toast.success("Mission reopened");
      navigate("/dashboard");
    } catch {
      toast.error("Couldn't reopen mission");
    } finally {
      setBusy(false);
    }
  };

  const doDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await api.delete(`/goals/${confirm.id}`);
      await Promise.all([refreshGoals(), refresh().catch(() => {}), fetchArchived()]);
      toast.success("Mission deleted");
      setConfirm(null);
    } catch {
      toast.error("Couldn't delete mission");
    } finally {
      setBusy(false);
    }
  };

  const TabBtn = ({ id, label, count }) => (
    <button
      onClick={() => setTab(id)}
      data-testid={`missions-tab-${id}`}
      className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-200 ${
        tab === id ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
      }`}
    >
      {label} {count > 0 && <span className={`ml-1 ${tab === id ? "text-white/70" : "text-slate-400"}`}>({count})</span>}
    </button>
  );

  const list = tab === "active" ? goals : archived;

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Missions</h1>
          <p className="mt-1.5 text-sm text-slate-500">Run several goals at once, archive the ones you pause, and reopen them anytime.</p>
        </div>
        <button
          onClick={() => navigate("/onboarding?new=1")}
          data-testid="missions-new-btn"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-700"
        >
          <Plus className="h-4 w-4" /> New mission
        </button>
      </div>

      <div className="mt-6 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1">
        <TabBtn id="active" label="Active" count={goals.length} />
        <TabBtn id="archived" label="Archived" count={archived.length} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {list.map((g, i) => {
          const isFocused = g.id === focusedId;
          const isArchived = tab === "archived";
          return (
            <div
              key={g.id}
              className={`rounded-2xl border bg-white p-6 transition-all duration-200 ${
                isArchived ? "border-slate-200 opacity-90" : isFocused ? "border-slate-900 shadow-[0_4px_12px_rgba(0,0,0,0.06)]" : "border-slate-200 hover:border-slate-300"
              }`}
              style={{ animation: `fade-up 0.4s ease-out both`, animationDelay: `${i * 55}ms` }}
              data-testid={`mission-card-${g.id}`}
            >
              <div className="flex items-start justify-between">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${isArchived ? "bg-slate-400" : "bg-slate-900"}`}><Rocket className="h-5 w-5" /></span>
                {isArchived ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500"><Archive className="h-3 w-3" /> Archived</span>
                ) : isFocused ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white"><Check className="h-3 w-3" /> Focused</span>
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
                  <div className={`h-full rounded-full transition-all duration-500 ${isArchived ? "bg-slate-400" : "bg-slate-900"}`} style={{ width: `${g.percent}%` }} />
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2">
                {isArchived ? (
                  <button onClick={() => doReopen(g)} disabled={busy} data-testid={`mission-reopen-${g.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50">
                    <RotateCcw className="h-4 w-4" /> Reopen mission
                  </button>
                ) : isFocused ? (
                  <button onClick={() => navigate("/dashboard")} data-testid={`mission-open-${g.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
                    Open today <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button onClick={() => switchGoal(g.id)} data-testid={`mission-focus-${g.id}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-900">
                    Focus this mission
                  </button>
                )}

                {!isArchived && (
                  <button onClick={() => doArchive(g)} disabled={busy} data-testid={`mission-archive-${g.id}`} aria-label="Archive mission" className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-400 hover:border-slate-900 hover:text-slate-900 disabled:opacity-50">
                    <Archive className="h-4 w-4" />
                  </button>
                )}
                <button onClick={() => setConfirm(g)} data-testid={`mission-delete-${g.id}`} aria-label="Delete mission" className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-400 hover:border-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}

        {tab === "active" && (
          <button
            onClick={() => navigate("/onboarding?new=1")}
            data-testid="missions-add-card"
            className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 p-6 text-center transition-colors hover:border-slate-400 hover:bg-white"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Plus className="h-5 w-5" /></span>
            <span className="mt-3 font-display text-base font-medium text-slate-900">Add another mission</span>
            <span className="mt-1 text-sm text-slate-500">Prep for another exam or pick up a new skill.</span>
          </button>
        )}

        {tab === "archived" && archived.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-16 text-center" data-testid="archived-empty">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100"><Archive className="h-5 w-5 text-slate-500" /></div>
            <h3 className="font-display text-lg font-medium text-slate-900">No archived missions</h3>
            <p className="mt-1.5 text-sm text-slate-500">Paused or finished missions you archive will wait here until you reopen them.</p>
          </div>
        )}
      </div>

      <Dialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <DialogContent data-testid="mission-delete-dialog">
          <DialogHeader>
            <DialogTitle>Delete this mission?</DialogTitle>
            <DialogDescription>"{confirm?.mission_title}" and its progress will be permanently removed. To keep it for later, archive it instead.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button onClick={() => setConfirm(null)} className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">Cancel</button>
            <button onClick={doDelete} disabled={busy} data-testid="mission-delete-confirm" className="rounded-full bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
              {busy ? "Deleting…" : "Delete permanently"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
