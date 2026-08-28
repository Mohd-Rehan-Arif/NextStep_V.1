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

## Implemented (2026-06 — Iteration 2: core intelligence + requested features)
- ✅ **Deep reasoning goal creation** (`ai_service.generate_smart_roadmap`): a single gpt-5.4 pass infers
  category → desired outcome → required skills → prerequisites → milestones → sequencing/time → today's tasks,
  personalized by current level, deadline, target, available hours and weaknesses. Seeded SAT/JEE/NEET/Python
  templates are passed as a base skeleton for the AI to adapt (weak areas front-loaded, time scaled to the
  learner); custom goals are generated from scratch. Deterministic template/generic build remains the fallback.
  Stores an `analysis` object (outcome, skills, prerequisites, strategy) surfaced to the coach.
- ✅ Fixed `_extract_json` (greedy first-`{`…last-`}`) so large nested roadmap JSON parses reliably.
- ✅ **Daily schedule + streak**: every completion is dated (`completions[]`); `summary` returns `streak`,
  `completed_today`, and `today_date`. Streak = consecutive days with ≥1 completion (alive if today or yesterday).
- ✅ **Live Resources**: AI-suggested fresh YouTube videos + articles per topic
  (`GET /goals/{id}/topics/{topic_id}/resources`, cached per topic, `?refresh=true` to regenerate). YouTube links
  are search URLs so they always resolve without an API key. Lazy-loaded in the Roadmap topic expansion.
- ✅ **Multiple goals**: no more single-active constraint. `GET /goals` list, `POST /goals/{id}/focus`,
  `focused_goal_id` on the user, delete reassigns focus. Sidebar goal switcher + new **Missions** page
  (add / focus / open / delete). `/onboarding?new=1` lets an existing user add another mission.
- ✅ **Progress burn-down**: `progress` returns `burndown[]`; Progress page shows a burn-down area chart + streak stat.
- ✅ Coach context now includes streak + plan strategy.
- ✅ Tested: backend 7/7 new pytest pass (prior 17 unaffected); frontend 7/7 new flows pass (testing agent iteration_2). No blocking issues.

## Implemented (2026-06 — Iteration 3: Mission Archive)
- ✅ **Archive / reopen missions** (soft archive via `status`): `POST /goals/{id}/archive`, `POST /goals/{id}/reopen`,
  `GET /goals?status=active|archived` (status field on each goal). Archiving reassigns focus to another active goal
  (or null if none). Reopening restores the goal and focuses it.
- ✅ Missions page now has **Active / Archived tabs**; active cards get an Archive action, archived cards get Reopen;
  delete is now a clearly-permanent secondary action.
- ✅ **No dead end**: archiving the last active mission routes to onboarding, which surfaces an
  "Reopen an archived mission" panel so learners can restore any archived mission.
- ✅ Tested: backend 7/7 archive/reopen pytest pass (prior suites unaffected); frontend 100% archive/reopen + recovery flows pass (testing agent iteration_3). No issues.

## Implemented (2026-06 — Iteration 4: Resource Manager fix + Practice)
- ✅ **Topic-based Resource Manager**: `GET /goals/{id}/topics/{topic_id}/resources` returns resources **categorized**
  into Courses / Videos / Books / Practice / Articles / Tools, merging curated seeded resources with AI-suggested
  (gpt-5.4) picks so every category is populated. Each item has a source, a "why it was chosen" rationale, and a
  working URL; video links resolve on YouTube (direct `watch?v=` when known, else a precise search URL). Cached per
  topic with `?refresh=true`.
- ✅ Resources page rebuilt: topic selector, category filter chips with counts, cards with rationale, and a Refresh action.
- ✅ **Practice section** (new nav + page): `GET /goals/{id}/topics/{topic_id}/practice` generates **Flashcards**
  (flip to reveal) and **MCQs**. MCQ feedback marks the chosen option and the correct one, and on a wrong answer
  explains why the chosen answer is wrong, what the correct answer is and why, and highlights the key concept.
- ✅ Roadmap "Fresh picks" updated to the categorized response (video + article), no regression.
- ✅ Tested: backend 8/8 pytest pass; frontend 100% (all 6 categories render, YouTube video links, MCQ right/wrong
  feedback + key concept, retry) (testing agent iteration_4). One minor `cached` serialization bug fixed; stale
  iteration-2 resource test updated to the new contract.

## Implemented (2026-06 — Iteration 5: Pro subscription, demo & reviews, admin)
- ✅ **Stripe Pro subscription** ($2.99/mo, Flow B via emergentintegrations shared test key — Flow A sandbox unavailable
  for country IN). `POST /payments/checkout`, `GET /payments/status/{id}`, `POST /webhook/stripe`;
  `payment_transactions` ledger; on paid → `user.is_pro=True`. Amount is server-derived from the offer.
- ✅ **Paywall**: first mission free; creating a 2nd+ mission returns 402 for non-entitled users → frontend routes to
  `/upgrade`. `GET /billing/status` + `/auth/me` expose `entitled` and the 24h `offer` (50% off: $4.99 → $2.99).
- ✅ **Upgrade page** with live 24h countdown, struck-through $4.99, Subscribe → Stripe Checkout; payment success/cancel
  pages (success polls status, flips the user to Pro); sidebar "Upgrade to Pro" for non-entitled users.
- ✅ **Admin/superuser**: `rehanarif78602@gmail.com` auto-flagged `is_admin` and treated as entitled (bypasses paywall).
- ✅ **Landing**: hero visuals around the spiral (glow + floating roadmap/streak/coach cards), an animated Today's
  Mission whose goal cycles every 3s; a **See demo** modal (one static example plan); **reviews** (4 cards, star ratings);
  removed the "free / no credit card" line; refreshed example goals (Exam, Business, Spanish, UI/UX).
- ✅ Hardening: checkout `origin_url` restricted to same host; offer fallback can't re-arm; `/auth/me` payload whitelisted.
- ✅ Tested: backend 11/11 billing pytest pass; frontend 100% (demo, reviews, upgrade price/timer/Stripe redirect,
  sidebar upgrade, onboarding→/upgrade on 402) (testing agent iteration_5). No functional bugs.
  NOTE: recurring auto-billing is simplified to a $2.99 charge that grants Pro (test-mode limitation); Stripe hosted-page
  card entry is manual/not automatable.
- **P2**: Optional cap on the number of active goals; undo for permanent delete.
- **P2**: TTL/auto-refresh for cached live resources so picks don't go stale.
- **P2**: Real YouTube Data API drop-in (data model already supports it) if the user later provides a key.
- **P2**: Richer adaptive engine (spaced repetition, difficulty scaling from assessment trends).
- **P2**: More exam/skill templates (Gaokao, GRE, languages, design) — add to `templates.py` only.
- **P3**: Silence the cosmetic Recharts `width(-1)` mount warning on the burn-down chart.

## Next Tasks
- Await user feedback on the core Goal→Roadmap→Today's Mission experience, then iterate on the highest-value P1 items.
