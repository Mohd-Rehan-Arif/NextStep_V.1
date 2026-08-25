"""Seeded, extensible learning templates and a free-first resource library.

Each template describes phases -> milestones -> topics. Topics reference resource
keys from RESOURCES. The logic layer expands topics into concrete daily activities
and personalizes ordering/time based on the user's onboarding answers.

Adding a new exam or skill later = add one entry here. No app rewrite needed.
"""

# ---------------------------------------------------------------------------
# Free-first resource library. Real, well-known, high-quality resources.
# ---------------------------------------------------------------------------
RESOURCES = {
    # --- SAT ---
    "khan_sat": {
        "title": "Official Digital SAT Prep", "type": "course", "source": "Khan Academy",
        "is_free": True, "duration": "Self-paced", "difficulty": "All levels",
        "url": "https://www.khanacademy.org/digital-sat",
        "why": "Official College Board partner with adaptive practice mapped to every digital SAT skill.",
    },
    "bluebook": {
        "title": "Bluebook – Official Practice Tests", "type": "tool", "source": "College Board",
        "is_free": True, "duration": "~2h / test", "difficulty": "Exam-level",
        "url": "https://bluebook.collegeboard.org",
        "why": "The exact app used on test day — the most realistic full-length practice you can get.",
    },
    "sat_math_yt": {
        "title": "Digital SAT Math – Full Course", "type": "video", "source": "YouTube · Organic Chemistry Tutor",
        "is_free": True, "duration": "6h", "difficulty": "Beginner → Intermediate",
        "url": "https://www.youtube.com/results?search_query=digital+sat+math+full+course",
        "why": "Clear worked examples covering every SAT math domain, free and beginner-friendly.",
    },
    "sat_grammar_yt": {
        "title": "SAT Writing & Grammar Rules", "type": "video", "source": "YouTube · SupertutorTV",
        "is_free": True, "duration": "2h", "difficulty": "Intermediate",
        "url": "https://www.youtube.com/results?search_query=sat+grammar+rules",
        "why": "Condenses the handful of grammar rules the SAT actually tests into fast, high-yield lessons.",
    },
    "sat_reading_art": {
        "title": "Digital SAT Reading Strategies", "type": "article", "source": "College Board",
        "is_free": True, "duration": "30 min", "difficulty": "All levels",
        "url": "https://satsuite.collegeboard.org/sat/whats-on-the-test/reading-writing",
        "why": "Official breakdown of the Reading & Writing section so you practice the right way.",
    },
    "panda_math": {
        "title": "The College Panda's SAT Math", "type": "book", "source": "Nielson Phu",
        "is_free": False, "duration": "Reference", "difficulty": "Intermediate → Advanced",
        "url": "https://thecollegepanda.com",
        "why": "Optional paid deep-dive for stubborn math weak spots — use only if free practice isn't enough.",
    },

    # --- JEE ---
    "ncert": {
        "title": "NCERT Textbooks (Class 11 & 12)", "type": "book", "source": "NCERT",
        "is_free": True, "duration": "Reference", "difficulty": "Foundation",
        "url": "https://ncert.nic.in/textbook.php",
        "why": "The backbone of every serious JEE/NEET prep — free and exactly aligned to the syllabus.",
    },
    "pw_yt": {
        "title": "Physics Wallah – JEE Lectures", "type": "video", "source": "YouTube · Physics Wallah",
        "is_free": True, "duration": "Self-paced", "difficulty": "Foundation → Advanced",
        "url": "https://www.youtube.com/@PhysicsWallah",
        "why": "Free full JEE lecture series trusted by millions of Indian aspirants.",
    },
    "nta_abhyas": {
        "title": "NTA Abhyas – Official Practice", "type": "tool", "source": "NTA",
        "is_free": True, "duration": "Per test", "difficulty": "Exam-level",
        "url": "https://www.nta.ac.in",
        "why": "Official mock-test interface from the exam body — practice in the real environment.",
    },
    "jee_pyq": {
        "title": "JEE Main Previous Year Questions", "type": "practice", "source": "NTA / Public archives",
        "is_free": True, "duration": "Ongoing", "difficulty": "Exam-level",
        "url": "https://jeemain.nta.nic.in",
        "why": "Past papers are the single highest-yield resource for pattern and difficulty.",
    },

    # --- NEET ---
    "ncert_bio": {
        "title": "NCERT Biology (Class 11 & 12)", "type": "book", "source": "NCERT",
        "is_free": True, "duration": "Reference", "difficulty": "Foundation",
        "url": "https://ncert.nic.in/textbook.php",
        "why": "~80–90% of NEET Biology comes directly from these lines — read them line by line.",
    },
    "pw_neet": {
        "title": "Physics Wallah – NEET Lectures", "type": "video", "source": "YouTube · PW",
        "is_free": True, "duration": "Self-paced", "difficulty": "Foundation → Advanced",
        "url": "https://www.youtube.com/@PhysicsWallah",
        "why": "Free, syllabus-complete NEET lecture series with strong conceptual clarity.",
    },
    "neet_pyq": {
        "title": "NEET Previous Year Questions", "type": "practice", "source": "NTA / Public archives",
        "is_free": True, "duration": "Ongoing", "difficulty": "Exam-level",
        "url": "https://neet.nta.nic.in",
        "why": "Past papers reveal exactly which NCERT lines get tested most.",
    },

    # --- Python ---
    "cs50p": {
        "title": "CS50's Introduction to Programming with Python", "type": "course", "source": "Harvard (edX)",
        "is_free": True, "duration": "~9 weeks", "difficulty": "Beginner",
        "url": "https://cs50.harvard.edu/python/",
        "why": "World-class, free, project-based intro that builds real programming intuition.",
    },
    "fcc_python": {
        "title": "Python for Beginners – Full Course", "type": "video", "source": "YouTube · freeCodeCamp",
        "is_free": True, "duration": "4h", "difficulty": "Beginner",
        "url": "https://www.youtube.com/results?search_query=freecodecamp+python+full+course",
        "why": "A single free video that takes you from zero to comfortable with core Python.",
    },
    "automate_book": {
        "title": "Automate the Boring Stuff with Python", "type": "book", "source": "Al Sweigart",
        "is_free": True, "duration": "Reference", "difficulty": "Beginner → Intermediate",
        "url": "https://automatetheboringstuff.com",
        "why": "Free online book that turns Python into practical, motivating automation projects.",
    },
    "python_docs": {
        "title": "The Official Python Tutorial", "type": "article", "source": "python.org",
        "is_free": True, "duration": "Reference", "difficulty": "All levels",
        "url": "https://docs.python.org/3/tutorial/",
        "why": "Authoritative, precise, and always up to date — the source of truth for the language.",
    },
    "leetcode": {
        "title": "Practice Problems", "type": "practice", "source": "LeetCode",
        "is_free": True, "duration": "Ongoing", "difficulty": "Easy → Hard",
        "url": "https://leetcode.com/problemset/",
        "why": "Free tier is plenty to build problem-solving fluency and interview readiness.",
    },
    "realpython": {
        "title": "Real Python Tutorials", "type": "article", "source": "Real Python",
        "is_free": True, "duration": "Reference", "difficulty": "Intermediate",
        "url": "https://realpython.com",
        "why": "Deep, well-written tutorials for when you want to go beyond the basics.",
    },
}


