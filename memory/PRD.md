# NextStep — Product Requirements Document

## Original Problem Statement
Build "NextStep", an AI Goal Navigator for students and lifelong learners. It converts a natural-language
goal (e.g. "I want to score 1500+ on the SAT in 4 months") into an actionable, personalized learning
roadmap. Core loop: Goal → understand current level → break into milestones → build roadmap → recommend
resources → generate today's tasks → track progress → adapt. Must feel like a polished startup product
(Linear/Notion/Stripe vibe), not a school project. MVP scope; extensible architecture for more exams/skills.

## User Choices (locked)
- AI model: **OpenAI gpt-5.4** via Emergent LLM universal key (emergentintegrations).
- Auth: **Emergent-managed Google OAuth** (cookie session + Bearer fallback).
- Roadmap: **AI-personalized copy on top of seeded templates** for SAT/JEE/NEET/Python; AI-generated for custom goals.
- Theme: **Clean & minimal light** (Cabinet Grotesk / IBM Plex Sans / JetBrains Mono; monochrome + indigo accent + mission orange).
- Priorities: Goal→Roadmap→Today's Mission first; adaptive planning; contextual coach; free-first resources; extensibility.

## Architecture
- **Frontend**: React 19 + React Router 7, Tailwind, shadcn/ui, framer-motion, recharts, lucide-react.
  - Contexts: `AuthContext` (session), `GoalContext` (active goal summary + refresh via `Layout`).
  - Pages: Landing, Onboarding (4-step adaptive), Dashboard (Today's Mission), My Goal, Roadmap, Today's Tasks, Resources, AI Coach, Progress.
  - Auth callback handled synchronously in `App.js` via `useLocation().hash`.
- **Backend**: FastAPI, modular — `db.py`, `models.py`, `templates.py` (seed data), `logic.py` (business rules),
  `ai_service.py` (LLM), `auth.py`, `goals.py`, `coach.py`. All routes under `/api`.
- **Data (MongoDB)**: `users`, `user_sessions`, `goals` (embedded phases>milestones>topics>activities + resources +
  completed_activities + assessments + adaptations), `coach_messages`. UUID ids, `{_id:0}` projections.
- **AI layer** separated from data/logic: mission copy, custom-goal roadmap generation, streaming coach, adaptation explanations.

## Personas
- Exam aspirant (SAT/JEE/NEET) wanting a paced plan from current score to target.
- Skill learner (Python / custom) wanting structure and a daily focus.

## Core Requirements (static)
1. Natural-language goal entry + example cards.
2. Adaptive onboarding (goal, target, deadline, level/score, weak areas or experience, study time, days/week).
3. Personalized roadmap: phases → milestones → topics (with why, prerequisites, estimated time, activities).
4. Today's Mission: ordered, time-boxed daily tasks answering "what should I do today?".
5. Free-first resource recommendations with rationale.
6. Contextual AI coach grounded in the user's plan/progress.
7. Progress tracking + pace; rule-based adaptation (less time, missed/behind, assessment review/accelerate).
8. Polished, responsive light UI with empty/loading/error states. No guaranteed-outcome claims.

## Implemented (2026-06)
- ✅ Google OAuth (session cookie + bearer), protected routing, logout.
- ✅ Seeded templates + free-first resource library for SAT, JEE, NEET, Python (+ generic fallback).
- ✅ Goal creation: weak-area prioritization, deterministic roadmap build, activity expansion, AI mission copy + first coach insight.
- ✅ Custom goals via gpt-5.4 roadmap generation with safe fallback.
- ✅ Today's Mission (budget-packed), activity completion → live progress, time-adjust (less_time) adaptation.
- ✅ Assessment logging → rule-based review/accelerate + AI explanation; "fell behind" adaptation.
- ✅ Contextual streaming AI coach (persists user+assistant atomically), history.
- ✅ Roadmap timeline UI, Resources with filters, Progress (ring + pace + phase chart + assessment history), My Goal + restart.
- ✅ Tested: backend 17/17 pytest pass; all frontend flows pass (testing agent iteration_1).

## Backlog / Future Work
- **P1**: Multiple concurrent goals per user; day-by-day scheduled plan (calendar) instead of single "today" pack.
- **P1**: Persist per-day completion history for streaks and a real burn-down chart.
- **P2**: Live resource enrichment (YouTube/search APIs) layered onto the existing resource data model.
- **P2**: Richer adaptive engine (spaced repetition, difficulty scaling from assessment trends).
- **P2**: More exam/skill templates (Gaokao, GRE, languages, design) — add to `templates.py` only.
- **P2**: Migrate native `<select>` in the assessment dialog to shadcn Select (removes a harmless hydration warning).

## Next Tasks
- Await user feedback on the core Goal→Roadmap→Today's Mission experience, then iterate on the highest-value P1 items.
