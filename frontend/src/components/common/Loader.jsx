import { Compass } from "lucide-react";

export default function Loader({ label = "Loading…", full = true }) {
  return (
    <div
      className={`${full ? "min-h-screen" : "py-20"} flex flex-col items-center justify-center bg-[#FAFAF9]`}
      data-testid="loader"
    >
      <div className="relative">
        <div className="h-10 w-10 rounded-full border-2 border-slate-200 border-t-brand-600 animate-spin" />
        <Compass className="absolute inset-0 m-auto h-4 w-4 text-brand-600" aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm text-slate-500">{label}</p>
    </div>
  );
}
