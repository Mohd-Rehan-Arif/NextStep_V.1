// Fully static, read-only demo mode. Zero backend / zero AI credits.
// When active, the axios instance short-circuits every request to these mocks,
// so the real dashboard UI renders with believable data and nothing hits the DB.

const DEMO_KEY = "nextstep_demo";

export const isDemo = () => {
  try {
    return localStorage.getItem(DEMO_KEY) === "1";
  } catch {
    return false;
  }
};

export const enableDemo = () => {
  try {
    localStorage.setItem(DEMO_KEY, "1");
  } catch {
    /* ignore */
  }
};

export const disableDemo = () => {
  try {
    localStorage.removeItem(DEMO_KEY);
  } catch {
    /* ignore */
  }
};

export const DEMO_USER = {
  id: "demo-user",
  name: "Alex Rivera",
  email: "you@demo.nextstep.ai",
  picture: null,
  entitled: true,
  is_pro: true,
  is_admin: false,
};

const GOAL_ID = "demo-sat-goal";

// ---- Static roadmap ---------------------------------------------------------
const A = (id, title, type, minutes) => ({ id, title, type, minutes });

const RESOURCES = [
  { id: "r-khan", title: "Khan Academy — Official Digital SAT", url: "https://www.khanacademy.org/digital-sat", is_free: true },
  { id: "r-cb", title: "College Board — Official Practice Tests", url: "https://satsuite.collegeboard.org/practice", is_free: true },
  { id: "r-uworld", title: "UWorld SAT (paid)", url: "https://www.uworld.com/", is_free: false },
];

const PHASES = [
  {
    id: "p1",
    name: "Foundation",
    description: "Learn the digital SAT format and lock in your algebra base before anything else.",
    milestones: [
      {
        id: "m1",
        title: "Diagnostic & fundamentals",
        topics: [
          {
            id: "t1", title: "Digital SAT format & scoring", area: "general", estimated_minutes: 60,
            description: "How the adaptive digital SAT works, section timing, and how scoring maps to your 1500+ target.",
            why: "Knowing exactly how the test is scored tells you where each point comes from — so you spend effort where it moves your score most.",
            activities: [A("a1", "Read: Digital SAT format overview", "learn", 30), A("a2", "Watch: How the adaptive test works", "watch", 30)],
            resource_keys: ["r-khan"],
          },
          {
            id: "t2", title: "Heart of Algebra", area: "math", estimated_minutes: 120,
            description: "Linear equations, systems and inequalities — the highest-frequency math domain on the test.",
            why: "Heart of Algebra is the single most common math domain. Mastering it early gives you the biggest, fastest math gains.",
            activities: [A("a3", "Learn: Linear equations & systems", "learn", 45), A("a4", "Practice: 20 algebra questions", "practice", 45), A("a5", "Mini assessment: Algebra", "assess", 30)],
            resource_keys: ["r-khan", "r-cb"],
          },
        ],
      },
    ],
  },
  {
    id: "p2",
    name: "Weak-Area Improvement",
    description: "Front-load reading and grammar — your biggest score levers — then push advanced math.",
    milestones: [
      {
        id: "m2",
        title: "Reading & Writing",
        topics: [
          {
            id: "t3", title: "Reading comprehension strategies", area: "reading", estimated_minutes: 120,
            description: "Active reading, main-idea and evidence questions, and pacing for the short digital passages.",
            why: "Reading is your weakest area from the diagnostic, and it's worth roughly half your Verbal score — so it's the fastest way up right now.",
            activities: [A("a6", "Learn: Evidence & main-idea questions", "learn", 45), A("a7", "Practice: 2 reading passages", "practice", 45), A("a8", "Study: Common trap answers", "read", 30)],
            resource_keys: ["r-khan"],
          },
          {
            id: "t4", title: "Grammar & conventions", area: "writing", estimated_minutes: 90,
            description: "Punctuation, sentence structure and the handful of rules the SAT tests over and over.",
            why: "Writing rules are finite and repeat constantly — a week here converts almost directly into points.",
            activities: [A("a9", "Learn: Top 8 grammar rules", "learn", 40), A("a10", "Practice: 25 grammar questions", "practice", 50)],
            resource_keys: ["r-khan", "r-cb"],
          },
        ],
      },
      {
        id: "m3",
        title: "Advanced Math",
        topics: [
          {
            id: "t5", title: "Problem solving & data analysis", area: "math", estimated_minutes: 120,
            description: "Ratios, percentages, and interpreting tables and graphs under time pressure.",
            why: "This domain rewards careful reading of data. It's very learnable and shows up on every test.",
            activities: [A("a11", "Learn: Ratios, rates & percentages", "learn", 50), A("a12", "Practice: Data analysis set", "practice", 40), A("a13", "Mini assessment: PSDA", "assess", 30)],
            resource_keys: ["r-cb"],
          },
        ],
      },
    ],
  },
  {
    id: "p3",
    name: "Timed Practice",
    description: "Rebuild everything under real test timing so accuracy holds up at speed.",
    milestones: [
      {
        id: "m4",
        title: "Section timing",
        topics: [
          {
            id: "t6", title: "Timed reading sets", area: "reading", estimated_minutes: 90,
            description: "Full modules under the clock to build pacing and stamina.",
            why: "Untimed accuracy means nothing on test day — timing turns knowledge into a real score.",
            activities: [A("a14", "Practice: Timed reading module", "practice", 60), A("a15", "Assess: Review timing & errors", "assess", 30)],
            resource_keys: ["r-cb"],
          },
          {
            id: "t7", title: "Timed math modules", area: "math", estimated_minutes: 90,
            description: "Both math modules at test pace, tracking where time slips.",
            why: "Most lost math points come from rushing the last questions — pacing drills fix exactly that.",
            activities: [A("a16", "Practice: Timed math module", "practice", 60), A("a17", "Assess: Error log review", "assess", 30)],
            resource_keys: ["r-uworld"],
          },
        ],
      },
    ],
  },
  {
    id: "p4",
    name: "Full Mock Tests",
    description: "Simulate the real thing end-to-end, then mine every mistake.",
    milestones: [
      {
        id: "m5",
        title: "Full-length mocks",
        topics: [
          {
            id: "t8", title: "Full mock test 1", area: "general", estimated_minutes: 180,
            description: "A complete official practice test in one sitting, on the real Bluebook app.",
            why: "A full mock is the only way to know your true score and how you hold up over the whole test.",
            activities: [A("a18", "Take: Full official practice test", "assess", 180)],
            resource_keys: ["r-cb"],
          },
          {
            id: "t9", title: "Review & error log", area: "general", estimated_minutes: 60,
            description: "Categorize every miss and turn it into next week's focus.",
            why: "Reviewing mistakes is where the score actually goes up — the test itself is just data collection.",
            activities: [A("a19", "Learn: Build your error log", "learn", 60)],
            resource_keys: [],
          },
        ],
      },
    ],
  },
];

