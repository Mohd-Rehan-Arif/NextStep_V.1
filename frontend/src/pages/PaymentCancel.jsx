import { useNavigate } from "react-router-dom";
import { XCircle } from "lucide-react";

export default function PaymentCancel() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAF9] px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center" data-testid="payment-cancel">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100"><XCircle className="h-6 w-6 text-slate-500" /></div>
        <h1 className="mt-4 font-display text-xl font-medium text-slate-900">Checkout cancelled</h1>
        <p className="mt-2 text-sm text-slate-500">No charge was made. Your offer is still available.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => navigate("/upgrade")} data-testid="cancel-retry" className="rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-700">See the offer</button>
          <button onClick={() => navigate("/dashboard")} className="rounded-full border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-400">Not now</button>
        </div>
      </div>
    </div>
  );
}
