import { useEffect, useMemo, useState } from "react";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import Loader from "../components/common/Loader";
import { areaStyle, fmtMinutes, taskMeta } from "../lib/meta";
import {
  CheckCircle2, Lock, ChevronDown, Sparkles, ExternalLink, PlayCircle, Youtube, FileText, Loader2, Wand2,
} from "lucide-react";

export default function RoadmapPage() {
  const { goalId } = useGoal();
  const [goal, setGoal] = useState(null);
  const [expanded, setExpanded] = useState(() => new Set());
  const [liveMap, setLiveMap] = useState({}); // topic_id -> {loading, items}

  useEffect(() => {
    api.get(`/goals/${goalId}`).then((res) => setGoal(res.data)).catch(() => setGoal(null));
  }, [goalId]);

  const fetchLive = async (topicId, refresh = false) => {
    setLiveMap((m) => ({ ...m, [topicId]: { loading: true, items: m[topicId]?.items || [] } }));
    try {
      const res = await api.get(`/goals/${goalId}/topics/${topicId}/resources${refresh ? "?refresh=true" : ""}`);
      const r = res.data.resources || {};
      const items = [...(r.video || []), ...(r.article || [])];
      setLiveMap((m) => ({ ...m, [topicId]: { loading: false, items } }));
    } catch {
      setLiveMap((m) => ({ ...m, [topicId]: { loading: false, items: [] } }));
    }
  };

  const onToggleTopic = (id) => {
    setExpanded((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
    if (!liveMap[id]) fetchLive(id);
  };

  const { statusMap, phasePct } = useMemo(() => {
    if (!goal) return { statusMap: {}, phasePct: {} };
    const completed = new Set(goal.completed_activities);
    const map = {};
    const pct = {};
    let foundActive = false;
    goal.phases.forEach((ph) => {
      let tot = 0, done = 0;
      ph.milestones.forEach((ms) =>
        ms.topics.forEach((t) => {
          const d = t.activities.every((a) => completed.has(a.id));
          tot += 1;
          if (d) done += 1;
          map[t.id] = d ? "done" : !foundActive ? ((foundActive = true), "active") : "locked";
        })
      );
      pct[ph.id] = tot ? Math.round((done / tot) * 100) : 0;
    });
    return { statusMap: map, phasePct: pct };
  }, [goal]);

  if (!goal) return <Loader full={false} label="Building your roadmap view…" />;

  const StatusIcon = ({ status }) => {
    if (status === "done") return <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />;
    if (status === "active") return <PlayCircle className="h-5 w-5 text-mission-600" aria-hidden="true" />;
    return <Lock className="h-4 w-4 text-slate-300" aria-hidden="true" />;
  };

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Roadmap</h1>
      <p className="mt-1.5 max-w-xl text-sm text-slate-500">
        Your goal broken into phases, milestones and topics — in the order that builds on itself.
      </p>

      <div className="mt-10 space-y-10">
        {goal.phases.map((phase, pi) => (
          <section key={phase.id} className="relative" data-testid={`phase-${pi}`}>
            {/* Phase header */}
            <div className="flex items-start gap-4">
              <div className="flex flex-col items-center">
                <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-slate-900 font-mono text-sm font-semibold text-white">
                  {pi + 1}
                </div>
                {pi < goal.phases.length - 1 && <div className="mt-2 h-full w-px flex-1 dotted-line" />}
              </div>
              <div className="flex-1 pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.12em] text-slate-400">Phase {pi + 1}</p>
                    <h2 className="font-display text-xl font-semibold text-slate-900">{phase.name}</h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">{phasePct[phase.id]}% complete</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{phase.description}</p>

                {/* Milestones */}
                <div className="mt-5 space-y-6">
                  {phase.milestones.map((ms) => (
                    <div key={ms.id}>
                      <p className="text-sm font-semibold text-slate-800">{ms.title}</p>
                      <div className="mt-3 space-y-2">
                        {ms.topics.map((t) => {
                          const status = statusMap[t.id];
                          const isOpen = expanded.has(t.id);
                          return (
                            <div
                              key={t.id}
                              className={`rounded-xl border transition-colors duration-200 ${
                                status === "active" ? "border-mission-200 bg-mission-50/40" : "border-slate-200 bg-white"
                              }`}
                              data-testid={`topic-${t.id}`}
                            >
                              <button
                                onClick={() => onToggleTopic(t.id)}
                                className="flex w-full items-center gap-3 p-4 text-left"
                                data-testid={`topic-toggle-${t.id}`}
                              >
                                <StatusIcon status={status} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className={`truncate text-sm font-medium ${status === "locked" ? "text-slate-400" : "text-slate-900"}`}>{t.title}</span>
                                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${areaStyle(t.area)}`}>{t.area}</span>
                                  </div>
                                  <p className="mt-0.5 text-xs text-slate-400">{fmtMinutes(t.estimated_minutes)} · {t.activities.length} tasks</p>
                                </div>
                                <ChevronDown className={`h-4 w-4 flex-none text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                              </button>

                              {isOpen && (
                                <div className="border-t border-slate-100 px-4 py-4">
                                  <p className="text-sm text-slate-600">{t.description}</p>
                                  <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-brand-50/60 p-3">
                                    <Sparkles className="mt-0.5 h-3.5 w-3.5 flex-none text-brand-600" aria-hidden="true" />
                                    <p className="text-xs leading-relaxed text-slate-600">{t.why}</p>
                                  </div>

                                  <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-400">Tasks</p>
                                  <div className="mt-2 space-y-1.5">
                                    {t.activities.map((a) => {
                                      const m = taskMeta(a.type);
                                      return (
                                        <div key={a.id} className="flex items-center gap-2 text-sm text-slate-600">
                                          <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
                                          <span className="flex-1">{a.title}</span>
                                          <span className="font-mono text-xs text-slate-400">{fmtMinutes(a.minutes)}</span>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {t.resource_keys?.length > 0 && (
                                    <>
                                      <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-400">Recommended</p>
                                      <div className="mt-2 flex flex-wrap gap-2">
                                        {t.resource_keys.map((rk) => {
                                          const r = goal.resources.find((x) => x.id === rk);
                                          if (!r) return null;
                                          return (
                                            <a key={rk} href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-slate-400">
                                              {r.title}
                                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                            </a>
                                          );
                                        })}
                                      </div>
                                    </>
                                  )}

                                  {/* Fresh AI-suggested videos & articles */}
                                  <div className="mt-4">
                                    <div className="flex items-center justify-between">
                                      <p className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-400">
                                        <Wand2 className="h-3 w-3 text-brand-600" /> Fresh picks
                                      </p>
                                      <button onClick={() => fetchLive(t.id, true)} className="text-[10px] font-medium text-brand-700 hover:underline" data-testid={`live-refresh-${t.id}`}>Refresh</button>
                                    </div>
                                    {liveMap[t.id]?.loading ? (
                                      <div className="mt-2 flex items-center gap-2 text-xs text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Finding fresh videos & articles…</div>
                                    ) : liveMap[t.id]?.items?.length ? (
                                      <div className="mt-2 space-y-1.5" data-testid={`live-resources-${t.id}`}>
                                        {liveMap[t.id].items.map((r, ri) => (
                                          <a key={ri} href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 rounded-lg border border-slate-100 p-2 transition-colors hover:border-slate-300">
                                            {r.type === "video" ? <Youtube className="mt-0.5 h-3.5 w-3.5 flex-none text-rose-500" /> : <FileText className="mt-0.5 h-3.5 w-3.5 flex-none text-slate-500" />}
                                            <span className="min-w-0">
                                              <span className="block truncate text-xs font-medium text-slate-800">{r.title}</span>
                                              <span className="block text-[10px] text-slate-400">{r.source}{r.why ? ` · ${r.why}` : ""}</span>
                                            </span>
                                            <ExternalLink className="ml-auto mt-0.5 h-3 w-3 flex-none text-slate-300" />
                                          </a>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="mt-2 text-xs text-slate-400">No fresh picks found — try Refresh.</p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