// Phase 1 is complete → gives ~26% progress and a live streak.
const COMPLETED = new Set(["a1", "a2", "a3", "a4", "a5"]);

// ---- Derivations ------------------------------------------------------------
const allTopics = () =>
  PHASES.flatMap((ph) => ph.milestones.flatMap((ms) => ms.topics.map((t) => ({ ...t, phase: ph.name, milestone: ms.title }))));

const allActivities = () =>
  allTopics().flatMap((t) => t.activities.map((a) => ({ ...a, topic_id: t.id, topic_title: t.title, phase: t.phase, resource_keys: t.resource_keys })));

const topicDone = (t) => t.activities.every((a) => COMPLETED.has(a.id));

const phaseStats = () =>
  PHASES.map((ph) => {
    const topics = ph.milestones.flatMap((ms) => ms.topics);
    const done = topics.filter(topicDone).length;
    return { name: ph.name, percent: topics.length ? Math.round((done / topics.length) * 100) : 0 };
  });

const currentPointer = () => {
  for (const ph of PHASES) {
    for (const ms of ph.milestones) {
      for (const t of ms.topics) {
        if (!topicDone(t)) return { current_phase: ph.name, current_milestone: ms.title };
      }
    }
  }
  return { current_phase: "Full Mock Tests", current_milestone: "All phases complete" };
};

const progressBlock = () => {
  const acts = allActivities();
  const topics = allTopics();
  const done = acts.filter((a) => COMPLETED.has(a.id)).length;
  const doneTopics = topics.filter(topicDone).length;
  return {
    percent: acts.length ? Math.round((done / acts.length) * 100) : 0,
    completed_topics: doneTopics,
    total_topics: topics.length,
    done_activities: done,
    total_activities: acts.length,
    phase_stats: phaseStats(),
    ...currentPointer(),
  };
};

