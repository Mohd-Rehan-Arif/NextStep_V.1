import { ExternalLink, Sparkles, Clock, BookOpen, Play, FileText, Wrench, GraduationCap, PencilLine } from "lucide-react";
import { RESOURCE_TYPE } from "../../lib/meta";

const TYPE_ICON = {
  course: GraduationCap,
  video: Play,
  book: BookOpen,
  article: FileText,
  practice: PencilLine,
  tool: Wrench,
};

export default function ResourceCard({ resource, index = 0 }) {
  const Icon = TYPE_ICON[resource.type] || BookOpen;
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_12px_24px_rgba(0,0,0,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-600"
      style={{ animation: `fade-up 0.4s ease-out both`, animationDelay: `${index * 45}ms` }}
      data-testid={`resource-card-${resource.id}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-brand-50 group-hover:text-brand-700 transition-colors duration-200">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
            resource.is_free ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          {resource.is_free ? "Free" : "Paid"}
        </span>
      </div>

      <h3 className="mt-4 font-display text-base font-medium leading-snug text-slate-900">{resource.title}</h3>
      <p className="mt-0.5 text-xs text-slate-400">{resource.source}</p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-0.5">{RESOURCE_TYPE[resource.type] || resource.type}</span>
        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden="true" />{resource.duration}</span>
        <span className="text-slate-400">{resource.difficulty}</span>
      </div>

      <div className="mt-4 flex items-start gap-1.5 rounded-lg bg-brand-50/60 p-3">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 flex-none text-brand-600" aria-hidden="true" />
        <p className="text-xs leading-relaxed text-slate-600">{resource.why}</p>
      </div>

      <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-brand-700">
        Open resource
        <ExternalLink className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
      </div>
    </a>
  );
}
