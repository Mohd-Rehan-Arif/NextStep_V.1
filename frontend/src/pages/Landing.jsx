import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Compass, ArrowRight, Route, ListChecks, Sparkles, TrendingUp,
  GraduationCap, Code2, Calculator, Briefcase, Languages, Palette, Flame,
  Star, PlayCircle, Check,
} from "lucide-react";

const REVIEWS = [
  { name: "Aisha K.", role: "SAT aspirant", stars: 5, text: "I finally stopped guessing what to study. The Today's Mission is the only to-do list I actually follow." },
  { name: "Daniel R.", role: "Career switcher", stars: 5, text: "Learning Python felt overwhelming until NextStep sequenced it. The coach nudges are scarily on point." },
  { name: "Meera S.", role: "NEET student", stars: 4, text: "The weak-area prioritization is clutch. My mocks went up and I always know the next step." },
  { name: "Tom B.", role: "Founder", stars: 5, text: "Used it to learn the basics of running a business. Free resources only — no fluff, no upsells." },
];

const DEMO = {
  mission: "SAT 1500+ in 4 months",
  sub: "From ~1100 today · 3 hrs/day · reading prioritized",
  phases: ["Foundation", "Weak-Area Improvement", "Timed Practice", "Full Mock Tests"],
  tasks: [
    { t: "Learn: Heart of Algebra", m: "45 min", type: "Learn" },
    { t: "Watch: Digital SAT Math full course", m: "35 min", type: "Watch" },
    { t: "Practice 20 questions on Algebra", m: "40 min", type: "Practice" },
    { t: "Mini assessment: Reading basics", m: "15 min", type: "Assess" },
  ],
  coach: "Start with Reading — it's your biggest score lever. Lock Heart of Algebra this week, then we tighten timing.",
};

const EXAMPLES = [
  { icon: Calculator, text: "I want to score 1500+ on the SAT in 4 months", tag: "SAT" },
  { icon: GraduationCap, text: "I want to prepare for an exam", tag: "Exam" },
  { icon: Code2, text: "I want to learn Python in 90 days", tag: "Python" },
  { icon: Briefcase, text: "I want to learn how to start a business", tag: "Business" },
  { icon: Languages, text: "I want to become conversational in Spanish", tag: "Spanish" },
  { icon: Palette, text: "I want to learn UI/UX design", tag: "Design" },
];

const HERO_MISSIONS = [
  { title: "Learn quadratic equations", meta: "45 min · Foundation phase", pct: "34%" },
  { title: "Build muscle in 12 weeks", meta: "40 min · Strength base", pct: "22%" },
  { title: "Open your first business", meta: "30 min · Validate the idea", pct: "48%" },
  { title: "Become conversational in Spanish", meta: "25 min · Core 500 words", pct: "61%" },
  { title: "Master Python functions", meta: "50 min · Core programming", pct: "40%" },
  { title: "Design your first UI", meta: "35 min · Layout & spacing", pct: "18%" },
];

const FEATURES = [
  { icon: Route, title: "A real roadmap, not a to-do list", body: "Your goal becomes phases, milestones and topics with clear order and prerequisites — so you always know why you're learning something." },
  { icon: ListChecks, title: "Today's Mission", body: "Every day opens to one clear question: what should I do today? A focused, time-boxed plan that fits the hours you actually have." },
  { icon: Sparkles, title: "A coach that knows your plan", body: "Ask 'why am I behind?' or 'I only have 2 hours today' — and get answers grounded in your real roadmap and progress." },
  { icon: TrendingUp, title: "Adapts as you go", body: "Miss a day or bomb a test? NextStep adjusts your recommendations and tells you exactly what to change." },
];

