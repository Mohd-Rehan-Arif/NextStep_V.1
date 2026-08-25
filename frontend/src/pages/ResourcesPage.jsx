import { useEffect, useMemo, useState } from "react";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import Loader from "../components/common/Loader";
import EmptyState from "../components/common/EmptyState";
import {
  Sparkles, RefreshCw, ExternalLink, Youtube, GraduationCap, BookOpen, FileText, Wrench, PencilLine,
  Loader2, Library,
} from "lucide-react";

const CATS = [
  { key: "course", label: "Courses", Icon: GraduationCap, color: "text-brand-700 bg-brand-50" },
  { key: "video", label: "Videos", Icon: Youtube, color: "text-rose-700 bg-rose-50" },
  { key: "book", label: "Books", Icon: BookOpen, color: "text-amber-700 bg-amber-50" },
  { key: "practice", label: "Practice", Icon: PencilLine, color: "text-emerald-700 bg-emerald-50" },
  { key: "article", label: "Articles", Icon: FileText, color: "text-slate-700 bg-slate-100" },
  { key: "tool", label: "Tools", Icon: Wrench, color: "text-violet-700 bg-violet-50" },
];
const CAT_MAP = Object.fromEntries(CATS.map((c) => [c.key, c]));

function ResourceCard({ item, index }) {
  const cat = CAT_MAP[item.type] || CAT_MAP.article;
  const { Icon } = cat;
  const isVideo = item.type === "video";
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_24px_rgba(0,0,0,0.06)]"
      style={{ animation: `fade-up 0.35s ease-out both`, animationDelay: `${index * 40}ms` }}
      data-testid={`resource-card-${item.type}-${index}`}
    >
      <div className="flex items-start justify-between">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${cat.color}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-1.5">
          {item.curated && <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Curated</span>}
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${item.is_free === false ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
            {item.is_free === false ? "Paid" : "Free"}
          </span>
        </div>
      </div>

      <span className="mt-4 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{cat.label.replace(/s$/, "")}</span>
      <h3 className="mt-1 font-display text-base font-medium leading-snug text-slate-900">{item.title}</h3>
      <p className="mt-0.5 text-xs text-slate-400">{item.source}{item.duration ? ` · ${item.duration}` : ""}{item.difficulty ? ` · ${item.difficulty}` : ""}</p>

      {item.why && (
        <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-brand-50/60 p-3">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 flex-none text-brand-600" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-slate-600">{item.why}</p>
        </div>
      )}

      <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-700">
        {isVideo ? "Watch on YouTube" : "Open resource"}
        <ExternalLink className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
    </a>
  );
}

export default function ResourcesPage() {
  const { goalId } = useGoal();
  const [goal, setGoal] = useState(null);
  const [topicId, setTopicId] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api.get(`/goals/${goalId}`).then((res) => {
      setGoal(res.data);
      const completed = new Set(res.data.completed_activities || []);
      let firstId = null, firstIncomplete = null;
      res.data.phases.forEach((ph) => ph.milestones.forEach((ms) => ms.topics.forEach((t) => {
        if (!firstId) firstId = t.id;
        const done = t.activities.every((a) => completed.has(a.id));
        if (!done && !firstIncomplete) firstIncomplete = t.id;
      })));
      setTopicId(firstIncomplete || firstId || "");
    }).catch(() => setGoal(null));
  }, [goalId]);

  const load = async (tid, refresh = false) => {
    setLoading(true);
    try {
      const res = await api.get(`/goals/${goalId}/topics/${tid}/resources${refresh ? "?refresh=true" : ""}`);
      setData(res.data);
    } catch {
      setData({ resources: {} });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (topicId) load(topicId); /* eslint-disable-next-line */ }, [topicId]);

  const topics = useMemo(() => {
    if (!goal) return [];
    const out = [];
    goal.phases.forEach((ph) => ph.milestones.forEach((ms) => ms.topics.forEach((t) => out.push({ id: t.id, title: t.title, phase: ph.name }))));
    return out;
  }, [goal]);

  const resources = data?.resources || {};
  const counts = useMemo(() => {
    const c = {};
    CATS.forEach((cat) => { c[cat.key] = (resources[cat.key] || []).length; });
    c.all = Object.values(c).reduce((a, b) => a + b, 0);
    return c;
  }, [resources]);

  const items = useMemo(() => {
    if (filter === "all") return CATS.flatMap((cat) => resources[cat.key] || []);
    return resources[filter] || [];
  }, [resources, filter]);

  if (!goal) return <Loader full={false} label="Loading resources…" />;

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Resources</h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-500">Pick a topic and get the best free courses, videos, books, practice, articles and tools — with why each one earns its place.</p>
        </div>
        <button onClick={() => load(topicId, true)} disabled={loading} data-testid="resources-refresh" className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh picks
        </button>
      </div>

      {/* Topic selector */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-medium uppercase tracking-wide text-slate-400">Topic</label>
        <select
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
          data-testid="resources-topic-select"
          className="mt-2 w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        >
          {topics.map((t) => (
            <option key={t.id} value={t.id}>{t.phase} · {t.title}</option>
          ))}
        </select>
      </div>

      {/* Category filter */}
      <div className="mt-5 flex flex-wrap gap-2">
        <button onClick={() => setFilter("all")} data-testid="resource-filter-all" className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${filter === "all" ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}>
          All {counts.all > 0 && <span className="opacity-60">({counts.all})</span>}
        </button>
        {CATS.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setFilter(cat.key)}
            data-testid={`resource-filter-${cat.key}`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${filter === cat.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
          >
            <cat.Icon className="h-3.5 w-3.5" /> {cat.label} <span className="opacity-60">({counts[cat.key] || 0})</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="mt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/60 py-20 text-center" data-testid="resources-loading">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
            <p className="mt-3 text-sm text-slate-500">Curating the best resources for this topic…</p>
          </div>
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="resources-grid">
            {items.map((it, i) => <ResourceCard key={`${it.type}-${i}`} item={it} index={i} />)}
          </div>
        ) : (
          <EmptyState icon={Library} title="No resources here yet" description="Try another category or hit Refresh picks to fetch fresh recommendations for this topic." testid="resources-empty" />
        )}
      </div>
    </div>
  );
}
