import { useEffect, useRef, useState } from "react";
import { API } from "../lib/api";
import api from "../lib/api";
import { isDemo, demoCoachReply } from "../lib/demoData";
import { useGoal } from "../context/GoalContext";
import { Sparkles, Send, Compass } from "lucide-react";

const SUGGESTIONS = [
  "What should I do today?",
  "Why might I fall behind?",
  "What should I study next?",
  "I only have 2 hours today. Adjust my plan.",
];

export default function CoachPage() {
  const { summary, goalId } = useGoal();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    api.get(`/goals/${goalId}/coach/messages`)
      .then((res) => setMessages(res.data.messages || []))
      .catch(() => setMessages([]))
      .finally(() => setLoaded(true));
  }, [goalId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  const send = async (text) => {
    const msg = (text || input).trim();
    if (!msg || streaming) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: msg }, { role: "assistant", content: "" }]);
    setStreaming(true);

    // Demo mode: stream a canned, plan-aware reply with zero backend / credits.
    if (isDemo()) {
      const full = demoCoachReply(msg);
      const words = full.split(" ");
      let acc = "";
      for (let i = 0; i < words.length; i++) {
        acc += (i ? " " : "") + words[i];
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: acc };
          return copy;
        });
        // eslint-disable-next-line no-await-in-loop
        await new Promise((r) => setTimeout(r, 28));
      }
      setStreaming(false);
      return;
    }

    try {
      const res = await fetch(`${API}/goals/${goalId}/coach`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      if (!res.body) throw new Error("no stream");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "assistant", content: acc };
          return copy;
        });
      }
    } catch {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "assistant", content: "I couldn't reach the model just now. Please try again." };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className="animate-fade-up flex h-[calc(100vh-8rem)] flex-col">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white"><Sparkles className="h-4 w-4" /></span>
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">AI Coach</h1>
          <p className="text-sm text-slate-500">Grounded in your goal, roadmap and progress — not a generic chatbot.</p>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="mt-6 flex-1 space-y-4 overflow-y-auto thin-scroll pr-1" data-testid="coach-messages">
        {loaded && messages.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-sm text-slate-600">{summary.coach_insight}</p>
            <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-400">Try asking</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} data-testid={`coach-suggestion`} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`} data-testid={`coach-msg-${m.role}`}>
            {m.role === "assistant" && (
              <span className="mr-2 mt-1 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-slate-900 text-white"><Compass className="h-3.5 w-3.5" /></span>
            )}
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              m.role === "user" ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700"
            }`}>
              {m.content || (streaming && i === messages.length - 1 ? <span className="inline-flex gap-1"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-400" /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-400" style={{ animationDelay: "150ms" }} /><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-400" style={{ animationDelay: "300ms" }} /></span> : "")}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="mt-4 flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          rows={1}
          placeholder="Ask your coach anything about your plan…"
          data-testid="coach-input"
          className="max-h-32 flex-1 resize-none bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        <button
          onClick={() => send()}
          disabled={streaming || !input.trim()}
          data-testid="coach-send"
          className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-slate-700 disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
