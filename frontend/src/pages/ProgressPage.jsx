import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip, AreaChart, Area, CartesianGrid } from "recharts";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import Loader from "../components/common/Loader";
import ProgressRing from "../components/common/ProgressRing";
import StatCard from "../components/common/StatCard";
import EmptyState from "../components/common/EmptyState";
import { Flame, ListChecks, CalendarClock, ClipboardCheck } from "lucide-react";

const PACE = {
  on_track: { label: "On track", cls: "bg-emerald-50 text-emerald-700", ring: "#059669" },
  ahead: { label: "Ahead of schedule", cls: "bg-brand-50 text-brand-700", ring: "#4F46E5" },
  behind: { label: "Behind pace", cls: "bg-mission-50 text-mission-700", ring: "#E54D2E" },
};

export default function ProgressPage() {
  const { goalId } = useGoal();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/goals/${goalId}/progress`).then((res) => setData(res.data)).catch(() => setData(null));
  }, [goalId]);

  if (!data) return <Loader full={false} label="Crunching your progress…" />;

  const { progress: prog, pace } = data;
  const paceMeta = PACE[pace.status] || PACE.on_track;
  const chartData = prog.phase_stats.map((p) => ({ name: p.name.split(" ")[0], percent: p.percent, full: p.name }));

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Progress</h1>
      <p className="mt-1.5 text-sm text-slate-500">Where you are, how you're pacing, and what your assessments say.</p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Ring + pace */}
        <div className="lg:col-span-4">
          <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-8">
            <ProgressRing percent={prog.percent} color={paceMeta.ring} sublabel="complete" testid="progress-ring" />
            <span className={`mt-6 rounded-full px-4 py-1.5 text-xs font-semibold ${paceMeta.cls}`} data-testid="pace-badge">{paceMeta.label}</span>
            <p className="mt-3 text-center text-xs text-slate-500">
              Expected ~{pace.expected_percent}% by now · you're at {pace.actual_percent}%
            </p>
          </div>
        </div>

        {/* Stats + phases */}
        <div className="space-y-6 lg:col-span-8">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={ListChecks} label="Tasks done" value={`${prog.done_activities}/${prog.total_activities}`} testid="stat-tasks-done" />
            <StatCard icon={Flame} label="Topics done" value={`${prog.completed_topics}/${prog.total_topics}`} testid="stat-topics-done" />
            <StatCard icon={Flame} label="Streak" value={`${data.streak || 0}d`} hint={`${data.completed_today || 0} done today`} accent={data.streak ? "text-mission-600" : "text-slate-900"} testid="stat-streak" />
            <StatCard icon={CalendarClock} label="Days left" value={data.days_remaining} hint={`of ${data.total_days}`} testid="stat-days-left" />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">Completion by phase</h2>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(0,0,0,0.03)" }}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
                    formatter={(v) => [`${v}%`, "Complete"]}
                    labelFormatter={(_, p) => p?.[0]?.payload?.full || ""}
                  />
                  <Bar dataKey="percent" radius={[6, 6, 0, 0]} maxBarSize={64}>
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={i === 0 ? "#0f172a" : "#c7d2fe"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">Burn-down — tasks remaining</h2>
            <p className="mt-1 text-xs text-slate-500">Watch the line fall as you complete tasks over time.</p>
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={(data.burndown || []).map((d) => ({ ...d, label: d.date.slice(5) }))} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="burn" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4F46E5" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f2" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} formatter={(v) => [v, "Tasks left"]} labelFormatter={(l) => `Date ${l}`} />
                  <Area type="monotone" dataKey="remaining" stroke="#4F46E5" strokeWidth={2} fill="url(#burn)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Assessments */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-slate-900">Assessment history</h2>
        </div>
        {data.assessments?.length ? (
          <div className="mt-4 space-y-2">
            {data.assessments.slice().reverse().map((a) => {
              const pct = Math.round(a.ratio * 100);
              return (
                <div key={a.id} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-3" data-testid={`assessment-row-${a.id}`}>
                  <div className="w-14 text-right font-mono text-sm font-semibold text-slate-900">{pct}%</div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <div className={`h-full rounded-full ${pct < 60 ? "bg-mission-600" : pct < 85 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="text-xs text-slate-400">{new Date(a.date).toLocaleDateString()}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState icon={ClipboardCheck} title="No assessments yet" description="Log a score from Today's Tasks and it'll show up here — and shape what you review next." testid="assessments-empty" />
          </div>
        )}
      </div>
    </div>
  );
}
