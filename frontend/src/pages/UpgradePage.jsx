import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/sonner";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Compass, Check, Sparkles, Rocket, MessageSquareText, Dumbbell, ArrowLeft, Crown } from "lucide-react";

const PERKS = [
  { Icon: Rocket, text: "Unlimited missions — run every goal at once" },
  { Icon: MessageSquareText, text: "Unlimited AI coach conversations" },
  { Icon: Dumbbell, text: "Unlimited Practice sets — flashcards & MCQs" },
  { Icon: Sparkles, text: "Unlimited fresh resource picks per topic" },
];

export default function UpgradePage() {
  const { user, checkAuth } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(Date.now());
  const offer = user?.offer || { active: true, price: 2.99, regular_price: 4.99, expires_at: new Date(Date.now() + 864e5).toISOString() };

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const ms = Math.max(0, new Date(offer.expires_at).getTime() - now);
  const hh = String(Math.floor(ms / 3.6e6)).padStart(2, "0");
  const mm = String(Math.floor((ms % 3.6e6) / 6e4)).padStart(2, "0");
  const ss = String(Math.floor((ms % 6e4) / 1000)).padStart(2, "0");
  const active = offer.active && ms > 0;
  const price = active ? 2.99 : (offer.regular_price || 4.99);

  const subscribe = async () => {
    setLoading(true);
    try {
      const res = await api.post("/payments/checkout", { origin_url: window.location.origin });
      window.location.href = res.data.checkout_url;
    } catch {
      toast.error("Couldn't start checkout. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <div className="mx-auto max-w-lg px-5 py-10 sm:py-16">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900" data-testid="upgrade-back">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <div className="mt-6 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900"><Compass className="h-4 w-4 text-white" /></div>
          <span className="font-display text-lg font-semibold">NextStep</span>
        </div>

        {user?.entitled ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center" data-testid="already-pro">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50"><Crown className="h-6 w-6 text-emerald-600" /></div>
            <h1 className="mt-4 font-display text-2xl font-semibold text-slate-900">You're on Pro</h1>
            <p className="mt-2 text-sm text-slate-500">Enjoy unlimited missions, coaching, practice and resources.</p>
            <button onClick={() => navigate("/dashboard")} className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700">Go to dashboard</button>
          </div>
        ) : (
          <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.06)]">
            <div className="bg-slate-900 p-8 text-white">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-mission-600" />
                <span className="font-display text-lg font-semibold">NextStep Pro</span>
              </div>
              {active && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-mission-600 px-3 py-1 text-xs font-semibold" data-testid="offer-timer">
                  50% OFF · ends in <span className="font-mono tabular-nums">{hh}:{mm}:{ss}</span>
                </div>
              )}
              <div className="mt-5 flex items-end gap-2">
                {active && <span className="text-lg text-slate-400 line-through">${(offer.regular_price || 4.99).toFixed(2)}</span>}
                <span className="font-display text-5xl font-semibold" data-testid="pro-price">${price.toFixed(2)}</span>
                <span className="mb-1 text-slate-300">/ month</span>
              </div>
              {active && <p className="mt-1 text-xs text-slate-400">Then ${(offer.regular_price || 4.99).toFixed(2)}/month after the offer ends.</p>}
            </div>

            <div className="p-8">
              <ul className="space-y-3">
                {PERKS.map((p) => (
                  <li key={p.text} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-brand-50 text-brand-700"><p.Icon className="h-4 w-4" /></span>
                    <span className="text-sm text-slate-700">{p.text}</span>
                    <Check className="ml-auto h-4 w-4 text-emerald-500" />
                  </li>
                ))}
              </ul>
              <button onClick={subscribe} disabled={loading} data-testid="subscribe-btn" className="mt-7 w-full rounded-full bg-mission-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-mission-700 disabled:opacity-50">
                {loading ? "Starting checkout…" : `Subscribe for $${price.toFixed(2)}/mo`}
              </button>
              <p className="mt-3 text-center text-xs text-slate-400">Secure checkout via Stripe · Test mode · Card 4242 4242 4242 4242</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
