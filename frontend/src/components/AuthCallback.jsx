import { useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { Compass } from "lucide-react";

export default function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const processed = useRef(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const hash = location.hash || window.location.hash;
    const sessionId = new URLSearchParams(hash.replace("#", "")).get("session_id");
    if (!sessionId) {
      navigate("/", { replace: true });
      return;
    }

    (async () => {
      try {
        const res = await api.post("/auth/session", { session_id: sessionId });
        setUser(res.data);
        window.history.replaceState(null, "", "/dashboard");
        navigate("/dashboard", { replace: true, state: { user: res.data } });
      } catch {
        setError(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAFAF9]" data-testid="auth-callback">
      <div className="flex items-center gap-2 text-slate-900">
        <Compass className="h-6 w-6 text-brand-600 animate-pulse" aria-hidden="true" />
        <span className="font-display text-lg font-medium">NextStep</span>
      </div>
      {error ? (
        <div className="mt-6 text-center">
          <p className="text-sm text-destructive">Sign-in failed. Please try again.</p>
          <button
            onClick={() => (window.location.href = "/")}
            className="mt-3 text-sm underline text-slate-600"
            data-testid="auth-error-home"
          >
            Back to home
          </button>
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Setting up your workspace…</p>
      )}
    </div>
  );
}
