import { useEffect, useMemo, useState } from "react";
import api from "../lib/api";
import { useGoal } from "../context/GoalContext";
import Loader from "../components/common/Loader";
import {
  RefreshCw, Loader2, CheckCircle2, XCircle, Lightbulb, RotateCw, Layers, ListChecks, Sparkles,
} from "lucide-react";

function Flashcard({ card, index }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      onClick={() => setFlipped((f) => !f)}
      data-testid={`flashcard-${index}`}
      className="group relative h-44 w-full rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all duration-200 hover:border-slate-300 hover:shadow-[0_8px_20px_rgba(0,0,0,0.05)]"
      style={{ animation: `fade-up 0.35s ease-out both`, animationDelay: `${index * 45}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{flipped ? "Answer" : "Prompt"}</span>
        <RotateCw className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
      </div>
      <p className={`mt-3 text-sm leading-relaxed ${flipped ? "text-slate-600" : "font-medium text-slate-900"}`}>
        {flipped ? card.back : card.front}
      </p>
      {!flipped && <span className="absolute bottom-4 left-6 text-xs text-slate-400">Tap to reveal</span>}
    </button>
  );
}

function MCQ({ q, index }) {
  const [selected, setSelected] = useState(null);
  const answered = selected !== null;
  const isCorrect = selected === q.correct_index;

  const optClass = (i) => {
    if (!answered) return "border-slate-200 bg-white hover:border-slate-400";
    if (i === q.correct_index) return "border-emerald-500 bg-emerald-50";
    if (i === selected) return "border-rose-400 bg-rose-50";
    return "border-slate-200 bg-white opacity-60";
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6" data-testid={`mcq-${index}`} style={{ animation: `fade-up 0.35s ease-out both`, animationDelay: `${index * 60}ms` }}>
      <div className="flex items-start gap-2">
        <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{index + 1}</span>
        <p className="text-sm font-medium leading-snug text-slate-900">{q.question}</p>
      </div>

      <div className="mt-4 space-y-2">
        {q.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => !answered && setSelected(i)}
            disabled={answered}
            data-testid={`mcq-${index}-option-${i}`}
            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition-all duration-200 ${optClass(i)}`}
          >
            <span className={`flex h-5 w-5 flex-none items-center justify-center rounded-full border text-[11px] font-semibold ${answered && i === q.correct_index ? "border-emerald-500 text-emerald-600" : answered && i === selected ? "border-rose-400 text-rose-500" : "border-slate-300 text-slate-500"}`}>
              {String.fromCharCode(65 + i)}
            </span>
            <span className="flex-1 text-slate-700">{opt}</span>
            {answered && i === q.correct_index && <CheckCircle2 className="h-4 w-4 flex-none text-emerald-500" />}
            {answered && i === selected && i !== q.correct_index && <XCircle className="h-4 w-4 flex-none text-rose-500" />}
          </button>
        ))}
      </div>

      {answered && (
        <div className="mt-4 space-y-3" data-testid={`mcq-${index}-feedback`}>
          <div className={`flex items-center gap-2 text-sm font-semibold ${isCorrect ? "text-emerald-600" : "text-rose-600"}`}>
            {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {isCorrect ? "Correct!" : "Not quite."}
          </div>

          {!isCorrect && (
            <div className="rounded-lg border border-rose-100 bg-rose-50/60 p-3 text-xs leading-relaxed text-slate-700">
              <span className="font-semibold text-rose-700">Why “{q.options[selected]}” is wrong: </span>
              {q.option_explanations?.[selected] || "That option doesn't match the concept being tested."}
            </div>
          )}

          <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-3 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-emerald-700">Correct answer — {q.options[q.correct_index]}: </span>
            {q.explanation || q.option_explanations?.[q.correct_index] || "This is the option that fits the concept."}
          </div>

          {q.key_concept && (
            <div className="flex items-start gap-1.5 rounded-lg bg-brand-50/60 p-3 text-xs leading-relaxed text-slate-700">
              <Lightbulb className="mt-0.5 h-3.5 w-3.5 flex-none text-brand-600" />
              <span><span className="font-semibold text-brand-700">Key concept: </span>{q.key_concept}</span>
            </div>
          )}

          {!isCorrect && (
            <button onClick={() => setSelected(null)} data-testid={`mcq-${index}-retry`} className="text-xs font-medium text-slate-500 hover:text-slate-900">Try again</button>
          )}
        </div>
      )}
    </div>
  );
}