export default function Landing() {
  const { login } = useAuth();
  const [goal, setGoal] = useState("");
  const [mIdx, setMIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setMIdx((i) => (i + 1) % HERO_MISSIONS.length), 3000);
    return () => clearInterval(t);
  }, []);
  const mission = HERO_MISSIONS[mIdx];
  const [showDemo, setShowDemo] = useState(false);

  const start = (text) => {
    const value = (text || goal).trim();
    if (value) localStorage.setItem("nextstep_goal", value);
    login();
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-slate-900">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-[#FAFAF9]/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900">
              <Compass className="h-4 w-4 text-white" aria-hidden="true" />
            </div>
            <span className="font-display text-lg font-semibold">NextStep</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowDemo(true)}
              data-testid="nav-demo-btn"
              className="hidden rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 sm:inline-flex sm:items-center sm:gap-1.5"
            >
              <PlayCircle className="h-4 w-4" /> See demo
            </button>
            <button
              onClick={() => login()}
              data-testid="nav-signin-btn"
              className="rounded-full bg-slate-900 px-5 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-700"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-60" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:py-28">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-mission-600" />
              The internet has unlimited information. NextStep turns it into a path.
            </div>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              What's your goal?
            </h1>
            <p className="mt-5 max-w-md text-lg text-slate-600">
              Tell us where you want to go. We'll build the path — the milestones, the resources, and exactly what to do today.
            </p>

            <div className="mt-8 max-w-xl">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_4px_12px_rgba(0,0,0,0.05)] sm:flex-row sm:items-center">
                <input
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && start()}
                  placeholder="e.g. I want to score 1500+ on the SAT in 4 months"
                  data-testid="goal-input"
                  className="w-full flex-1 bg-transparent px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  onClick={() => start()}
                  data-testid="goal-submit-btn"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white transition-colors duration-200 hover:bg-slate-700"
                >
                  Build my path
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <button onClick={() => setShowDemo(true)} data-testid="hero-demo-btn" className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 transition-colors hover:text-slate-900">
              <PlayCircle className="h-4 w-4 text-mission-600" /> Watch a 30-second demo
            </button>

            <div className="mt-8">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-slate-400">Or start from an example</p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.tag}
                    onClick={() => start(ex.text)}
                    data-testid={`example-${ex.tag.toLowerCase()}`}
                    className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_4px_12px_rgba(0,0,0,0.05)]"
                  >
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-brand-50 group-hover:text-brand-700">
                      <ex.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm text-slate-700">{ex.text}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="relative hidden lg:col-span-5 lg:block">
            <div className="relative">
              {/* soft ambient glow */}
              <div className="absolute -inset-10 -z-10 rounded-[3rem] bg-gradient-to-tr from-brand-100/70 via-white to-mission-100/70 blur-3xl" aria-hidden="true" />

              {/* framed image */}
              <div className="relative overflow-hidden rounded-[2rem] ring-1 ring-slate-200 shadow-[0_28px_70px_rgba(15,23,42,0.16)]">
                <img
                  src="https://images.unsplash.com/photo-1761639935250-497a2ed363af?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHw0fHxhYnN0cmFjdCUyMGFyY2hpdGVjdHVyZSUyMHN0YWlycyUyMG1pbmltYWwlMjB3aGl0ZXxlbnwwfHx8fDE3ODc2MzQyMzV8MA&ixlib=rb-4.1.0&q=85"
                  alt="A winding path upward"
                  className="h-[540px] w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/25 via-transparent to-transparent" aria-hidden="true" />
              </div>

              {/* top-left: roadmap ready tag */}
              <div className="animate-float-slow absolute -left-5 top-8 flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/90 px-3.5 py-2.5 shadow-lg backdrop-blur-xl">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white"><Route className="h-3.5 w-3.5" /></span>
                <div className="leading-tight">
                  <p className="text-[11px] font-semibold text-slate-900">Roadmap ready</p>
                  <p className="text-[10px] text-slate-400">4 phases · 14 topics</p>
                </div>
              </div>

              {/* top-right: streak pill */}
              <div className="animate-float absolute -right-4 top-20 flex items-center gap-1.5 rounded-full border border-mission-100 bg-white/90 px-3 py-1.5 shadow-lg backdrop-blur-xl">
                <Flame className="h-3.5 w-3.5 text-mission-600" />
                <span className="text-xs font-semibold text-slate-900">12 day streak</span>
              </div>

              {/* mid-right: coach bubble */}
              <div className="animate-float-slow absolute -right-6 top-1/2 flex max-w-[196px] items-start gap-2 rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-lg backdrop-blur-xl">
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-brand-600 text-white"><Sparkles className="h-3 w-3" /></span>
                <p className="text-[11px] leading-snug text-slate-600">“Focus reading first — it's your biggest score lever.”</p>
              </div>

              {/* bottom-left: cycling Today's Mission card */}
              <div className="animate-float absolute -left-6 bottom-10 w-64 rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-xl backdrop-blur-xl" data-testid="hero-mission-card">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-mission-600">Today's Mission</p>
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mission-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-mission-600" />
                  </span>
                </div>
                <div key={mIdx} className="animate-fade-up">
                  <p className="mt-2 text-sm font-semibold text-slate-900">{mission.title}</p>
                  <p className="text-xs text-slate-500">{mission.meta}</p>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-mission-600 transition-all duration-700" style={{ width: mission.pct }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Loop */}
      <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200 bg-white px-6 py-5 text-sm text-slate-500">
          {["Goal", "Understand your level", "Build the roadmap", "Do today's tasks", "Track progress", "Adapt"].map((s, i, arr) => (
            <span key={s} className="flex items-center gap-3">
              <span className="font-medium text-slate-800">{s}</span>
              {i < arr.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Less uncertainty. More progress.</h2>
          <p className="mt-3 text-slate-600">
            Most people don't lack information — they lack a path. NextStep gives you a clear next step every single day.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-7 transition-shadow duration-200 hover:shadow-[0_12px_24px_rgba(0,0,0,0.06)]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                <f.icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-lg font-medium">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Philosophy strip */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-900 p-10 text-white sm:p-14">
          <div className="max-w-2xl">
            <p className="font-display text-2xl font-medium leading-snug sm:text-3xl">
              "Use the best resources available — not the most expensive ones."
            </p>
            <p className="mt-4 text-slate-300">
              NextStep prioritizes high-quality free resources like Khan Academy, official practice tests, NCERT and freeCodeCamp, and only points you to a paid option when it genuinely helps.
            </p>
            <button
              onClick={() => login()}
              data-testid="cta-bottom-btn"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-slate-900 transition-transform duration-200 hover:scale-[1.02]"
            >
              Start with your goal
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Learners are finding their path</h2>
          <p className="mt-3 text-slate-600">Real momentum, less overwhelm.</p>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {REVIEWS.map((r) => (
            <div key={r.name} className="rounded-2xl border border-slate-200 bg-white p-6" data-testid={`review-${r.name.split(" ")[0].toLowerCase()}`}>
              <div className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < r.stars ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">“{r.text}”</p>
              <div className="mt-4">
                <p className="text-sm font-semibold text-slate-900">{r.name}</p>
                <p className="text-xs text-slate-400">{r.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Dialog open={showDemo} onOpenChange={setShowDemo}>
        <DialogContent className="max-w-lg" data-testid="demo-dialog">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="rounded-full bg-mission-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-mission-700">Demo</span>
              A real NextStep plan
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-900 p-4 text-white">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-mission-600">Mission</p>
              <p className="mt-1 font-display text-lg font-semibold">{DEMO.mission}</p>
              <p className="text-xs text-slate-300">{DEMO.sub}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {DEMO.phases.map((p, i) => (
                <span key={p} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  <span className="font-mono text-slate-400">{i + 1}</span>{p}
                </span>
              ))}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Today's Mission</p>
              <div className="mt-2 space-y-2">
                {DEMO.tasks.map((t) => (
                  <div key={t.t} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5">
                    <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full border border-slate-300"><Check className="h-3 w-3 text-slate-300" /></span>
                    <span className="flex-1 text-sm text-slate-700">{t.t}</span>
                    <span className="font-mono text-xs text-slate-400">{t.m}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-brand-50/60 p-3">
              <Sparkles className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
              <p className="text-xs leading-relaxed text-slate-600">{DEMO.coach}</p>
            </div>
            <button onClick={() => { setShowDemo(false); login(); }} data-testid="demo-cta" className="w-full rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700">Build my own plan</button>
          </div>
        </DialogContent>
      </Dialog>

      <footer className="border-t border-slate-200 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 text-xs text-slate-400 sm:flex-row sm:px-8">
          <span>© {new Date().getFullYear()} NextStep. An AI Goal Navigator.</span>
          <span>Guidance only — no outcome is ever guaranteed.</span>
        </div>
      </footer>
    </div>
  );
}
