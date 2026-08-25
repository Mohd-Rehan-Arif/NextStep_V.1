export default function EmptyState({ icon: Icon, title, description, action, testid }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/60 px-6 py-16 text-center"
      data-testid={testid || "empty-state"}
    >
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
          <Icon className="h-5 w-5 text-slate-500" aria-hidden="true" />
        </div>
      )}
      <h3 className="font-display text-lg font-medium text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
