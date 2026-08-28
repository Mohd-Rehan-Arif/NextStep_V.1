import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { CheckCircle2, XCircle, Loader2, Crown } from "lucide-react";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const [state, setState] = useState("checking"); // checking | paid | failed
  const tries = useRef(0);

  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get("session_id");
    if (!sid) { setState("failed"); return; }
    let timer;
    const poll = async () => {
      tries.current += 1;
      try {
        const res = await api.get(`/payments/status/${sid}`);
        if (res.data.payment_status === "paid") {
          setState("paid");
          await checkAuth();
          return;
        }
        if (["failed", "expired"].includes(res.data.payment_status)) { setState("failed"); return; }
      } catch { /* keep trying */ }
      if (tries.current >= 10) { setState("failed"); return; }
      timer = setTimeout(poll, 2000);
    };
    poll();
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9] px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center" data-testid="payment-success">
        {state === "checking" && (<>
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-brand-600" />
          <h1 className="mt-4 font-display text-xl font-medium text-slate-900">Confirming your payment…</h1>
          <p className="mt-2 text-sm text-slate-500">Hang tight, this only takes a moment.</p>
        </>)}
        {state === "paid" && (<>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50"><Crown className="h-6 w-6 text-emerald-600" /></div>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-900">Welcome to Pro! 🎉</h1>
          <p className="mt-2 text-sm text-slate-500">You now have unlimited missions, coaching, practice and resources.</p>
          <button onClick={() => navigate("/dashboard")} data-testid="success-continue" className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700">Start exploring</button>
        </>)}
        {state === "failed" && (<>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50"><XCircle className="h-6 w-6 text-rose-500" /></div>
          <h1 className="mt-4 font-display text-xl font-medium text-slate-900">We couldn't confirm the payment</h1>
          <p className="mt-2 text-sm text-slate-500">If you were charged, it'll activate shortly. You can also try again.</p>
          <button onClick={() => navigate("/upgrade")} className="mt-6 rounded-full bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700">Back to upgrade</button>
        </>)}
      </div>
    </div>
  );
}
