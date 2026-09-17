import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { enableDemo, DEMO_USER } from "../lib/demoData";
import { useAuth } from "../context/AuthContext";
import Loader from "./common/Loader";

// Turns on read-only demo mode and drops the user straight into the real
// dashboard via in-app navigation (no full reload, no auth round-trip).
export default function DemoEntry() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    enableDemo();
    setUser(DEMO_USER);
    navigate("/dashboard", { replace: true });
  }, [setUser, navigate]);
  return <Loader label="Loading the interactive demo…" />;
}