def _t(title, description, minutes, area, resource_keys, why, prereq=None):
    return {
        "title": title, "description": description, "minutes": minutes,
        "area": area, "resource_keys": resource_keys, "why": why,
        "prereq": prereq or [],
    }


TEMPLATES = {
    "sat": {
        "category": "exam",
        "label": "SAT",
        "default_outcome": "1500+",
        "areas": ["math", "reading", "writing"],
        "phases": [
            {"name": "Foundation", "description": "Learn the test, rebuild core skills.", "milestones": [
                {"title": "Diagnostic & Fundamentals", "topics": [
                    _t("Digital SAT Format & Strategy", "How the adaptive digital SAT works and how to approach each module.", 30, "general", ["bluebook", "sat_reading_art"], "You can't optimize a test you don't understand — this removes uncertainty from day one."),
                    _t("Heart of Algebra", "Linear equations, systems, and inequalities — the most tested math domain.", 60, "math", ["khan_sat", "sat_math_yt"], "The single largest math domain on the SAT; strength here lifts your whole score."),
                    _t("Grammar Rules Refresher", "The finite set of grammar rules the Writing section tests.", 45, "writing", ["sat_grammar_yt"], "Writing is the fastest section to improve — the rules are few and repeat constantly."),
                    _t("Reading Comprehension Basics", "Active reading, main idea, and evidence questions.", 45, "reading", ["khan_sat", "sat_reading_art"], "Builds the reading habits every harder passage will rely on."),
                ]},
            ]},
            {"name": "Weak-Area Improvement", "description": "Attack your lowest-scoring areas first.", "milestones": [
                {"title": "Targeted Skill Building", "topics": [
                    _t("Problem Solving & Data Analysis", "Ratios, percentages, tables, and statistics.", 60, "math", ["khan_sat", "sat_math_yt"], "High-frequency math skills that are quick to master with focused practice.", ["Heart of Algebra"]),
                    _t("Advanced Math (Passport to Advanced Math)", "Quadratics, functions, and nonlinear expressions.", 60, "math", ["khan_sat", "panda_math"], "The differentiator between a good and a top math score."),
                    _t("Evidence-Based Reading", "Command of evidence and inference across passage types.", 50, "reading", ["khan_sat"], "Where most points are won or lost in Reading & Writing."),
                    _t("Expression of Ideas", "Rhetoric, transitions, and concision.", 45, "writing", ["sat_grammar_yt"], "Rounds out Writing so you stop leaking easy points."),
                ]},
            ]},
            {"name": "Timed Practice", "description": "Build speed and accuracy under pressure.", "milestones": [
                {"title": "Speed & Accuracy", "topics": [
                    _t("Timed Math Modules", "Full math modules under real time limits.", 60, "math", ["bluebook"], "Pacing is a skill — you train it separately from content."),
                    _t("Timed Reading & Writing", "Full R&W modules under real time limits.", 60, "reading", ["bluebook"], "Trains you to stay accurate when the clock is running."),
                ]},
            ]},
            {"name": "Full Mock Tests", "description": "Simulate test day and fix patterns.", "milestones": [
                {"title": "Full-Length Simulations", "topics": [
                    _t("Full Practice Test 1", "Complete adaptive test in Bluebook.", 140, "general", ["bluebook"], "Reveals your real, current score and stamina."),
                    _t("Review & Error Log", "Categorize every miss and extract patterns.", 60, "general", ["khan_sat"], "Reviewing mistakes is where the score actually moves."),
                    _t("Full Practice Test 2", "Second full simulation to confirm gains.", 140, "general", ["bluebook"], "Confirms your plan is working and sharpens test-day rhythm."),
                ]},
            ]},
        ],
    },

    "jee": {
        "category": "exam",
        "label": "JEE Main",
        "default_outcome": "Top percentile",
        "areas": ["physics", "chemistry", "maths"],
        "phases": [
            {"name": "Foundation", "description": "Lock in Class 11 core across all three subjects.", "milestones": [
                {"title": "Class 11 Core", "topics": [
                    _t("Kinematics & Laws of Motion", "Motion, forces, and free-body analysis.", 90, "physics", ["ncert", "pw_yt"], "Everything in mechanics builds on these — a shaky base costs you later."),
                    _t("Mole Concept & Stoichiometry", "The language of quantitative chemistry.", 75, "chemistry", ["ncert", "pw_yt"], "Underlies physical and inorganic chemistry alike."),
                    _t("Quadratic Equations & Functions", "Roots, graphs, and function behavior.", 75, "maths", ["ncert", "pw_yt"], "A recurring toolkit across calculus and coordinate geometry."),
                ]},
            ]},
            {"name": "Concept Mastery", "description": "Class 12 depth plus your weak areas.", "milestones": [
                {"title": "Class 12 + Weak Areas", "topics": [
                    _t("Electrostatics & Current Electricity", "Fields, potential, and circuits.", 90, "physics", ["ncert", "pw_yt"], "High weightage and highly scoring once the concepts click."),
                    _t("Organic Chemistry Basics", "GOC, mechanisms, and reactions.", 90, "chemistry", ["ncert", "pw_yt"], "Reasoning-based marks that reward understanding over memorization."),
                    _t("Calculus – Limits & Derivatives", "Foundations of differential calculus.", 90, "maths", ["ncert", "pw_yt"], "Calculus is the highest-weightage math area in JEE."),
                ]},
            ]},
            {"name": "Timed Practice", "description": "Previous years and speed drills.", "milestones": [
                {"title": "Speed & PYQs", "topics": [
                    _t("Previous Year Questions – Physics", "Solve PYQs under time pressure.", 60, "physics", ["jee_pyq"], "PYQs are the closest proxy to the real exam."),
                    _t("Previous Year Questions – Chemistry", "Solve PYQs under time pressure.", 60, "chemistry", ["jee_pyq"], "Reveals repeated, high-frequency question types."),
                    _t("Previous Year Questions – Maths", "Solve PYQs under time pressure.", 60, "maths", ["jee_pyq"], "Trains speed on the section that eats the most time."),
                ]},
            ]},
            {"name": "Full Mock Tests", "description": "Full JEE Main pattern simulations.", "milestones": [
                {"title": "Full Simulations", "topics": [
                    _t("Full Mock Test (JEE Main pattern)", "Three-hour full-syllabus mock.", 180, "general", ["nta_abhyas"], "Builds exam stamina and exposes time-management leaks."),
                    _t("Mock Review & Error Log", "Analyze mistakes and plug gaps.", 60, "general", ["ncert"], "Turns a mock from a score into a study plan."),
                ]},
            ]},
        ],
    },

    "neet": {
        "category": "exam",
        "label": "NEET",
        "default_outcome": "Top rank",
        "areas": ["biology", "chemistry", "physics"],
        "phases": [
            {"name": "Foundation", "description": "NCERT-first foundation, Biology weighted.", "milestones": [
                {"title": "NCERT Core", "topics": [
                    _t("Cell Structure & Cell Division", "Cell biology fundamentals.", 75, "biology", ["ncert_bio", "pw_neet"], "Biology is half of NEET — foundation here is non-negotiable."),
                    _t("Basic Concepts & Atomic Structure", "Chemistry fundamentals and periodicity.", 60, "chemistry", ["ncert", "pw_neet"], "Anchors physical and inorganic chemistry."),
                    _t("Units, Dimensions & Kinematics", "Physics measurement and motion.", 75, "physics", ["ncert", "pw_neet"], "Physics is the toughest section for most — start early."),
                ]},
            ]},
            {"name": "Concept Mastery", "description": "High-yield systems and weak areas.", "milestones": [
                {"title": "High-Yield Topics", "topics": [
                    _t("Human Physiology", "Body systems — a NEET favorite.", 90, "biology", ["ncert_bio", "pw_neet"], "One of the highest-weightage areas in the entire exam."),
                    _t("Genetics & Evolution", "Inheritance, molecular basis, evolution.", 75, "biology", ["ncert_bio"], "Conceptual and consistently tested every year."),
                    _t("Organic Chemistry Basics", "GOC and named reactions.", 75, "chemistry", ["ncert", "pw_neet"], "Reasoning marks that scale with practice."),
                ]},
            ]},
            {"name": "Timed Practice", "description": "PYQs across all subjects.", "milestones": [
                {"title": "PYQs & Speed", "topics": [
                    _t("NEET PYQ – Biology", "Timed previous-year Biology sets.", 60, "biology", ["neet_pyq"], "Shows exactly which NCERT lines get tested."),
                    _t("NEET PYQ – Physics & Chemistry", "Timed mixed sets.", 60, "physics", ["neet_pyq"], "Builds the pace you need across 200 questions."),
                ]},
            ]},
            {"name": "Full Mock Tests", "description": "Full NEET pattern simulations.", "milestones": [
                {"title": "Full Simulations", "topics": [
                    _t("Full NEET Mock Test", "Full-length 180-question mock.", 180, "general", ["neet_pyq"], "Trains stamina and negative-marking discipline."),
                    _t("Mock Review & Error Log", "Deep review of every miss.", 45, "general", ["ncert_bio"], "The review is where the rank actually improves."),
                ]},
            ]},
        ],
    },

    "python": {
        "category": "skill",
        "label": "Python",
        "default_outcome": "Job-ready fundamentals",
        "areas": ["basics", "core", "projects", "mastery"],
        "phases": [
            {"name": "Foundations", "description": "Syntax and the mental model of code.", "milestones": [
                {"title": "Syntax & Basics", "topics": [
                    _t("Python Setup & Syntax", "Install Python, run scripts, read errors.", 45, "basics", ["cs50p", "python_docs"], "A frictionless setup keeps momentum high in week one."),
                    _t("Variables, Types & Operators", "Numbers, strings, booleans, and operations.", 45, "basics", ["fcc_python", "python_docs"], "The vocabulary you'll use in every single program."),
                    _t("Control Flow (if / loops)", "Branching and iteration.", 60, "basics", ["fcc_python", "cs50p"], "Where static values become real, dynamic logic."),
                ]},
            ]},
            {"name": "Core Programming", "description": "Data, functions, and reliable code.", "milestones": [
                {"title": "Data & Functions", "topics": [
                    _t("Functions & Modules", "Reusable code and the standard library.", 60, "core", ["cs50p", "python_docs"], "Functions are how you scale from scripts to real programs."),
                    _t("Data Structures (lists, dicts, sets)", "Choosing and using the right container.", 75, "core", ["realpython", "python_docs"], "Picking the right structure is most of good programming."),
                    _t("File Handling & Errors", "Read/write files and handle exceptions.", 60, "core", ["automate_book"], "Turns toy code into programs that touch the real world."),
                ]},
            ]},
            {"name": "Applied Projects", "description": "Build things people actually use.", "milestones": [
                {"title": "Build Real Things", "topics": [
                    _t("OOP & Classes", "Model the world with objects.", 75, "projects", ["realpython", "cs50p"], "The design vocabulary behind most professional codebases."),
                    _t("Project: Automation Script", "Ship a small tool that saves you time.", 120, "projects", ["automate_book"], "A finished project cements everything and builds confidence."),
                    _t("Working with APIs & JSON", "Fetch and parse real data.", 75, "projects", ["realpython"], "Unlocks the entire internet as a data source for your apps."),
                ]},
            ]},
            {"name": "Mastery & Interview Prep", "description": "Problem-solving and a capstone.", "milestones": [
                {"title": "Level Up", "topics": [
                    _t("Algorithms & Problem Solving", "Patterns for clean, efficient solutions.", 90, "mastery", ["leetcode"], "Sharpens thinking and prepares you for interviews."),
                    _t("Project: Capstone", "A portfolio-worthy data tool or mini app.", 150, "mastery", ["realpython", "automate_book"], "One strong capstone proves you can actually build."),
                ]},
            ]},
        ],
    },
}