const STUDY_MIN = 180;

const todayTasks = (cap = STUDY_MIN) => {
  const incomplete = allActivities().filter((a) => !COMPLETED.has(a.id));
  const out = [];
  let total = 0;
  for (const a of incomplete) {
    if (out.length >= 1 && total + a.minutes > cap) break;
    const res = (a.resource_keys || []).map((k) => RESOURCES.find((r) => r.id === k)).filter(Boolean)[0];
    out.push({ id: a.id, title: a.title, type: a.type, minutes: a.minutes, topic_title: a.topic_title, phase: a.phase, resource: res ? { title: res.title, url: res.url } : undefined });
    total += a.minutes;
  }
  return { tasks: out, total_minutes: total };
};

const COACH_INSIGHT =
  "Phase 1 is locked in — nice work. Reading is your biggest remaining score lever, so we're front-loading comprehension strategies this week before pushing advanced math.";

const summary = (cap = STUDY_MIN) => ({
  goal: {
    id: GOAL_ID,
    mission_title: "Score 1500+ on the SAT",
    mission_subtitle: "From ~1180 today to 1500+ in 4 months · 3 hrs/day · reading prioritized",
    category: "exam",
    target_score: "1500+",
    target_outcome: null,
    current_score: "1180",
    current_level: "Intermediate",
    deadline: "In ~4 months",
    days_per_week: 6,
    study_minutes_per_day: STUDY_MIN,
    days_remaining: 96,
    total_days: 120,
  },
  progress: progressBlock(),
  today: todayTasks(cap),
  coach_insight: COACH_INSIGHT,
  streak: 12,
  completed_today: [],
  today_date: new Date().toISOString().slice(0, 10),
});

const fullGoal = () => ({
  id: GOAL_ID,
  raw_goal: "I want to score 1500+ on the SAT in 4 months. I'm around 1180 now and reading is my weakest section.",
  category: "exam",
  weak_areas: ["reading", "writing"],
  resources: RESOURCES,
  completed_activities: [...COMPLETED],
  phases: PHASES,
});

const goalListItem = () => {
  const p = progressBlock();
  return {
    id: GOAL_ID,
    mission_title: "Score 1500+ on the SAT",
    raw_goal: "Score 1500+ on the SAT in 4 months",
    category: "exam",
    percent: p.percent,
    streak: 12,
    days_remaining: 96,
    target: "1500+",
    status: "active",
  };
};

const progressData = () => {
  const p = progressBlock();
  const remainingStart = p.total_activities - p.done_activities;
  const burndown = Array.from({ length: 8 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (7 - i));
    return { date: d.toISOString().slice(0, 10), remaining: Math.max(remainingStart, remainingStart + (6 - i)) };
  });
  return {
    progress: p,
    pace: { status: "on_track", expected_percent: 24, actual_percent: p.percent },
    streak: 12,
    completed_today: 0,
    days_remaining: 96,
    total_days: 120,
    burndown,
    assessments: [
      { id: "as1", ratio: 0.72, date: new Date(Date.now() - 86400000 * 5).toISOString() },
      { id: "as2", ratio: 0.85, date: new Date(Date.now() - 86400000 * 2).toISOString() },
    ],
  };
};

// ---- Static resources / practice per topic ---------------------------------
const resourcesForTopic = (topicId) => {
  const t = allTopics().find((x) => x.id === topicId) || allTopics()[0];
  const label = t.title;
  const q = encodeURIComponent(`${label} SAT`);
  return {
    course: [
      { type: "course", title: `Khan Academy — ${label}`, source: "Khan Academy", url: "https://www.khanacademy.org/digital-sat", is_free: true, curated: true, why: `Official College Board partner with a full ${label.toLowerCase()} unit and instant feedback.` },
    ],
    video: [
      { type: "video", title: `${label} — full walkthrough`, source: "YouTube", url: `https://www.youtube.com/results?search_query=${q}+full+course`, is_free: true, duration: "38 min", why: "A single clear explainer that covers the whole topic end to end." },
      { type: "video", title: `${label} — common mistakes`, source: "YouTube", url: `https://www.youtube.com/results?search_query=${q}+common+mistakes`, is_free: true, duration: "12 min", why: "Focuses on the exact traps the SAT sets for this topic." },
    ],
    book: [
      { type: "book", title: "The Official Digital SAT Study Guide", source: "College Board", url: "https://satsuite.collegeboard.org/", is_free: false, difficulty: "All levels", why: "The only book with real, retired questions in the digital format." },
    ],
    practice: [
      { type: "practice", title: `${label} — official practice set`, source: "College Board", url: "https://satsuite.collegeboard.org/practice", is_free: true, curated: true, why: "Real test-style questions so your practice matches the exam." },
    ],
    article: [
      { type: "article", title: `How to master ${label.toLowerCase()}`, source: "PrepScholar", url: `https://www.google.com/search?q=${q}+guide`, is_free: true, why: "A concise written strategy you can skim in five minutes." },
    ],
    tool: [
      { type: "tool", title: "Bluebook — Official Digital Test App", source: "College Board", url: "https://bluebook.collegeboard.org/", is_free: true, why: "Practice inside the exact app you'll use on test day." },
    ],
  };
};

