import { useEffect, useMemo, useState } from "react";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import Loader from "../components/common/Loader";
import ResourceCard from "../components/common/ResourceCard";
import { Sparkles } from "lucide-react";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "free", label: "Free" },
  { key: "course", label: "Courses" },
  { key: "video", label: "Videos" },
  { key: "book", label: "Books" },
  { key: "practice", label: "Practice" },
  { key: "article", label: "Articles" },
  { key: "tool", label: "Tools" },
];

export default function ResourcesPage() {
  const { goalId } = useGoal();
  const [resources, setResources] = useState(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api.get(`/goals/${goalId}/resources`).then((res) => setResources(res.data.resources)).catch(() => setResources([]));
  }, [goalId]);

  const filtered = useMemo(() => {
    if (!resources) return [];
    if (filter === "all") return resources;
    if (filter === "free") return resources.filter((r) => r.is_free);
    return resources.filter((r) => r.type === filter);
  }, [resources, filter]);

  if (!resources) return <Loader full={false} label="Gathering your resources…" />;

  const freeCount = resources.filter((r) => r.is_free).length;

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Resources</h1>
      <p className="mt-1.5 max-w-xl text-sm text-slate-500">
        Hand-picked for your goal. We lead with the best free options and only flag paid ones when they truly help.
      </p>

      <div className="mt-6 flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50/50 p-4">
        <Sparkles className="mt-0.5 h-4 w-4 flex-none text-brand-600" aria-hidden="true" />
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">{freeCount} of {resources.length}</span> resources are completely free.
          Use the best resources available — not the most expensive.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            data-testid={`resource-filter-${f.key}`}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors duration-200 ${
              filter === f.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((r, i) => <ResourceCard key={r.id} resource={r} index={i} />)}
      </div>
    </div>
  );
}
