export default function StatCard({ icon: Icon, label, value, hint, accent = "text-slate-900", testid }) {
  return (
    <div
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow duration-200 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)]"
      data-testid={testid}
    >
      <div className="flex items-center gap-2 text-slate-500">
        {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
        <span className="text-xs font-medium uppercase tracking-[0.12em]">{label}</span>
      </div>
      <div className={`mt-3 font-display text-2xl font-semibold ${accent}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}