export default function PracticePage() {
  const { goalId } = useGoal();
  const [goal, setGoal] = useState(null);
  const [topicId, setTopicId] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("flashcards");

  useEffect(() => {
    api.get(`/goals/${goalId}`).then((res) => {
      setGoal(res.data);
      const completed = new Set(res.data.completed_activities || []);
      let firstId = null, firstIncomplete = null;
      res.data.phases.forEach((ph) => ph.milestones.forEach((ms) => ms.topics.forEach((t) => {
        if (!firstId) firstId = t.id;
        const done = t.activities.every((a) => completed.has(a.id));
        if (!done && !firstIncomplete) firstIncomplete = t.id;
      })));
      setTopicId(firstIncomplete || firstId || "");
    }).catch(() => setGoal(null));
  }, [goalId]);

  const load = async (tid, refresh = false) => {
    setLoading(true);
    setData(null);
    try {
      const res = await api.get(`/goals/${goalId}/topics/${tid}/practice${refresh ? "?refresh=true" : ""}`);
      setData(res.data.practice);
    } catch {
      setData({ flashcards: [], mcqs: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (topicId) load(topicId); /* eslint-disable-next-line */ }, [topicId]);

  const topics = useMemo(() => {
    if (!goal) return [];
    const out = [];
    goal.phases.forEach((ph) => ph.milestones.forEach((ms) => ms.topics.forEach((t) => out.push({ id: t.id, title: t.title, phase: ph.name }))));
    return out;
  }, [goal]);

  if (!goal) return <Loader full={false} label="Loading practice…" />;

  const flashcards = data?.flashcards || [];
  const mcqs = data?.mcqs || [];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-slate-900">Practice</h1>
          <p className="mt-1.5 max-w-xl text-sm text-slate-500">Lock in a topic with flashcards, then test yourself with MCQs that explain every answer.</p>
        </div>
        <button onClick={() => load(topicId, true)} disabled={loading} data-testid="practice-refresh" className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> New set
        </button>
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-medium uppercase tracking-wide text-slate-400">Topic</label>
        <select
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
          data-testid="practice-topic-select"
          className="mt-2 w-full rounded-lg border border-slate-200 p-2.5 text-sm text-slate-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        >
          {topics.map((t) => <option key={t.id} value={t.id}>{t.phase} · {t.title}</option>)}
        </select>
      </div>

      <div className="mt-5 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1">
        <button onClick={() => setTab("flashcards")} data-testid="practice-tab-flashcards" className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${tab === "flashcards" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"}`}>
          <Layers className="h-4 w-4" /> Flashcards {flashcards.length > 0 && <span className="opacity-60">({flashcards.length})</span>}
        </button>
        <button onClick={() => setTab("mcqs")} data-testid="practice-tab-mcqs" className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${tab === "mcqs" ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"}`}>
          <ListChecks className="h-4 w-4" /> MCQs {mcqs.length > 0 && <span className="opacity-60">({mcqs.length})</span>}
        </button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/60 py-20 text-center" data-testid="practice-loading">
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
            <p className="mt-3 text-sm text-slate-500">Building your practice set for this topic…</p>
          </div>
        ) : tab === "flashcards" ? (
          flashcards.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="flashcards-grid">
              {flashcards.map((c, i) => <Flashcard key={i} card={c} index={i} />)}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 bg-white/60 p-10 text-center text-sm text-slate-500">No flashcards yet — try New set.</p>
          )
        ) : mcqs.length > 0 ? (
          <div className="space-y-4" data-testid="mcqs-list">
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-brand-600" /> Pick an answer to see instant feedback — what's right, what's wrong, and why.
            </div>
            {mcqs.map((q, i) => <MCQ key={i} q={q} index={i} />)}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-200 bg-white/60 p-10 text-center text-sm text-slate-500">No questions yet — try New set.</p>
        )}
      </div>
    </div>
  );
}
