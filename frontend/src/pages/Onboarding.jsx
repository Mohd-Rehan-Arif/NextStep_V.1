import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import api from "../lib/api";
import { detectTemplate, TEMPLATE_META } from "../lib/meta";
import Loader from "../components/common/Loader";
import {
  Compass, ArrowRight, ArrowLeft, Calculator, GraduationCap, FlaskConical, Code2, Target, Check, RotateCcw,
} from "lucide-react";

const TEMPLATE_OPTIONS = [
  { key: "sat", label: "SAT", Icon: Calculator },
  { key: "jee", label: "JEE Main", Icon: GraduationCap },
  { key: "neet", label: "NEET", Icon: FlaskConical },
  { key: "python", label: "Learn Python", Icon: Code2 },
  { key: "custom", label: "Something else", Icon: Target },
];

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const LEARNING_STYLES = ["Video", "Reading", "Hands-on", "Mixed"];
const DAYS = [3, 4, 5, 6, 7];

const Chip = ({ active, onClick, children, testid }) => (
  <button
    type="button"
    onClick={onClick}
    data-testid={testid}
    className={`rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 ${
      active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
    }`}
  >
    {children}
  </button>
);

export default function Onboarding() {
  const navigate = useNavigate();
  const [gate, setGate] = useState(true); // check for existing active goal
  const [step, setStep] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [archived, setArchived] = useState([]);

  useEffect(() => {
    api.get("/goals?status=archived").then((r) => setArchived(r.data.goals || [])).catch(() => {});
  }, []);

  const reopenMission = async (id) => {
    try {
      await api.post(`/goals/${id}/reopen`);
      toast.success("Mission reopened");
      navigate("/dashboard", { replace: true });
    } catch {
      toast.error("Couldn't reopen mission");
    }
  };

  const initialGoal = typeof window !== "undefined" ? localStorage.getItem("nextstep_goal") || "" : "";
  const [form, setForm] = useState(() => {
    const tkey = detectTemplate(initialGoal);
    return {
      raw_goal: initialGoal,
      template_key: tkey,
      target_outcome: "",
      target_score: "",
      deadline: "",
      current_level: "Intermediate",
      current_score: "",
      weak_areas: [],
      previous_prep: "",
      experience: "Beginner",
      desired_outcome: "",
      learning_style: "Mixed",
      study_minutes_per_day: 120,
      days_per_week: 6,
    };
  });

  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const isNew = params.get("new") === "1";

  useEffect(() => {
    if (isNew) {
      setGate(false);
      return;
    }
    api.get("/goals/active")
      .then((res) => {
        if (res.data?.goal) navigate("/dashboard", { replace: true });
        else setGate(false);
      })
      .catch(() => setGate(false));
  }, [navigate, isNew]);

  const meta = TEMPLATE_META[form.template_key] || TEMPLATE_META.custom;
  const isExam = meta.category === "exam";
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleWeak = (a) =>
    setForm((f) => ({
      ...f,
      weak_areas: f.weak_areas.includes(a) ? f.weak_areas.filter((x) => x !== a) : [...f.weak_areas, a],
    }));

  const steps = ["Your goal", "Target & timeline", isExam ? "Where you are" : "Your experience", "Your schedule"];

  const canNext = useMemo(() => {
    if (step === 0) return form.raw_goal.trim().length > 3;
    return true;
  }, [step, form.raw_goal]);

  const submit = async () => {
    setGenerating(true);
    try {
      const payload = {
        raw_goal: form.raw_goal.trim(),
        template_key: form.template_key,
        category: meta.category,
        target_outcome: isExam ? form.target_score || form.target_outcome : form.desired_outcome || form.target_outcome,
        deadline: form.deadline || null,
        current_level: isExam ? form.current_level : form.experience,
        study_minutes_per_day: Number(form.study_minutes_per_day),
        days_per_week: Number(form.days_per_week),
        current_score: form.current_score || null,
        target_score: form.target_score || null,
        weak_areas: form.weak_areas,
        previous_prep: form.previous_prep || null,
        experience: form.experience,
        desired_outcome: form.desired_outcome || null,
        learning_style: form.learning_style,
      };
      await api.post("/goals", payload);
      localStorage.removeItem("nextstep_goal");
      toast.success("Your plan is ready");
      navigate("/dashboard", { replace: true });
    } catch (e) {
      setGenerating(false);
      if (e?.response?.status === 402) {
        toast.error("Upgrade to Pro to add more missions");
        navigate("/upgrade");
        return;
      }
      toast.error("Couldn't build your plan. Please try again.");
    }
  };

  if (gate) return <Loader label="Getting things ready…" />;

  if (generating) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAF9] px-6 text-center">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-2 border-slate-200 border-t-brand-600 animate-spin" />
          <Compass className="absolute inset-0 m-auto h-5 w-5 text-brand-600" aria-hidden="true" />
        </div>
        <h2 className="mt-6 font-display text-xl font-medium text-slate-900">Building your path…</h2>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Mapping your goal into phases, milestones and today's first tasks. This takes a few seconds.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <div className="mx-auto max-w-2xl px-5 py-10 sm:px-8 sm:py-16">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
            <Compass className="h-4 w-4 text-white" aria-hidden="true" />
          </div>
          <span className="font-display text-lg font-semibold">NextStep</span>
        </div>

        {/* Progress */}
        <div className="mt-8 flex items-center gap-2">
          {steps.map((s, i) => (
            <div key={s} className="flex flex-1 items-center gap-2">
              <div className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= step ? "bg-slate-900" : "bg-slate-200"}`} />
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs font-medium uppercase tracking-[0.12em] text-slate-400">
          Step {step + 1} of {steps.length} · {steps[step]}
        </p>

        {archived.length > 0 && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4" data-testid="onboarding-archived">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Reopen an archived mission</p>
            <div className="mt-2 space-y-1.5">
              {archived.map((g) => (
                <div key={g.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{g.mission_title}</span>
                    <span className="block text-xs text-slate-400 capitalize">{g.category} · {g.percent}%</span>
                  </span>
                  <button
                    onClick={() => reopenMission(g.id)}
                    data-testid={`onboarding-reopen-${g.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-900"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Reopen
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8" data-testid={`onboarding-step-${step}`}>
          {step === 0 && (
            <div>
              <h1 className="font-display text-2xl font-semibold text-slate-900">What do you want to achieve?</h1>
              <p className="mt-1.5 text-sm text-slate-500">Describe your goal in your own words.</p>
              <textarea
                value={form.raw_goal}
                onChange={(e) => set("raw_goal", e.target.value) || set("template_key", detectTemplate(e.target.value))}
                onBlur={() => set("template_key", detectTemplate(form.raw_goal))}
                rows={3}
                data-testid="onboarding-goal-input"
                placeholder="e.g. I want to score 1500+ on the SAT in 4 months"
                className="mt-5 w-full resize-none rounded-lg border border-slate-200 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              />
              <p className="mt-6 text-sm font-medium text-slate-700">What are you working toward?</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {TEMPLATE_OPTIONS.map((t) => (
                  <Chip key={t.key} active={form.template_key === t.key} onClick={() => set("template_key", t.key)} testid={`template-${t.key}`}>
                    <span className="inline-flex items-center gap-2"><t.Icon className="h-4 w-4" aria-hidden="true" />{t.label}</span>
                  </Chip>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="font-display text-2xl font-semibold text-slate-900">Your target & timeline</h1>
              <p className="mt-1.5 text-sm text-slate-500">We'll pace your plan to hit this.</p>
              <div className="mt-6 space-y-5">
                <div>
                  <label className="text-sm font-medium text-slate-700">{isExam ? "Target score / rank / percentile" : "What does success look like?"}</label>
                  <input
                    value={isExam ? form.target_score : form.desired_outcome}
                    onChange={(e) => set(isExam ? "target_score" : "desired_outcome", e.target.value)}
                    data-testid="onboarding-target-input"
                    placeholder={isExam ? "e.g. 1500+" : "e.g. Build and ship a small app"}
                    className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Deadline (optional)</label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => set("deadline", e.target.value)}
                    data-testid="onboarding-deadline-input"
                    className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                  />
                  <p className="mt-1.5 text-xs text-slate-400">No hard deadline? Leave this blank and we'll estimate one.</p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && isExam && (
            <div>
              <h1 className="font-display text-2xl font-semibold text-slate-900">Where are you now?</h1>
              <p className="mt-1.5 text-sm text-slate-500">This shapes where you start and what we emphasize.</p>
              <div className="mt-6 space-y-6">
                <div>
                  <p className="text-sm font-medium text-slate-700">Current level</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {LEVELS.map((l) => (
                      <Chip key={l} active={form.current_level === l} onClick={() => set("current_level", l)} testid={`level-${l.toLowerCase()}`}>{l}</Chip>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700">Current / mock score (optional)</label>
                  <input
                    value={form.current_score}
                    onChange={(e) => set("current_score", e.target.value)}
                    data-testid="onboarding-current-score"
                    placeholder="e.g. 1100"
                    className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                  />
                </div>
                {meta.areas.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-slate-700">Weak areas (we'll prioritize these)</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {meta.areas.map((a) => (
                        <Chip key={a} active={form.weak_areas.includes(a)} onClick={() => toggleWeak(a)} testid={`weak-${a}`}>
                          <span className="capitalize">{a}</span>
                          {form.weak_areas.includes(a) && <Check className="ml-1 inline h-3.5 w-3.5" />}
                        </Chip>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium text-slate-700">Previous preparation (optional)</label>
                  <textarea
                    value={form.previous_prep}
                    onChange={(e) => set("previous_prep", e.target.value)}
                    rows={2}
                    data-testid="onboarding-previous-prep"
                    placeholder="e.g. Finished class 11 syllabus, some self-study"
                    className="mt-2 w-full resize-none rounded-lg border border-slate-200 p-3 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && !isExam && (
            <div>
              <h1 className="font-display text-2xl font-semibold text-slate-900">Your experience</h1>
              <p className="mt-1.5 text-sm text-slate-500">We'll start you at the right level.</p>
              <div className="mt-6 space-y-6">
                <div>
                  <p className="text-sm font-medium text-slate-700">Current experience</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {LEVELS.map((l) => (
                      <Chip key={l} active={form.experience === l} onClick={() => set("experience", l)} testid={`exp-${l.toLowerCase()}`}>{l}</Chip>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">How do you learn best?</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {LEARNING_STYLES.map((l) => (
                      <Chip key={l} active={form.learning_style === l} onClick={() => set("learning_style", l)} testid={`style-${l.toLowerCase()}`}>{l}</Chip>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="font-display text-2xl font-semibold text-slate-900">Your schedule</h1>
              <p className="mt-1.5 text-sm text-slate-500">Be honest — we'll fit the plan to your real life.</p>
              <div className="mt-7 space-y-8">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-700">Study time per day</p>
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      {Math.floor(form.study_minutes_per_day / 60)}h {form.study_minutes_per_day % 60 ? `${form.study_minutes_per_day % 60}m` : ""}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={360}
                    step={15}
                    value={form.study_minutes_per_day}
                    onChange={(e) => set("study_minutes_per_day", Number(e.target.value))}
                    data-testid="onboarding-study-time"
                    className="mt-4 w-full accent-slate-900"
                  />
                  <div className="mt-1 flex justify-between text-xs text-slate-400"><span>30 min</span><span>6 hours</span></div>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">Days per week</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {DAYS.map((d) => (
                      <Chip key={d} active={form.days_per_week === d} onClick={() => set("days_per_week", d)} testid={`days-${d}`}>{d} days</Chip>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Nav */}
          <div className="mt-8 flex items-center justify-between">
            <button
              onClick={() => (step === 0 ? navigate(isNew ? "/missions" : "/") : setStep((s) => s - 1))}
              data-testid="onboarding-back"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
            </button>
            {step < steps.length - 1 ? (
              <button
                onClick={() => canNext && setStep((s) => s + 1)}
                disabled={!canNext}
                data-testid="onboarding-next"
                className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-700 disabled:opacity-40"
              >
                Continue <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                onClick={submit}
                data-testid="onboarding-generate"
                className="inline-flex items-center gap-2 rounded-full bg-mission-600 px-6 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-mission-700"
              >
                Build my plan <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
