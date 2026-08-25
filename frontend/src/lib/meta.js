import { BookOpen, Play, PencilLine, ClipboardCheck, FileText } from "lucide-react";

// Task activity type metadata (icon component + label + accent classes)
export const TASK_TYPES = {
  learn: { label: "Learn", Icon: BookOpen, dot: "bg-brand-600", chip: "bg-brand-50 text-brand-700" },
  watch: { label: "Watch", Icon: Play, dot: "bg-rose-500", chip: "bg-rose-50 text-rose-700" },
  read: { label: "Study", Icon: FileText, dot: "bg-amber-500", chip: "bg-amber-50 text-amber-700" },
  practice: { label: "Practice", Icon: PencilLine, dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-700" },
  assess: { label: "Assess", Icon: ClipboardCheck, dot: "bg-violet-500", chip: "bg-violet-50 text-violet-700" },
};

export const taskMeta = (type) => TASK_TYPES[type] || TASK_TYPES.learn;

export const RESOURCE_TYPE = {
  course: "Course",
  video: "Video",
  book: "Book",
  article: "Article",
  practice: "Practice",
  tool: "Tool",
};

export const AREA_STYLES = {
  math: "bg-blue-50 text-blue-700",
  maths: "bg-blue-50 text-blue-700",
  reading: "bg-purple-50 text-purple-700",
  writing: "bg-amber-50 text-amber-700",
  physics: "bg-cyan-50 text-cyan-700",
  chemistry: "bg-emerald-50 text-emerald-700",
  biology: "bg-green-50 text-green-700",
  general: "bg-slate-100 text-slate-600",
};

export const areaStyle = (a) => AREA_STYLES[(a || "").toLowerCase()] || "bg-slate-100 text-slate-600";

export const fmtMinutes = (m) => {
  if (m == null) return "";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
};

export const TEMPLATE_META = {
  sat: { label: "SAT", category: "exam", areas: ["math", "reading", "writing"] },
  jee: { label: "JEE Main", category: "exam", areas: ["physics", "chemistry", "maths"] },
  neet: { label: "NEET", category: "exam", areas: ["biology", "chemistry", "physics"] },
  python: { label: "Learn Python", category: "skill", areas: ["basics", "core", "projects", "mastery"] },
  custom: { label: "Custom Goal", category: "skill", areas: [] },
};

export function detectTemplate(text) {
  const t = (text || "").toLowerCase();
  if (/(neet|mbbs|medical)/.test(t)) return "neet";
  if (/(jee|iit)/.test(t)) return "jee";
  if (/sat\b|1500|1600|scholastic/.test(t)) return "sat";
  if (/python/.test(t)) return "python";
  return "custom";
}