# Generic fallback used for AI-driven custom goals if AI generation fails.
GENERIC_SKILL_TEMPLATE = {
    "category": "skill",
    "label": "Custom Goal",
    "default_outcome": "Confident & capable",
    "areas": ["foundation", "core", "applied", "mastery"],
    "phases": [
        {"name": "Foundation", "description": "Understand the landscape and build basics.", "milestones": [
            {"title": "Get Oriented", "topics": [
                _t("Map the Skill", "Break the goal into its core sub-skills.", 45, "foundation", ["python_docs"], "Clarity on what to learn removes most of the overwhelm."),
                _t("Core Fundamentals", "Learn the essential building blocks.", 60, "foundation", ["fcc_python"], "Fundamentals make everything after them faster to learn."),
            ]},
        ]},
        {"name": "Core Practice", "description": "Deliberate practice of the essentials.", "milestones": [
            {"title": "Build Skill", "topics": [
                _t("Guided Practice", "Practice with structured feedback.", 60, "core", ["cs50p"], "Deliberate practice is how skill actually forms."),
                _t("Apply to a Small Task", "Use the skill on a real mini task.", 75, "core", ["automate_book"], "Application reveals gaps that passive learning hides."),
            ]},
        ]},
        {"name": "Applied Projects", "description": "Do the real thing.", "milestones": [
            {"title": "Ship Something", "topics": [
                _t("Project: First Build", "Complete a small end-to-end project.", 120, "applied", ["realpython"], "Finishing something real is the biggest confidence multiplier."),
            ]},
        ]},
        {"name": "Mastery", "description": "Refine and push further.", "milestones": [
            {"title": "Refine", "topics": [
                _t("Review & Level Up", "Reflect, get feedback, and advance.", 90, "mastery", ["leetcode"], "Iteration turns competence into mastery."),
            ]},
        ]},
    ],
}