const practiceForTopic = (topicId) => {
  const t = allTopics().find((x) => x.id === topicId) || allTopics()[0];
  return {
    flashcards: [
      { front: `What is the fastest first step on a ${t.area} question you're unsure about?`, back: "Eliminate clearly wrong options first — narrowing to two choices roughly doubles your odds and saves time." },
      { front: "On the digital SAT, can you flag a question and return to it?", back: "Yes. Within a module you can flag and revisit questions before the module's time runs out — but not across modules." },
      { front: "What does the adaptive second module depend on?", back: "Your performance on the first module of that section decides whether module two is easier or harder — and your score ceiling." },
      { front: "Best way to review a practice test?", back: "Log every miss by type (concept vs. careless vs. timing). Patterns tell you exactly what to study next." },
    ],
    mcqs: [
      {
        question: "If 3x + 6 = 4x − 2, what is the value of x?",
        options: ["2", "4", "8", "−8"],
        correct_index: 2,
        option_explanations: {
          0: "Plugging in x = 2 gives 12 = 6, which is false.",
          1: "Plugging in x = 4 gives 18 = 14, which is false.",
          3: "A sign error when moving terms leads to −8; check the direction of each move.",
        },
        explanation: "Subtract 3x from both sides to get 6 = x − 2, then add 2 to both sides: x = 8.",
        key_concept: "Isolate the variable by doing the same operation to both sides, one step at a time.",
      },
      {
        question: "In a reading passage, an 'evidence' question asks you to:",
        options: [
          "Summarize the entire passage in one sentence",
          "Pick the lines that best support the answer to the previous question",
          "Define a vocabulary word in context",
          "Identify the author's tone",
        ],
        correct_index: 1,
        option_explanations: {
          0: "That's a main-idea task, not an evidence task.",
          2: "That's a words-in-context question.",
          3: "That's a tone/purpose question.",
        },
        explanation: "Evidence questions are paired with a prior question and ask which specific lines justify that answer.",
        key_concept: "Answer the paired question first, then find the lines that literally prove it.",
      },
      {
        question: "What is 15% of 240?",
        options: ["24", "36", "45", "3.6"],
        correct_index: 1,
        option_explanations: {
          0: "24 is 10% of 240, not 15%.",
          2: "45 would be about 18.75% of 240.",
          3: "3.6 is 15% of 24, off by a factor of ten.",
        },
        explanation: "15% = 0.15, and 0.15 × 240 = 36.",
        key_concept: "Convert the percent to a decimal, then multiply.",
      },
    ],
  };
};

// ---- Static coach replies (no AI) ------------------------------------------
export const demoCoachReply = (message) => {
  const m = (message || "").toLowerCase();
  if (m.includes("today"))
    return "Today, start with your Reading comprehension strategies — 45 minutes learning evidence & main-idea questions, then 45 minutes on two timed passages. Finish with a short review of trap answers. That's your highest-leverage 2.5 hours right now.";
  if (m.includes("behind") || m.includes("fall"))
    return "You'd fall behind if reading practice slips, since it's both your weakest area and half your Verbal score. Protect the reading blocks first; if a day gets short, drop the extra math set — not the reading.";
  if (m.includes("next") || m.includes("study"))
    return "Next up after reading is Grammar & conventions — it's finite and repeats constantly, so a focused week there converts almost directly into points. Then we move to advanced math (problem solving & data analysis).";
  if (m.includes("2 hour") || m.includes("two hour") || m.includes("less time"))
    return "With only 2 hours today, do this: 45 min learning evidence questions, 45 min on one timed reading passage with review, and 30 min of grammar drills. Skip the data-analysis set — we'll pick it up tomorrow.";
  return "You're 26% through your plan with a 12-day streak — solid momentum. Your fastest path to 1500+ right now is reading: nail evidence and main-idea questions this week, then we tighten timing. Ask me 'what should I do today?' anytime.";
};

