import { Check, ExternalLink } from "lucide-react";
import { taskMeta, fmtMinutes } from "../../lib/meta";

export default function TaskItem({ task, done, onToggle, index = 0 }) {
  const meta = taskMeta(task.type);
  const { Icon } = meta;
  return (
    <div
      className={`group flex items-start gap-3 rounded-xl border p-4 transition-all duration-200 ${
        done ? "border-slate-100 bg-slate-50/60" : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)]"
      }`}
      style={{ animation: `fade-up 0.4s ease-out both`, animationDelay: `${index * 55}ms` }}
      data-testid={`task-item-${task.id}`}
    >
      <button
        onClick={() => onToggle(task, !done)}
        aria-label={done ? "Mark task incomplete" : "Mark task complete"}
        className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-600 ${
          done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white text-transparent hover:border-brand-600"
        }`}
        data-testid={`task-toggle-${task.id}`}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.chip}`}>
            <Icon className="h-3 w-3" aria-hidden="true" />
            {meta.label}
          </span>
          <span className="text-xs font-medium text-slate-400 font-mono">{fmtMinutes(task.minutes)}</span>
        </div>
        <p className={`mt-1.5 text-sm font-medium leading-snug ${done ? "text-slate-400 line-through" : "text-slate-900"}`}>
          {task.title}
        </p>
        {task.topic_title && (
          <p className="mt-0.5 text-xs text-slate-400">
            {task.phase} · {task.topic_title}
          </p>
        )}
        {task.resource && !done && (
          <a
            href={task.resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
            data-testid={`task-resource-${task.id}`}
          >
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
            {task.resource.title}
          </a>
        )}
      </div>
    </div>
  );
}
