import { createContext, useContext } from "react";

// Shared active-goal summary + refresher, provided by the app Layout.
export const GoalContext = createContext(null);

export const useGoal = () => {
  const ctx = useContext(GoalContext);
  if (!ctx) throw new Error("useGoal must be used within GoalContext");
  return ctx;
};
