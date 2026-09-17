import { Sparkles, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { disableDemo } from "../lib/demoData";

export default function DemoBanner() {
  const { login } = useAuth();

  const exit = () => {
    disableDemo();
    window.location.href = "/";
  };

  return (
    <div
      data-testid="demo-banner"
      className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-b border-mission-100 bg-mission-50 px-4 py-2 text-center text-xs text-mission-700"
    >
      <span className="inline-flex items-center gap-1.5 font-medium">
        <Sparkles className="h-3.5 w-3.5" /> You're exploring the interactive demo — click around freely, nothing is saved.
      </span>
      <span className="flex items-center gap-2">
        <button
          onClick={() => login()}
          data-testid="demo-signup-btn"
          className="rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-slate-700"
        >
          Sign up free
        </button>
        <button
          onClick={exit}
          data-testid="demo-exit-btn"
          className="inline-flex items-center gap-1 rounded-full border border-mission-200 px-3 py-1 text-[11px] font-semibold text-mission-700 transition-colors hover:bg-white"
        >
          <X className="h-3 w-3" /> Exit demo
        </button>
      </span>
    </div>
  );
}