// ---- Resolver ---------------------------------------------------------------
let timeCap = STUDY_MIN;

export const resolveDemo = (config) => {
  const method = (config.method || "get").toLowerCase();
  const rawUrl = (config.url || "").split("?")[0];
  const query = (config.url || "").includes("?") ? config.url.split("?")[1] : "";
  let body = {};
  try {
    body = config.data ? JSON.parse(config.data) : {};
  } catch {
    body = {};
  }

  // Auth
  if (rawUrl === "/auth/me") return DEMO_USER;
  if (rawUrl === "/auth/logout") return { ok: true };

  // Goal lists
  if (rawUrl === "/goals" && method === "get") {
    if (query.includes("status=archived")) return { goals: [] };
    return { goals: [goalListItem()] };
  }
  if (rawUrl === "/goals" && method === "post") return summary(timeCap);
  if (rawUrl === "/goals/active") return summary(timeCap);

  // Practice / resources (check before generic /goals/:id)
  let mm = rawUrl.match(/^\/goals\/[^/]+\/topics\/([^/]+)\/practice$/);
  if (mm) return { practice: practiceForTopic(mm[1]), cached: false };
  mm = rawUrl.match(/^\/goals\/[^/]+\/topics\/([^/]+)\/resources$/);
  if (mm) return { resources: resourcesForTopic(mm[1]), cached: false };

  // Coach history
  if (/^\/goals\/[^/]+\/coach\/messages$/.test(rawUrl)) return { messages: [] };

  // Progress
  if (/^\/goals\/[^/]+\/progress$/.test(rawUrl)) return progressData();

  // Today (full plan)
  if (/^\/goals\/[^/]+\/today$/.test(rawUrl)) {
    timeCap = STUDY_MIN;
    return summary(STUDY_MIN);
  }

  // Complete / uncomplete a task
  mm = rawUrl.match(/^\/goals\/[^/]+\/activities\/([^/]+)\/complete$/);
  if (mm) {
    const aid = mm[1];
    if (body.done) COMPLETED.add(aid);
    else COMPLETED.delete(aid);
    return summary(timeCap);
  }

  // Adapt
  if (/^\/goals\/[^/]+\/adapt$/.test(rawUrl)) {
    if (body.type === "less_time" && body.minutes) {
      timeCap = body.minutes;
      return { summary: summary(body.minutes), coach_note: `Trimmed today to fit ${Math.round(body.minutes / 60)} hour(s) — I kept your reading work and dropped the lower-priority set. We'll catch it tomorrow.` };
    }
    return { summary: summary(timeCap), coach_note: "No problem — everyone falls behind sometimes. I've refocused today on your two highest-impact reading tasks so you get back on track fast." };
  }

  // Assessments
  if (/^\/goals\/[^/]+\/assessments$/.test(rawUrl)) {
    const pct = body.max_score ? body.score / body.max_score : 0;
    return { summary: summary(timeCap), coach_note: pct < 0.6 ? "That score says this topic needs another pass — I've added a short review to your plan." : "Nice — that's solid. Keep the momentum and we'll layer in timed practice next.", action: pct < 0.6 ? "review" : "advance" };
  }

  // Focus
  if (/^\/goals\/[^/]+\/focus$/.test(rawUrl)) return summary(timeCap);

  // Archive / reopen / delete — no-ops in demo
  if (/^\/goals\/[^/]+\/(archive|reopen)$/.test(rawUrl)) return { ok: true };
  if (/^\/goals\/[^/]+$/.test(rawUrl) && method === "delete") return { ok: true };

  // Full goal (generic, last)
  if (/^\/goals\/[^/]+$/.test(rawUrl) && method === "get") return fullGoal();

  // Payments — demo user is already Pro, but be safe
  if (rawUrl === "/payments/checkout") return { url: window.location.origin + "/payment/cancel", session_id: "demo" };
  if (/^\/payments\/status\//.test(rawUrl)) return { payment_status: "paid", status: "complete" };

  return {};
};
