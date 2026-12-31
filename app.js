const STORAGE_KEY = "mnemonic_lab_progress_v1";
const PENDING_ATTEMPTS_KEY = "mnemonic_lab_pending_attempts_v1";
const MEMORY_CARDS_KEY = "mnemonic_lab_memory_cards_v1";
const LEGACY_MEMORY_PROFILES_KEY = "memory-number-cards-by-login";
const LEGACY_MEMORY_CARDS_KEY = "memory-number-cards";
const TRAINING_PLAN_KEY = "mnemonic_lab_daily_training_plan_v1";

const defaults = {
  math: { attempts: 0, correct: 0, stopped: 0, bestStreak: 0, streak: 0, bestTimeSec: null, bestTimeByDifficulty: {} },
  numbers: { attempts: 0, correct: 0, stopped: 0, bestLength: 0, streak: 0, bestTimeSec: null, bestTimeByDifficulty: {} },
  words: { attempts: 0, correct: 0, stopped: 0, bestCount: 0, streak: 0, bestTimeSec: null, bestTimeByDifficulty: {} },
  "guess-word": { attempts: 0, correct: 0, stopped: 0, streak: 0, bestStreak: 0, bestTimeSec: null, bestTimeByDifficulty: {} },
  "what-word": { attempts: 0, correct: 0, stopped: 0, streak: 0, bestStreak: 0, bestTimeSec: null, bestTimeByDifficulty: {} },
  memory: { attempts: 0, correct: 0, stopped: 0, streak: 0, bestStreak: 0 },
  balda: { attempts: 0, correct: 0, stopped: 0, streak: 0, bestStreak: 0, bestTimeSec: null, bestTimeByDifficulty: {} },
  attention: { attempts: 0, correct: 0, stopped: 0, streak: 0, bestStreak: 0, bestCount: 0, bestTotal: 0, bestTimeSec: null, bestTimeByDifficulty: {} },
  schulte: { attempts: 0, correct: 0, stopped: 0, bestStreak: 0, streak: 0, bestTimeSec: null, bestSize: 0, bestTimeByDifficulty: {} },
  exam: { bestTimeSec: null, bestTimeByDifficulty: {}, levels: {} },
  sessions: [],
};

const state = {
  progress: loadProgress(),
  math: {
    stage: "prep",
    answer: null,
    startedAt: null,
    timerId: null,
    seriesActive: false,
    seriesIndex: 0,
    totalRounds: 5,
    correctInSeries: 0,
    reviewRows: [],
    taskConfig: null,
  },
  numbers: {
    value: "",
    roundId: 0,
    running: false,
    startedAt: null,
    timerId: null,
    seriesActive: false,
    seriesIndex: 0,
    totalRounds: 6,
    digitsPerRound: 6,
    showSeconds: 1,
    allowedDigits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    correctInSeries: 0,
    awaitingAnswer: false,
    reviewRows: [],
    phase: "prep",
  },
  words: {
    value: [],
    revealedCount: 0,
    targetCount: 20,
    revealSeconds: 3,
    running: false,
    phase: "idle",
    startedAt: null,
    timerId: null,
    revealTimerId: null,
    stage: "prep",
  },
  guessWord: { words: [], index: 0, correct: 0, reviewRows: [], active: false, startedAt: null, stage: "prep" },
  whatWord: { words: [], index: 0, active: false, correct: 0, reviewRows: [], startedAt: null, stage: "prep" },
  balda: {
    chain: ["маска", "миска", "мишка", "мышка", "мышца"],
    chains: {
      3: [["лук", "лак", "мак"]],
      4: [["коза", "роза", "роса", "коса"]],
      5: [["маска", "миска", "мишка", "мышка", "мышца"]],
    },
    currentStep: 0,
    reviewRows: [],
    active: false,
    startedAt: null,
    timerId: null,
    stage: "prep",
  },
  attention: {
    fileName: "",
    imageUrl: "",
    file: null,
    timerId: null,
    hideTimerId: null,
    startedAt: null,
    timeLeft: 0,
    visible: false,
    notes: "",
    loadingDescription: false,
    comparing: false,
    randomLoading: false,
    sourceLabel: "",
    completed: false,
    descriptionReady: false,
    loadToken: 0,
    stage: "prep",
  },
  schulte: {
    values: [],
    size: 5,
    nextValue: 1,
    useLetters: false,
    symbolMode: "numbers",
    startedAt: null,
    timerId: null,
    active: false,
    errors: 0,
    stage: "prep",
  },
  exam: { active: false, startedAt: null, timerId: null, queue: [], currentIndex: -1, currentTask: null, phase: "idle", revealToken: 0, correctCount: 0, results: [] },
  assessment: {
    active: false,
    queue: [],
    currentIndex: -1,
    currentTask: null,
    phase: "idle",
    revealToken: 0,
    correctCount: 0,
    results: [],
  },
};

let dailyTrainingPlan;
let previousAssessmentScores = null;
let hasPreviousAssessment = false;

let wordPoolRuSimple = [
  "солнце", "ручка", "река", "книга", "кофе", "мост", "парус", "яблоко",
  "огонь", "дверь", "зебра", "океан", "память", "часы", "камень", "птица",
  "карандаш", "город", "весна", "снег", "груша", "чашка", "лес", "волна",
  "театр", "карта", "лист", "лампа", "ветер", "стакан", "музыка", "площадь",
  "хлеб", "свеча", "цветок", "дорога", "письмо", "звезда", "щит", "метро",
  "сыр", "космос", "клавиша", "фонарь", "озеро", "радуга", "сахар", "школа",
];
let wordPoolRuComplex = [
  "абстракция", "алгоритм", "архипелаг", "великолепие", "гипотеза", "гравитация",
  "диаграмма", "интеграция", "комбинаторика", "концентрация", "лаборатория",
  "метафора", "многоугольник", "наблюдательность", "непрерывность", "ориентация",
  "параллелепипед", "перспектива", "последовательность", "предположение",
  "противоречие", "равновесие", "рефлексия", "самоорганизация", "синхронизация",
  "стратегия", "трансформация", "треугольник", "уравновешенность", "ускорение",
  "фантазия", "характеристика", "целеустремленность", "цикличность", "эволюция",
  "эффективность", "эксперимент", "взаимосвязь", "симметрия", "композиция",
  "логистика", "продуктивность", "дисциплина", "мотивация", "сосредоточенность",
  "конфигурация", "кристаллизация", "классификация", "интерпретация", "унификация",
];
let wordPoolEnSimple = [
  "sun", "pen", "river", "book", "coffee", "bridge", "apple", "fire",
  "door", "ocean", "memory", "clock", "stone", "bird", "city", "spring",
  "snow", "cup", "forest", "wave", "map", "leaf", "lamp", "wind",
  "music", "flower", "road", "letter", "star", "shield", "metro", "lake",
  "rainbow", "sugar", "school", "bread", "candle", "planet", "window", "garden",
  "smile", "voice", "pencil", "table", "mountain", "cloud", "beach", "island",
];
let wordPoolEnComplex = [
  "abstraction", "algorithm", "archipelago", "hypothesis", "gravity", "diagram",
  "integration", "combinatorics", "concentration", "laboratory", "metaphor", "observer",
  "continuity", "orientation", "perspective", "sequence", "assumption", "contradiction",
  "equilibrium", "reflection", "synchronization", "strategy", "transformation", "triangle",
  "acceleration", "imagination", "characteristic", "consistency", "evolution", "efficiency",
  "experiment", "symmetry", "composition", "logistics", "productivity", "discipline",
  "motivation", "focus", "configuration", "crystallization", "classification", "interpretation",
  "unification", "adaptability", "optimization", "analysis", "innovation", "resilience",
];

const tabs = [...document.querySelectorAll(".tab-btn")];
const trainerFilters = [...document.querySelectorAll(".trainer-filter")];
const trainerCards = [...document.querySelectorAll(".trainer-card")];
const trainerDetailHeader = document.getElementById("trainer-detail-header");
const trainerDetailIntro = document.getElementById("trainer-detail-intro");
const trainerMenuToggle = document.getElementById("trainer-menu-toggle");
const trainerDrawerLayer = document.getElementById("trainer-drawer-layer");
const trainerDrawerBackdrop = document.getElementById("trainer-drawer-backdrop");
const trainerCatalogLink = document.getElementById("trainer-catalog-link");
const trainerCurrentName = document.getElementById("trainer-current-name");
const trainerDetailTitle = document.getElementById("trainer-detail-title");
const trainerDetailDescription = document.getElementById("trainer-detail-description");
const trainerSteps = [...document.querySelectorAll(".trainer-step")];
const trainerStepsEl = document.querySelector(".trainer-steps");
const trainingPlanSection = document.getElementById("training-plan");
const trainingPlanCardEl = document.getElementById("training-plan-card");
const trainingPlanTodayEl = document.getElementById("training-plan-today");
const trainingPlanYesterdayEl = document.getElementById("training-plan-yesterday");
const trainingPlanListEl = document.getElementById("training-plan-list");
const trainingPlanPercentEl = document.getElementById("training-plan-percent");
const trainingPlanProgressEl = document.getElementById("training-plan-progress");
const trainingPlanProgressFillEl = document.getElementById("training-plan-progress-fill");
const trainingPlanProgressLabelEl = document.getElementById("training-plan-progress-label");
const trainingPlanContinueEl = document.getElementById("training-plan-continue");
const trainingPlanNoteEl = document.getElementById("training-plan-note");
const trainingPlanFirstAssessmentLinkEl = document.getElementById("training-plan-first-assessment-link");
const trainingPlanAssessmentLinkEl = document.getElementById("training-plan-assessment-link");
const trainingPlanProfileButtonEl = document.getElementById("training-plan-profile-button");
const assessmentStartButton = document.getElementById("start-assessment");
const assessmentRepeatButton = document.getElementById("repeat-assessment");
const assessmentCooldownNote = document.getElementById("assessment-cooldown");
const ASSESSMENT_COOLDOWN_MS = 2 * 60 * 1000; // Retained only to read legacy cooldown-reset events.
const GUEST_ASSESSMENT_KEY = "mnemonic_lab_guest_assessment";
const ASSESSMENT_DEMO_SCORES = {
  numbers: { correct: 3, total: 4 },
  "guess-word": { correct: 2, total: 4 },
  math: { correct: 3, total: 5 },
};
let assessmentLastCompletedAt = null;
let assessmentCompletionUserId = null;

function assessmentDemoScoresKey(userId) {
  return `mnemonic_lab_assessment_demo_scores_${userId}`;
}

function assessmentScoresKey(userId) {
  return `mnemonic_lab_assessment_scores_${userId}`;
}

function isAssessmentTestUser(user) {
  const displayName = String(user?.user_metadata?.display_name || "").trim().toLocaleLowerCase("ru-RU");
  return Boolean(user)
    && displayName === "иван"
    && ["localhost", "127.0.0.1"].includes(window.location.hostname);
}

function isTrainingProgramCompleteForAssessment() {
  return Boolean(dailyTrainingPlan?.assessmentCycleCompleted);
}

function syncAssessmentAccess(user = window.mnemonicAuth?.getUser()) {
  const isAuthorized = Boolean(user);
  const completedAt = isAuthorized ? getAssessmentCompletionTime(user) : null;
  const hasCompleted = Boolean(completedAt);
  const canRepeat = isTrainingProgramCompleteForAssessment();
  const startLabel = isAuthorized ? "Оценить свои навыки" : "Начать оценку";
  if (assessmentStartButton.textContent !== startLabel) assessmentStartButton.textContent = startLabel;
  assessmentStartButton.hidden = isAuthorized && hasCompleted;
  assessmentRepeatButton.hidden = !isAuthorized || !hasCompleted;
  assessmentRepeatButton.disabled = !isAuthorized || !canRepeat;
  assessmentCooldownNote.hidden = !isAuthorized || !hasCompleted;
  assessmentCooldownNote.textContent = !hasCompleted
    ? ""
    : canRepeat
      ? "Программа тренировок завершена. Можно пройти повторную оценку."
      : "Заверши планы тренировок и вернись для повторной оценки.";
}

function getAssessmentCompletionTime(user) {
  if (!user?.id) return null;
  if (assessmentCompletionUserId === user.id && Number.isFinite(assessmentLastCompletedAt)) {
    return assessmentLastCompletedAt;
  }
  try {
    const stored = Number(localStorage.getItem(`mnemonic_lab_assessment_completed_${user.id}`));
    if (Number.isFinite(stored) && stored > 0) return stored;
  } catch {
    // Continue with the legacy plan migration if local timestamp storage is unavailable.
  }

  const legacyCompletionTime = getLegacyAssessmentCompletionTime(user.id);
  if (!legacyCompletionTime) return null;

  assessmentLastCompletedAt = legacyCompletionTime;
  assessmentCompletionUserId = user.id;
  try {
    localStorage.setItem(`mnemonic_lab_assessment_completed_${user.id}`, String(legacyCompletionTime));
  } catch (error) {
    console.warn("Не удалось сохранить перенесённое время оценки:", error);
  }
  const completedAt = new Date(legacyCompletionTime).toISOString();
  void saveRemoteAttempt("assessment-completed", true, { completedAt, legacyEstimate: true }, completedAt);
  return legacyCompletionTime;
}

function getLegacyAssessmentCompletionTime(userId) {
  const keys = [`${TRAINING_PLAN_KEY}_${userId}`, TRAINING_PLAN_KEY];
  for (const key of keys) {
    try {
      const plan = JSON.parse(localStorage.getItem(key) || "null");
      if (!plan?.assessmentCompleted || !/^\d{4}-\d{2}-\d{2}$/.test(plan.date || "")) continue;
      const estimatedTime = new Date(`${plan.date}T23:59:59.999`).getTime();
      if (Number.isFinite(estimatedTime)) return estimatedTime;
    } catch {
      // Ignore invalid legacy plan data and check the next key.
    }
  }
  return null;
}

function formatAssessmentCooldown(milliseconds) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${days} дн. ${String(hours).padStart(2, "0")} ч. ${String(minutes).padStart(2, "0")} мин. ${String(seconds).padStart(2, "0")} с.`;
}

function getAssessmentScoreSnapshot(results = []) {
  return Object.fromEntries(results.map((result) => {
    const rows = result.reviewRows || [];
    return [result.kind, { correct: rows.filter((row) => row.correct).length, total: rows.length }];
  }));
}

function getPreviousAssessmentScoreSnapshot(user = window.mnemonicAuth?.getUser()) {
  if (previousAssessmentScores && Object.keys(previousAssessmentScores).length) return previousAssessmentScores;
  if (user?.id) {
    try {
      const saved = JSON.parse(localStorage.getItem(assessmentScoresKey(user.id)) || "null");
      if (saved && Object.keys(saved).length) return saved;
    } catch {
      // Fall back to the accuracy stored with the personal training plan.
    }
  }

  if (!dailyTrainingPlan?.assessmentCompleted) return null;
  // Older assessment versions always used these round counts; the plan's
  // current difficulty may already have changed after that result.
  const roundCounts = { numbers: 4, "guess-word": 4, math: 5 };
  const scores = {};
  dailyTrainingPlan.tasks.forEach((task) => {
    const kind = task.assessmentKind;
    const accuracy = Number(task.assessmentAccuracy);
    const total = roundCounts[kind];
    if (!kind || !Number.isFinite(accuracy) || !total) return;
    scores[kind] = { correct: Math.round(accuracy * total), total };
  });
  return Object.keys(scores).length ? scores : null;
}

function saveAssessmentCompletion(results, user, completedAt = Date.now()) {
  if (!user?.id) return;
  const scores = getAssessmentScoreSnapshot(results);
  try {
    localStorage.setItem(assessmentScoresKey(user.id), JSON.stringify(scores));
  } catch (error) {
    console.warn("Не удалось сохранить результаты оценки локально:", error);
  }
  try {
    localStorage.removeItem(assessmentDemoScoresKey(user.id));
  } catch {
    // The real result is also stored remotely, so a stale demo baseline can be ignored.
  }
  assessmentLastCompletedAt = completedAt;
  assessmentCompletionUserId = user.id;
  try {
    localStorage.setItem(`mnemonic_lab_assessment_completed_${user.id}`, String(completedAt));
  } catch (error) {
    console.warn("Не удалось сохранить локальное время оценки:", error);
  }
  const completedAtIso = new Date(completedAt).toISOString();
  void saveRemoteAttempt("assessment-completed", true, { completedAt: completedAtIso, assessmentScores: scores }, completedAtIso);
  syncAssessmentAccess(user);
}

syncAssessmentAccess();
window.setInterval(() => syncAssessmentAccess(), 1000);

const syncStickyHeader = () => {
  trainerDetailHeader.classList.toggle("is-scrolled", window.scrollY > 12);
};

window.addEventListener("scroll", syncStickyHeader, { passive: true });
syncStickyHeader();

const trainingPlanTemplateSets = [
  [
    { exercise: "number-series", progressMode: "numbers", category: "memory", title: "Тренировка памяти", details: "Числовой ряд", icon: "number-series", assessmentKind: "numbers" },
    { exercise: "guess-word", progressMode: "guess-word", category: "attention", title: "Тренировка внимания", details: "Угадай слово", icon: "guess-word", assessmentKind: "guess-word" },
    { exercise: "math", progressMode: "math", category: "thinking", title: "Тренировка мышления", details: "Счёт в уме", icon: "math", assessmentKind: "math" },
  ],
  [
    { exercise: "words", progressMode: "words", category: "memory", title: "Тренировка памяти", details: "Запоминание слов", icon: "words", assessmentKind: "words" },
    { exercise: "schulte", progressMode: "schulte", category: "attention", title: "Тренировка внимания", details: "Таблицы Шульте", icon: "schulte", assessmentKind: "schulte" },
    { exercise: "balda", progressMode: "balda", category: "thinking", title: "Тренировка мышления", details: "Балда", icon: "balda", assessmentKind: "balda" },
  ],
];
let trainingPlanTemplates = trainingPlanTemplateSets[0];
const trainingPlanDifficultyLabels = { easy: "Лёгкая", medium: "Средняя", hard: "Высокая", expert: "Экспертная" };
const trainingPlanMathDifficulty = { easy: "easy", medium: "hard", hard: "medium", expert: "expert" };
const trainingPlanGuessWordDifficulty = { easy: "60", medium: "65", hard: "70" };
const TRAINING_PLAN_COOLDOWN_MS = 90 * 1000;
const trainingPlanSession = { active: false, currentExercise: null };
let trainingPlanView = "today";

dailyTrainingPlan = loadDailyTrainingPlan();

function trainingPlanDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function snapshotTrainingPlan(plan) {
  if (!plan?.tasks?.length || !plan.tasks.every((task) => task.done)) return null;
  return {
    date: plan.date || trainingPlanDateKey(),
    setIndex: getTrainingPlanSetIndex(plan),
    completedAt: plan.completedAt || null,
    tasks: plan.tasks.map((task) => ({
      exercise: task.exercise,
      progressMode: task.progressMode,
      category: task.category,
      title: task.title,
      details: task.details,
      icon: task.icon,
      assessmentKind: task.assessmentKind,
      planDifficulty: task.planDifficulty || "medium",
      done: true,
      passed: task.passed,
    })),
  };
}

function getPreviousTrainingPlanSnapshot(plan = dailyTrainingPlan) {
  if (plan?.previousPlan?.tasks?.length) return plan.previousPlan;
  if (!plan?.tasks?.length) return null;

  const currentSetIndex = getTrainingPlanSetIndex(plan);
  const previousSetIndex = (currentSetIndex - 1 + trainingPlanTemplateSets.length) % trainingPlanTemplateSets.length;
  const completedSets = new Set(Array.isArray(plan.completedSets) ? plan.completedSets : []);
  const currentSetComplete = plan.tasks.every((task) => task.done);
  const previousSetWasCompleted = completedSets.has(previousSetIndex)
    || (currentSetIndex > 0 && currentSetComplete);
  if (!previousSetWasCompleted) return null;

  return {
    date: plan.date || trainingPlanDateKey(),
    setIndex: previousSetIndex,
    completedAt: null,
    historySummaryOnly: true,
    tasks: trainingPlanTemplateSets[previousSetIndex].map((task) => ({
      ...task,
      planDifficulty: null,
      done: true,
      passed: undefined,
      historySummaryOnly: true,
    })),
  };
}

function getTrainingPlanSetIndex(plan) {
  if (Number.isInteger(plan?.setIndex)) {
    return ((plan.setIndex % trainingPlanTemplateSets.length) + trainingPlanTemplateSets.length) % trainingPlanTemplateSets.length;
  }
  const firstExercise = plan?.tasks?.[0]?.exercise;
  const inferredIndex = trainingPlanTemplateSets.findIndex((set) => set.some((task) => task.exercise === firstExercise));
  return inferredIndex >= 0 ? inferredIndex : 0;
}

function getTrainingPlanDifficultyLevels(exercise) {
  return ["guess-word", "schulte", "balda"].includes(exercise)
    ? ["easy", "medium", "hard"]
    : ["easy", "medium", "hard", "expert"];
}

function trainingPlanStorageKey() {
  const userId = window.mnemonicAuth?.getUser()?.id;
  return userId ? `${TRAINING_PLAN_KEY}_${userId}` : TRAINING_PLAN_KEY;
}

function trainingPlanDifficultyStorageKey() {
  return `${trainingPlanStorageKey()}_difficulty_by_exercise`;
}

function loadTrainingPlanDifficulties() {
  try {
    const saved = JSON.parse(localStorage.getItem(trainingPlanDifficultyStorageKey()) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function saveTrainingPlanDifficulty(exercise, difficulty) {
  if (!exercise || !getTrainingPlanDifficultyLevels(exercise).includes(difficulty)) return;
  const saved = loadTrainingPlanDifficulties();
  saved[exercise] = difficulty;
  try {
    localStorage.setItem(trainingPlanDifficultyStorageKey(), JSON.stringify(saved));
  } catch (error) {
    console.warn("Не удалось сохранить сложность упражнения в плане:", error);
  }
}

function createDailyTrainingPlan(results = []) {
  const totalsByKind = {};
  results.forEach((result) => {
    const totals = totalsByKind[result.kind] || { correct: 0, total: 0 };
    (result.reviewRows || []).forEach((row) => {
      totals.total += 1;
      if (row.correct) totals.correct += 1;
    });
    totalsByKind[result.kind] = totals;
  });
  const accuracyByKind = Object.fromEntries(Object.entries(totalsByKind).map(([kind, totals]) => [
    kind,
    totals.total ? totals.correct / totals.total : null,
  ]));
  const resultsByKind = Object.fromEntries(results.map((result) => [result.kind, result]));
  const savedDifficulties = loadTrainingPlanDifficulties();
  const hasAssessment = results.length > 0;
  const tasks = trainingPlanTemplates.map((task) => {
    const previousTask = dailyTrainingPlan?.tasks?.find((item) => item.exercise === task.exercise);
    const levels = getTrainingPlanDifficultyLevels(task.exercise);
    const previousDifficulty = previousTask?.planDifficulty || savedDifficulties[task.exercise] || "medium";
    const result = task.assessmentKind ? resultsByKind[task.assessmentKind] : null;
    let planDifficulty = previousDifficulty;
    if (result) {
      const currentIndex = Math.max(0, levels.indexOf(previousDifficulty));
      const nextIndex = result.correct ? Math.min(currentIndex + 1, levels.length - 1) : Math.max(currentIndex - 1, 0);
      planDifficulty = levels[nextIndex];
    }
    return {
      ...task,
      done: previousTask?.exercise === task.exercise && Boolean(previousTask.done),
      passed: previousTask?.exercise === task.exercise ? previousTask.passed : undefined,
      assessmentAccuracy: task.assessmentKind ? accuracyByKind[task.assessmentKind] ?? previousTask?.assessmentAccuracy ?? null : null,
      planDifficulty,
    };
  });
  const previousPlanComplete = dailyTrainingPlan?.tasks?.length
    && dailyTrainingPlan.tasks.every((task) => task.done);
  return {
    date: trainingPlanDateKey(),
    setIndex: trainingPlanTemplateSets.indexOf(trainingPlanTemplates),
    assessmentCompleted: hasAssessment || Boolean(dailyTrainingPlan?.assessmentCompleted),
    completedAt: previousPlanComplete ? dailyTrainingPlan.completedAt || null : null,
    completedSets: Array.isArray(dailyTrainingPlan?.completedSets) ? [...dailyTrainingPlan.completedSets] : [],
    assessmentCycleCompleted: Boolean(dailyTrainingPlan?.assessmentCycleCompleted),
    previousPlan: dailyTrainingPlan?.previousPlan || null,
    tasks,
  };
}

function loadDailyTrainingPlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(trainingPlanStorageKey()) || "null");
    if (Array.isArray(saved?.tasks) && saved.tasks.length) {
      const setIndex = getTrainingPlanSetIndex(saved);
      const completedSets = Array.isArray(saved.completedSets)
        ? [...saved.completedSets]
        : saved.tasks.every((task) => task.done) ? [setIndex] : [];
      const isFreshAssessmentPlan = setIndex === 0
        && completedSets.length === 0
        && saved.tasks.some((task) => !task.done);
      trainingPlanTemplates = trainingPlanTemplateSets[setIndex];
      return {
        ...saved,
        setIndex,
        completedSets,
        previousPlan: isFreshAssessmentPlan ? null : saved.previousPlan || null,
        assessmentCycleCompleted: Boolean(saved.assessmentCycleCompleted),
        tasks: trainingPlanTemplates.map((template) => {
          const previous = saved.tasks.find((task) => task.exercise === template.exercise);
          return {
            ...template,
            done: Boolean(previous?.done),
            passed: previous?.passed,
            assessmentAccuracy: previous?.assessmentAccuracy ?? null,
            planDifficulty: previous?.planDifficulty || "medium",
          };
        }),
      };
    }
  } catch (error) {
    console.warn("Не удалось загрузить план тренировок:", error);
  }
  return createDailyTrainingPlan();
}

function saveDailyTrainingPlan() {
  try {
    localStorage.setItem(trainingPlanStorageKey(), JSON.stringify(dailyTrainingPlan));
  } catch (error) {
    console.warn("Не удалось сохранить план тренировок:", error);
  }
}

function renderDailyTrainingPlan() {
  if (!trainingPlanListEl || !dailyTrainingPlan) return;
  const isAuthorized = Boolean(window.mnemonicAuth?.getUser());
  if (!isAuthorized) trainingPlanView = "today";
  const previousPlan = getPreviousTrainingPlanSnapshot(dailyTrainingPlan);
  const isViewingYesterday = trainingPlanView === "yesterday" && Boolean(previousPlan?.tasks?.length);
  const displayPlan = isViewingYesterday ? previousPlan : dailyTrainingPlan;
  const displayTasks = displayPlan.tasks;
  trainingPlanTodayEl.classList.toggle("is-active", !isViewingYesterday);
  trainingPlanTodayEl.setAttribute("aria-pressed", String(!isViewingYesterday));
  trainingPlanYesterdayEl.classList.toggle("is-active", isViewingYesterday);
  trainingPlanYesterdayEl.setAttribute("aria-pressed", String(isViewingYesterday));
  trainingPlanYesterdayEl.disabled = !isAuthorized || !previousPlan?.tasks?.length;
  trainingPlanContinueEl.hidden = isViewingYesterday;
  trainingPlanNoteEl.hidden = isViewingYesterday;
  trainingPlanFirstAssessmentLinkEl.hidden = isViewingYesterday;
  trainingPlanAssessmentLinkEl.hidden = isViewingYesterday;
  trainingPlanCardEl.classList.toggle("is-guest", !isAuthorized);
  trainingPlanCardEl.querySelector(".training-plan-heading").hidden = !isAuthorized;
  document.querySelector(".training-plan-progress-copy").hidden = !isAuthorized;
  trainingPlanProgressEl.hidden = !isAuthorized;
  const tasks = displayTasks;
  if (!isAuthorized) {
    trainingPlanPercentEl.textContent = "0%";
    trainingPlanProgressFillEl.style.width = "0%";
    trainingPlanProgressEl.setAttribute("aria-valuenow", "0");
    trainingPlanProgressLabelEl.textContent = "";
    trainingPlanContinueEl.textContent = "Начать тренировку";
    trainingPlanContinueEl.dataset.exercise = "";
    trainingPlanListEl.innerHTML = tasks.map((task) => `<div class="training-plan-item guest-training-plan-item">
      <span class="training-plan-item-icon"><img src="assets/trainer-icons/${task.icon}.png" alt="" /></span>
      <span class="training-plan-item-copy"><strong class="training-plan-item-title">${task.title}</strong><span class="training-plan-item-detail">${task.details}</span></span>
    </div>`).join("");
    updateTrainingPlanRefreshState();
    return;
  }
  const completedCount = tasks.filter((task) => task.done).length;
  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const nextIndex = isViewingYesterday ? -1 : tasks.findIndex((task) => !task.done);
  const planComplete = tasks.length > 0 && nextIndex < 0;
  if (!isViewingYesterday && planComplete && (!dailyTrainingPlan.completedAt || !Number.isFinite(Number(dailyTrainingPlan.completedAt)))) {
    dailyTrainingPlan.completedAt = Date.now();
    saveDailyTrainingPlan();
  }
  trainingPlanPercentEl.textContent = `${progress}%`;
  trainingPlanProgressFillEl.style.width = `${progress}%`;
  trainingPlanProgressEl.setAttribute("aria-valuenow", String(progress));
  trainingPlanProgressLabelEl.textContent = "";
  trainingPlanContinueEl.textContent = planComplete
    ? "Обновить план"
    : completedCount
      ? "Продолжить тренировку"
      : "Начать тренировку";
  trainingPlanContinueEl.dataset.exercise = tasks[nextIndex]?.exercise || "";
  trainingPlanListEl.innerHTML = tasks.map((task, index) => {
    const isNext = !isViewingYesterday && index === nextIndex;
    const statusClass = task.done ? task.passed === false ? "is-failed" : "is-complete" : isNext ? "is-up-next" : "is-pending";
    const statusText = task.done
      ? task.passed === true ? "Пройдено" : task.passed === false ? "Не пройдено" : "Выполнено"
      : isNext ? "Следующее" : "Ожидает выполнения";
    const resultClass = task.done && task.passed === false ? "is-failed" : statusClass;
    const disabled = !isNext || !window.mnemonicAuth?.getUser() ? "disabled" : "";
    const planDifficulty = task.planDifficulty || "medium";
    const taskDetail = task.historySummaryOnly
      ? task.details
      : `${task.details} · Сложность: ${trainingPlanDifficultyLabels[planDifficulty] || trainingPlanDifficultyLabels.medium}`;
    return `<div class="training-plan-item ${statusClass}">
      <span class="training-plan-item-icon"><img src="assets/trainer-icons/${task.icon}.png" alt="" /></span>
      <span class="training-plan-item-copy"><strong class="training-plan-item-title">${task.title}</strong><span class="training-plan-item-detail">${taskDetail}</span><span class="training-plan-status ${resultClass}">${statusText}</span></span>
      <button type="button" class="training-plan-state-icon training-plan-launch ${statusClass}" data-exercise="${task.exercise}" ${disabled} aria-label="${isNext ? `Начать ${task.title}` : `${statusText}: ${task.title}`}"></button>
    </div>`;
  }).join("");
  if (isViewingYesterday) {
    trainingPlanPercentEl.textContent = `${progress}%`;
    trainingPlanProgressFillEl.style.width = `${progress}%`;
    trainingPlanProgressEl.setAttribute("aria-valuenow", String(progress));
    trainingPlanNoteEl.hidden = !displayPlan.historySummaryOnly;
    trainingPlanNoteEl.textContent = displayPlan.historySummaryOnly
      ? "Предыдущий круг завершён. Детальные результаты не сохранились."
      : "";
    trainingPlanContinueEl.hidden = true;
  } else {
    trainingPlanContinueEl.hidden = false;
    updateTrainingPlanRefreshState();
  }
}

function updateTrainingPlanRefreshState() {
  if (!dailyTrainingPlan || !trainingPlanContinueEl || !trainingPlanNoteEl) return;
  const isAuthorized = Boolean(window.mnemonicAuth?.getUser());
  trainingPlanProfileButtonEl.hidden = !isAuthorized;
  trainingPlanFirstAssessmentLinkEl.hidden = isAuthorized;
  if (!isAuthorized) {
    trainingPlanContinueEl.textContent = "Начать тренировку";
    trainingPlanContinueEl.dataset.exercise = "";
    trainingPlanContinueEl.disabled = true;
    trainingPlanNoteEl.hidden = true;
    trainingPlanNoteEl.textContent = "";
    trainingPlanAssessmentLinkEl.hidden = true;
    return;
  }
  const allTasksComplete = dailyTrainingPlan.tasks.length > 0 && dailyTrainingPlan.tasks.every((task) => task.done);
  if (!allTasksComplete) {
    trainingPlanContinueEl.disabled = false;
    trainingPlanNoteEl.hidden = true;
    trainingPlanNoteEl.textContent = "";
    trainingPlanAssessmentLinkEl.hidden = true;
    return;
  }
  if (!dailyTrainingPlan.completedAt || !Number.isFinite(Number(dailyTrainingPlan.completedAt))) {
    dailyTrainingPlan.completedAt = Date.now();
    saveDailyTrainingPlan();
  }
  const remainingMs = Math.max(0, Number(dailyTrainingPlan.completedAt) + TRAINING_PLAN_COOLDOWN_MS - Date.now());
  trainingPlanContinueEl.textContent = "Обновить план";
  trainingPlanContinueEl.dataset.exercise = "";
  const canRepeatAssessment = Boolean(dailyTrainingPlan.assessmentCycleCompleted);
  trainingPlanContinueEl.disabled = remainingMs > 0 || canRepeatAssessment;
  trainingPlanNoteEl.hidden = canRepeatAssessment || remainingMs <= 0;
  trainingPlanNoteEl.textContent = trainingPlanNoteEl.hidden
    ? ""
    : `До обновления плана: ${formatAssessmentCooldown(remainingMs)}`;
  trainingPlanAssessmentLinkEl.hidden = !canRepeatAssessment;
}

function updateCompletedTrainingPlan() {
  if (trainingPlanContinueEl.disabled) return;
  const previousPlan = dailyTrainingPlan;
  const nextSetIndex = (getTrainingPlanSetIndex(previousPlan) + 1) % trainingPlanTemplateSets.length;
  trainingPlanTemplates = trainingPlanTemplateSets[nextSetIndex];
  dailyTrainingPlan = createDailyTrainingPlan();
  dailyTrainingPlan.setIndex = nextSetIndex;
  dailyTrainingPlan.assessmentCompleted = Boolean(previousPlan.assessmentCompleted);
  dailyTrainingPlan.completedAt = null;
  dailyTrainingPlan.completedSets = Array.isArray(previousPlan.completedSets) ? [...previousPlan.completedSets] : [];
  dailyTrainingPlan.assessmentCycleCompleted = Boolean(previousPlan.assessmentCycleCompleted);
  dailyTrainingPlan.previousPlan = snapshotTrainingPlan(previousPlan) || previousPlan.previousPlan || null;
  trainingPlanView = "today";
  trainingPlanSession.active = false;
  trainingPlanSession.currentExercise = null;
  resetTrainingPlanAgainButtons();
  saveDailyTrainingPlan();
  renderDailyTrainingPlan();
  renderCognitiveProfile();
  syncAssessmentAccess();
}

function launchTrainingPlanTask(exercise) {
  if (!exercise) return;
  resetTrainingPlanAgainButtons();
  trainingPlanSession.active = true;
  trainingPlanSession.currentExercise = exercise;
  const task = dailyTrainingPlan?.tasks.find((item) => item.exercise === exercise);
  const difficultySelectId = {
    "number-series": "num-difficulty",
    "guess-word": "guess-word-percent",
    math: "math-difficulty",
    words: "word-level",
    schulte: "schulte-difficulty",
    balda: "balda-difficulty",
  }[exercise];
  const difficultySelect = difficultySelectId ? document.getElementById(difficultySelectId) : null;
  const difficultyValue = exercise === "math"
    ? trainingPlanMathDifficulty[task?.planDifficulty]
    : exercise === "guess-word"
      ? trainingPlanGuessWordDifficulty[task?.planDifficulty]
      : task?.planDifficulty;
  if (difficultySelect && difficultyValue && [...difficultySelect.options].some((option) => option.value === difficultyValue)) {
    difficultySelect.value = difficultyValue;
    difficultySelect.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if (exercise === "schulte" && schulteSymbolModeEl.value !== "mixed") {
    schulteSymbolModeEl.value = "mixed";
    schulteSymbolModeEl.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if (window.location.hash === `#${exercise}`) {
    openTrainerPage(exercise);
  } else {
    window.location.hash = exercise;
  }
}

function resetTrainingPlanAgainButtons() {
  ["math-again", "num-again", "guess-word-again", "word-again", "schulte-again", "balda-again"].forEach((id) => {
    const button = document.getElementById(id);
    if (button) button.textContent = "Ещё упражнение";
  });
}

function leaveTrainingPlanExercise() {
  trainingPlanSession.active = false;
  trainingPlanSession.currentExercise = null;
  resetTrainingPlanAgainButtons();
}

function returnFromTrainingPlanExercise(mode) {
  if (!trainingPlanSession.active) return false;
  const currentTask = dailyTrainingPlan?.tasks.find((task) => task.exercise === trainingPlanSession.currentExercise);
  if (!currentTask || currentTask.progressMode !== mode || !currentTask.done) return false;
  leaveTrainingPlanExercise();
  returnToTrainingPlan();
  return true;
}

function updateTrainingPlanResultAction(mode, button) {
  if (!trainingPlanSession.active) return;
  const task = dailyTrainingPlan?.tasks.find((item) => item.exercise === trainingPlanSession.currentExercise);
  if (!task || task.progressMode !== mode || !task.done) return;
  button.textContent = "Вернуться к плану";
}

function returnToTrainingPlan() {
  if (window.location.hash !== "#home") window.location.hash = "home";
  openTrainerCatalog();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    trainingPlanSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

function markTrainingPlanTaskComplete(mode, passed) {
  const task = dailyTrainingPlan.tasks.find((item) => item.progressMode === mode || item.exercise === mode);
  if (!task || task.done) return;
  task.done = true;
  task.passed = Boolean(passed);
  saveTrainingPlanDifficulty(task.exercise, getExerciseDifficulty(task.progressMode));
  if (dailyTrainingPlan.tasks.every((planTask) => planTask.done)) {
    const completedSets = new Set(dailyTrainingPlan.completedSets || []);
    completedSets.add(getTrainingPlanSetIndex(dailyTrainingPlan));
    dailyTrainingPlan.completedSets = [...completedSets];
    dailyTrainingPlan.assessmentCycleCompleted = completedSets.size >= trainingPlanTemplateSets.length;
  }
  saveDailyTrainingPlan();
  renderDailyTrainingPlan();
  syncAssessmentAccess();
}

renderDailyTrainingPlan();
window.setInterval(updateTrainingPlanRefreshState, 1000);

const cognitiveProfileDialog = document.getElementById("cognitive-profile-dialog");
const cognitiveSkillListEl = document.getElementById("cognitive-skill-list");
const cognitiveDaysValueEl = document.getElementById("cognitive-days-value");
const cognitiveTimeValueEl = document.getElementById("cognitive-time-value");
const cognitiveRecentDaysValueEl = document.getElementById("cognitive-recent-days-value");
let cognitiveTempoValueEls = {};
let cognitiveTempoNoteEls = {};
const cognitiveSkills = [
  { title: "Память", modes: ["numbers", "words", "memory"], color: "memory" },
  { title: "Мышление", modes: ["math", "balda", "what-word"], color: "thinking" },
  { title: "Внимание", modes: ["guess-word", "attention", "schulte"], color: "attention" },
];

window.addEventListener("mnemonic-open-cognitive-profile", () => {
  renderCognitiveProfile();
  cognitiveProfileDialog.showModal();
});
window.addEventListener("mnemonic-auth-changed", (event) => {
  if (!event.detail?.user && cognitiveProfileDialog.open) cognitiveProfileDialog.close();
});
document.getElementById("cognitive-profile-close").addEventListener("click", () => cognitiveProfileDialog.close());

function setCognitiveStatHelp(button, expanded) {
  button.setAttribute("aria-expanded", String(expanded));
  document.getElementById(button.getAttribute("aria-controls")).hidden = !expanded;
}

function closeCognitiveStatHelp() {
  const button = cognitiveProfileDialog.querySelector('.cognitive-stat-help[aria-expanded="true"]');
  if (button) setCognitiveStatHelp(button, false);
  return button;
}

cognitiveProfileDialog.addEventListener("click", (event) => {
  if (event.target.closest(".cognitive-stat-tip")) return;
  const button = event.target.closest(".cognitive-stat-help");
  const previous = closeCognitiveStatHelp();
  if (button && button !== previous) setCognitiveStatHelp(button, true);
});
cognitiveProfileDialog.addEventListener("cancel", (event) => {
  const button = closeCognitiveStatHelp();
  if (!button) return;
  event.preventDefault();
  button.focus();
});
cognitiveProfileDialog.addEventListener("close", closeCognitiveStatHelp);

function renderCognitiveProfile() {
  if (!cognitiveSkillListEl) return;
  cognitiveSkillListEl.innerHTML = cognitiveSkills.map((skill) => {
    const totals = skill.modes.reduce((sum, mode) => ({
      attempts: sum.attempts + (state.progress[mode]?.training?.attempts || 0),
      correct: sum.correct + (state.progress[mode]?.training?.correct || 0),
    }), { attempts: 0, correct: 0 });
    const accuracy = totals.attempts ? Math.round((totals.correct / totals.attempts) * 100) : 0;
    const stats = totals.attempts
      ? `Верно ${totals.correct} из ${totals.attempts} · попыток ${totals.attempts}`
      : "Пока нет завершённых попыток";
    const accuracyLabel = totals.attempts ? `${accuracy}%` : "Нет данных";
    return `<article class="cognitive-skill-card">
      <div class="cognitive-skill-heading"><h3>${skill.title}</h3><strong>${accuracyLabel}</strong></div>
      <div class="cognitive-progress-track ${skill.color}" role="progressbar" aria-label="Точность навыка ${skill.title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${accuracy}"><span style="width:${accuracy}%"></span></div>
      <p class="cognitive-skill-foot">${stats}</p>
      <div class="cognitive-tempo-inline ${skill.color}">
        <div class="cognitive-tempo-heading"><span>Скорость выполнения</span><strong id="cognitive-tempo-${skill.color}" hidden></strong></div>
        <p class="cognitive-skill-foot" id="cognitive-tempo-note-${skill.color}" hidden>Пока недостаточно статистики для просчёта</p>
      </div>
    </article>`;
  }).join("");
  cognitiveTempoValueEls = Object.fromEntries(cognitiveSkills.map((skill) => [skill.color, document.getElementById(`cognitive-tempo-${skill.color}`)]));
  cognitiveTempoNoteEls = Object.fromEntries(cognitiveSkills.map((skill) => [skill.color, document.getElementById(`cognitive-tempo-note-${skill.color}`)]));
  void loadCognitiveActivityHistory();
}

function getCognitiveTempoChange(rows, allowedModes) {
  const groups = new Map();
  rows.forEach((row) => {
    const mode = row.exercise || row.mode;
    const score = row.score && typeof row.score === "object" ? row.score : {};
    const timeSec = Number(score.timeSec ?? row.timeSec);
    const difficulty = score.difficulty || row.difficulty;
    const at = Date.parse(row.created_at || row.at);
    if (!allowedModes.includes(mode) || row.success !== true || row.source === "assessment" || score.source === "assessment"
      || !Number.isFinite(timeSec) || timeSec <= 0 || !difficulty || !Number.isFinite(at)) return;
    const key = `${mode}:${difficulty}`;
    if (!groups.has(key)) groups.set(key, { mode, rows: [] });
    groups.get(key).rows.push({ timeSec, at });
  });

  const median = (values) => {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  };
  const changesByMode = new Map();
  groups.forEach(({ mode, rows: attempts }) => {
    attempts.sort((a, b) => a.at - b.at);
    if (attempts.length < 10) return;
    const firstMedian = median(attempts.slice(0, 5).map((attempt) => attempt.timeSec));
    const latestMedian = median(attempts.slice(-5).map((attempt) => attempt.timeSec));
    const change = ((firstMedian - latestMedian) / firstMedian) * 100;
    if (!changesByMode.has(mode)) changesByMode.set(mode, []);
    changesByMode.get(mode).push(change);
  });
  if (!changesByMode.size) return null;

  const modeChanges = [...changesByMode.values()].map((changes) => changes.reduce((sum, change) => sum + change, 0) / changes.length);
  return modeChanges.reduce((sum, change) => sum + change, 0) / modeChanges.length;
}

function renderCognitiveTempoSummary(rows) {
  cognitiveSkills.forEach((skill) => {
    const valueEl = cognitiveTempoValueEls[skill.color];
    const noteEl = cognitiveTempoNoteEls[skill.color];
    if (!valueEl || !noteEl) return;
    const change = getCognitiveTempoChange(rows, skill.modes);
    valueEl.hidden = change === null;
    noteEl.hidden = change !== null;
    if (change === null) return;
    const roundedChange = Math.round(change);
    valueEl.classList.toggle("is-positive", roundedChange > 0);
    valueEl.classList.toggle("is-negative", roundedChange < 0);
    valueEl.textContent = roundedChange > 0 ? `+${roundedChange}%` : `${roundedChange}%`;
  });
}

function formatCognitiveTrainingTime(seconds) {
  if (!seconds) return "0 ч";
  const hours = seconds / 3600;
  return hours < 0.1 ? `${Math.max(1, Math.round(seconds / 60))} мин` : `${hours.toFixed(1).replace(".", ",")} ч`;
}

function renderCognitiveActivitySummary(attemptRows = null) {
  const rows = attemptRows || state.progress.sessions;
  renderCognitiveTempoSummary(rows);
  const trainingModes = new Set(cognitiveSkills.flatMap((skill) => skill.modes));
  const dated = rows.filter((row) => trainingModes.has(row.exercise || row.mode)
    && row.score?.source !== "assessment"
    && Number.isFinite(Date.parse(row.created_at || row.at)));
  const planAttempts = dated.filter((row) => row.score?.status !== "stopped"
    && (row.score?.trainingPlan === true || row.trainingPlan === true));
  const planDays = new Set(planAttempts
    .filter((row) => row.success === true)
    .map((row) => trainingPlanDateKey(new Date(row.created_at || row.at))));
  const seconds = planAttempts.reduce((sum, row) => {
    const timeSec = Number(row.score?.timeSec ?? row.timeSec);
    return Number.isFinite(timeSec) && timeSec > 0 ? sum + timeSec : sum;
  }, 0);
  cognitiveDaysValueEl.textContent = String(planDays.size);
  cognitiveTimeValueEl.textContent = formatCognitiveTrainingTime(seconds);

  const windowDays = 7;
  const day = new Date();
  let recentDays = 0;
  for (let offset = 0; offset < windowDays; offset += 1) {
    if (planDays.has(trainingPlanDateKey(day))) recentDays += 1;
    day.setDate(day.getDate() - 1);
  }
  cognitiveRecentDaysValueEl.textContent = `${recentDays} из ${windowDays}`;
}

async function loadCognitiveActivityHistory() {
  const user = window.mnemonicAuth?.getUser();
  if (!user?.id || !window.mnemonicAuth?.client) {
    renderCognitiveActivitySummary();
    return;
  }
  const { data, error } = await window.mnemonicAuth.client
    .from("attempts")
    .select("exercise, success, score, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });
  if (error) {
    console.warn("Не удалось загрузить историю занятий профиля:", error.message);
    renderCognitiveActivitySummary();
    return;
  }
  const remoteIds = new Set((data || []).map((row) => row.score?.clientAttemptId).filter(Boolean));
  const pending = loadPendingAttempts(user.id).filter((attempt) => !remoteIds.has(attempt.id)).map((attempt) => ({
    exercise: attempt.exercise,
    success: attempt.success,
    score: attempt.score,
    created_at: attempt.createdAt,
  }));
  renderCognitiveActivitySummary([...(data || []), ...pending]);
}

document.getElementById("cognitive-statistics-link").addEventListener("click", () => {
  cognitiveProfileDialog.close();
  if (window.location.hash === "#progress") {
    openTrainerPage("progress");
    return;
  }
  window.location.hash = "progress";
});

const panels = {
  math: document.getElementById("math-panel"),
  "number-series": document.getElementById("number-series-panel"),
  numbers: document.getElementById("numbers-panel"),
  words: document.getElementById("words-panel"),
  "guess-word": document.getElementById("guess-word-panel"),
  "what-word": document.getElementById("what-word-panel"),
  attention: document.getElementById("attention-panel"),
  schulte: document.getElementById("schulte-panel"),
  balda: document.getElementById("balda-panel"),
  exam: document.getElementById("exam-panel"),
  assessment: document.getElementById("assessment-panel"),
  progress: document.getElementById("progress-panel"),
  leaderboard: document.getElementById("leaderboard-panel"),
};

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    leaveTrainingPlanExercise();
    const key = tab.dataset.tab;
    if (key === "exam") state.exam.isAssessment = false;
    closeTrainerDrawer();
    if (window.location.hash === `#${key}`) {
      openTrainerPage(key);
      return;
    }
    window.location.hash = key;
  });
});

trainerMenuToggle.addEventListener("click", openTrainerDrawer);
trainerDrawerBackdrop.addEventListener("click", closeTrainerDrawer);
trainerCatalogLink.addEventListener("click", openCatalogRoute);
document.querySelector(".trainer-drawer-home").addEventListener("click", () => {
  closeTrainerDrawer();
  if (window.location.hash !== "#home") window.location.hash = "home";
  openTrainerCatalog();
});
document.querySelectorAll("[data-home-target]").forEach((link) => {
  link.addEventListener("click", () => navigateToHomeSection(link.dataset.homeTarget));
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeTrainerDrawer();
});

window.addEventListener("hashchange", syncTrainerRoute);

trainerFilters.forEach((filterButton) => {
  filterButton.addEventListener("click", () => {
    const filter = filterButton.dataset.filter;
    trainerFilters.forEach((button) => {
      const isActive = button === filterButton;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    trainerCards.forEach((card) => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
  });
});

document.querySelectorAll(".trainer-drawer-category[data-filter]").forEach((categoryButton) => {
  categoryButton.addEventListener("click", () => {
    openTrainerCatalogAtFilter(categoryButton.dataset.filter);
  });
});

trainingPlanListEl.addEventListener("click", (event) => {
  const taskButton = event.target.closest(".training-plan-launch");
  if (taskButton && !taskButton.disabled) launchTrainingPlanTask(taskButton.dataset.exercise);
});
trainingPlanTodayEl.addEventListener("click", () => {
  trainingPlanView = "today";
  renderDailyTrainingPlan();
});
trainingPlanYesterdayEl.addEventListener("click", () => {
  if (!getPreviousTrainingPlanSnapshot(dailyTrainingPlan)?.tasks?.length) return;
  trainingPlanView = "yesterday";
  renderDailyTrainingPlan();
});
trainingPlanContinueEl.addEventListener("click", () => {
  const allTasksComplete = dailyTrainingPlan.tasks.length > 0 && dailyTrainingPlan.tasks.every((task) => task.done);
  if (allTasksComplete) updateCompletedTrainingPlan();
  else launchTrainingPlanTask(trainingPlanContinueEl.dataset.exercise);
});
trainingPlanAssessmentLinkEl.addEventListener("click", () => navigateToHomeSection("#home-assessment"));
trainingPlanFirstAssessmentLinkEl.addEventListener("click", () => navigateToHomeSection("#home-assessment"));
document.getElementById("training-plan-profile-button").addEventListener("click", () => {
  renderCognitiveProfile();
  cognitiveProfileDialog.showModal();
});

function openTrainerPage(key) {
  if (!panels[key]) return;
  if (trainingPlanSession.active && trainingPlanSession.currentExercise !== key) leaveTrainingPlanExercise();
  document.body.classList.add("trainer-page-open");
  document.body.classList.remove("trainer-home");
  document.body.classList.toggle(
    "training-plan-exercise",
    trainingPlanSession.active && trainingPlanSession.currentExercise === key,
  );
  trainerDetailIntro.hidden = false;
  tabs.forEach((button) => button.classList.toggle("active", button.dataset.tab === key));
  Object.entries(panels).forEach(([name, panel]) => {
    panel.classList.toggle("active", name === key);
  });
  if (key === "progress") renderProgress();
  if (key === "leaderboard") loadLeaderboard();
  const title = panels[key].querySelector(".panel-head h2")?.textContent?.trim();
  const description = panels[key].querySelector(".panel-head p")?.textContent?.trim();
  trainerCurrentName.textContent = title || "Тренажёр";
  trainerDetailTitle.textContent = title || "Тренажёр";
  trainerDetailDescription.textContent = description || "";
  trainerStepsEl.hidden = key === "progress" || key === "leaderboard" || (key === "assessment");
  document.body.classList.toggle("assessment-mode", key === "assessment");
  setTrainerStage(1);
  if (key === "math") setMathStage(state.math.stage);
  if (key === "number-series") setNumberStage(state.numbers.phase);
  if (key === "words") setWordStage(state.words.stage);
  if (key === "guess-word") setGuessWordStage(state.guessWord.stage);
  if (key === "what-word") setWhatWordStage(state.whatWord.stage);
  if (key === "balda") setBaldaStage(state.balda.stage);
  if (key === "attention") {
    setAttentionStage(state.attention.stage);
  }
  if (key === "schulte") setSchulteStage(state.schulte.stage);
  if (key === "assessment") setAssessmentStage(state.assessment.phase);
  if (key === "exam") setExamStage(state.exam.phase);
  document.title = title ? `${title} — Mnemonic Lab` : "Mnemonic Lab";
  requestAnimationFrame(() => panels[key].scrollIntoView({ behavior: "smooth", block: "start" }));
}

function setTrainerStage(stage) {
  trainerSteps.forEach((step, index) => {
    step.classList.toggle("active", index + 1 === stage);
  });
}

function setAssessmentStage(phase) {
  const assessmentPanelEl = document.getElementById("assessment-panel");
  const stage = phase === "done" ? "result" : phase === "idle" ? "prep" : phase === "tutorial" ? "tutorial" : "task";
  assessmentPanelEl.classList.toggle("assessment-is-active", state.assessment.active || phase === "done");
  assessmentPanelEl.classList.remove("assessment-stage-prep", "assessment-stage-tutorial", "assessment-stage-task", "assessment-stage-result");
  assessmentPanelEl.classList.add(`assessment-stage-${stage}`);
  assessmentPanelEl.classList.toggle("assessment-is-transitioning", phase === "transition");
  setTrainerStage(stage === "result" ? 3 : stage === "prep" ? 1 : 2);
}

function openTrainerCatalog() {
  if (trainingPlanSession.active) leaveTrainingPlanExercise();
  closeTrainerDrawer();
  document.body.classList.remove("trainer-page-open");
  document.body.classList.remove("assessment-mode");
  document.body.classList.remove("training-plan-exercise");
  document.body.classList.add("trainer-home");
  trainerDetailIntro.hidden = true;
  trainerCurrentName.textContent = "";
  tabs.forEach((button) => button.classList.remove("active"));
  Object.values(panels).forEach((panel) => panel.classList.remove("active"));
  document.title = "Mnemonic Lab";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openTrainerCatalogAtFilter(filter) {
  if (window.location.hash !== "#home") window.location.hash = "home";
  openTrainerCatalog();
  trainerFilters.find((button) => button.dataset.filter === filter)?.click();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.getElementById("trainer-menu").scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

function navigateToHomeSection(selector) {
  closeTrainerDrawer();
  if (window.location.hash !== "#home") window.location.hash = "home";
  openTrainerCatalog();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelector(selector)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

function openCatalogRoute() {
  if (window.location.hash === "#home" || !window.location.hash) {
    openTrainerCatalog();
    return;
  }
  window.location.hash = "home";
}

function openTrainerDrawer() {
  trainerDrawerLayer.hidden = false;
  document.body.classList.add("trainer-drawer-open");
  trainerDrawerLayer.querySelector(".trainer-drawer-sublink")?.focus();
}

function closeTrainerDrawer() {
  trainerDrawerLayer.hidden = true;
  document.body.classList.remove("trainer-drawer-open");
}

function syncTrainerRoute() {
  const key = window.location.hash.slice(1);
  if (panels[key]) {
    openTrainerPage(key);
  } else {
    openTrainerCatalog();
  }
}

window.addEventListener("load", syncTrainerRoute);

const mathTaskEl = document.getElementById("math-task");
const mathPanelEl = document.getElementById("math-panel");
const mathForm = document.getElementById("math-form");
const mathAnswer = document.getElementById("math-answer");
const mathAnswerValidationEl = document.getElementById("math-answer-validation");
const mathFeedback = document.getElementById("math-feedback");
const mathSubmitBtn = mathForm.querySelector('button[type="submit"]');
const mathSkipBtn = document.getElementById("math-skip");
const mathTimerEl = document.getElementById("math-timer");
const mathBestTimeEl = document.getElementById("math-best-time");
const mathDifficultyEl = document.getElementById("math-difficulty");
const mathSeriesProgressEl = document.getElementById("math-series-progress");
const mathReviewEl = document.getElementById("math-review");
const mathPreviewTagsEl = document.getElementById("math-preview-tags");
const mathPreviewNumberTypeEl = document.getElementById("math-preview-number-type");
const mathPreviewRoundsEl = document.getElementById("math-preview-rounds");
const mathPreviewExamplesEl = document.getElementById("math-preview-examples");
const mathNewBtn = document.getElementById("math-new");
const mathAgainBtn = document.getElementById("math-again");
const mathStopBtn = document.getElementById("math-stop");
const mathHelpEl = document.getElementById("math-help");
mathNewBtn.addEventListener("click", generateMathTask);
mathAgainBtn.addEventListener("click", () => {
  if (!returnFromTrainingPlanExercise("math")) resetMathExercise();
});
mathStopBtn.addEventListener("click", stopMathExercise);
mathSkipBtn.addEventListener("click", () => {
  if (state.math.answer === null) return;
  advanceMathSeries("пропуск", false);
});
mathDifficultyEl.addEventListener("change", () => {
  updateMathDifficultyPreview();
  updateMathBestTime();
});
mathAnswer.addEventListener("input", () => {
  mathAnswer.classList.remove("is-invalid");
  mathAnswer.placeholder = "Введи ответ";
  clearMathInputError();
  syncMathControls();
});

mathForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.math.answer === null) return;
  const rawValue = (mathAnswer.value || "").trim();
  if (!rawValue) return showMathInputError("Введи ответ в поле ввода");
  if (!/^\d+$/.test(rawValue)) return showMathInputError("Используй только цифры от 0 до 9");
  const value = Number(rawValue);
  const correct = value === state.math.answer;
  advanceMathSeries(value, correct);
});

function advanceMathSeries(actual, correct) {
  if (correct) state.math.correctInSeries += 1;
  state.math.reviewRows.push({
    index: state.math.seriesIndex,
    expression: mathTaskEl.textContent,
    expected: state.math.answer,
    actual,
    correct,
  });
  mathForm.reset();
  state.math.answer = null;
  if (state.math.seriesIndex >= state.math.totalRounds) {
    finishMathSeries();
  } else {
    showNextMathTask();
  }
}

function showMathInputError(message) {
  mathAnswerValidationEl.textContent = message;
  mathAnswer.classList.add("is-invalid");
  mathAnswer.focus();
  syncMathControls();
}

function clearMathInputError() {
  mathAnswerValidationEl.textContent = "";
}

function getMathTaskConfig() {
  const difficulty = mathDifficultyEl.value;
  const operations = difficulty === "medium" || difficulty === "expert"
    ? ["mul"]
    : difficulty === "hard"
      ? ["add", "sub"]
      : ["add", "sub", "mul"];
  const operation = operations[randomInt(0, operations.length - 1)];

  if (difficulty === "easy") {
    return { operation, bounds: { min: 1, max: 9 } };
  }

  if (difficulty === "hard") {
    return { operation, bounds: { min: 10, max: 99 } };
  }

  if (difficulty === "medium") {
    return { operation, bounds: { min: 10, max: 50 } };
  }

  if (difficulty === "expert") {
    return { operation, bounds: { min: 50, max: 99 } };
  }

  return { operation, bounds: { min: 10, max: 99 } };
}

const mathDifficultyPreviews = {
  easy: {
    tags: ["Сложение", "Вычитание", "Умножение"],
    ranges: ["1–9"],
    numberType: "Однозначные",
    examples: ["7 + 4", "9 − 3", "6 × 8"],
  },
  hard: {
    tags: ["Сложение", "Вычитание"],
    ranges: ["10–99"],
    numberType: "Двузначные",
    examples: ["27 + 14", "86 − 32", "45 + 38"],
  },
  medium: {
    tags: ["Умножение"],
    ranges: ["10–50"],
    numberType: "Двузначные до 50",
    examples: ["12 × 24", "37 × 16", "48 × 29"],
  },
  expert: {
    tags: ["Умножение"],
    ranges: ["50–99"],
    numberType: "Двузначные от 50",
    examples: ["54 × 72", "86 × 59", "93 × 67"],
  },
};

function updateMathDifficultyPreview() {
  const preview = mathDifficultyPreviews[mathDifficultyEl.value] || mathDifficultyPreviews.easy;
  const createPill = (text) => {
    const element = document.createElement("span");
    element.textContent = text;
    return element;
  };
  mathPreviewTagsEl.replaceChildren(...preview.tags.map(createPill));
  mathPreviewNumberTypeEl.replaceChildren(createPill(preview.numberType));
  mathPreviewRoundsEl.replaceChildren(createPill("5"));
  mathPreviewExamplesEl.replaceChildren(...preview.examples.map((example) => {
    const element = document.createElement("span");
    element.textContent = example;
    return element;
  }));
}

function buildMathTask(config = getMathTaskConfig()) {
  let a = randomInt(config.bounds.min, config.bounds.max);
  let b = randomInt(config.bounds.min, config.bounds.max);
  const op = config.operation === "sub" ? "-" : config.operation === "mul" ? "*" : "+";
  if (op === "-" && b > a) [a, b] = [b, a];

  const expression = `${a} ${op} ${b}`;
  let answer = 0;
  if (op === "+") answer = a + b;
  if (op === "-") answer = a - b;
  if (op === "*") answer = a * b;

  return { kind: "math", expression, answer };
}

function generateMathTask() {
  stopMathTimer();
  state.math.seriesActive = true;
  state.math.seriesIndex = 0;
  state.math.totalRounds = 5;
  state.math.correctInSeries = 0;
  state.math.reviewRows = [];
  state.math.taskConfig = getMathTaskConfig();
  mathReviewEl.hidden = true;
  mathReviewEl.innerHTML = "";
  mathFeedback.textContent = "";
  clearMathInputError();
  mathSeriesProgressEl.hidden = false;
  startMathTimer();
  setMathStage("task");
  showNextMathTask();
}

function showNextMathTask() {
  const task = buildMathTask(state.math.taskConfig);
  state.math.seriesIndex += 1;
  state.math.answer = task.answer;
  mathSeriesProgressEl.textContent = `Пример: ${state.math.seriesIndex}/${state.math.totalRounds}`;
  mathSubmitBtn.textContent = state.math.seriesIndex === state.math.totalRounds
    ? "Проверить"
    : "Дальше";
  mathTaskEl.hidden = false;
  mathTaskEl.textContent = task.expression.replace("*", "×");
  mathTaskEl.classList.remove("challenge-hint");
  clearMathInputError();
  mathAnswer.focus();
  syncMathControls();
}

function finishMathSeries(endedEarly = false) {
  const tookSec = stopMathTimer();
  const success = state.math.correctInSeries === state.math.totalRounds;
  const difficulty = getExerciseDifficulty("math");
  applyModeResult("math", success, { timeSec: tookSec, difficulty });
  const bestTimeSec = getModeBestTime("math", difficulty);
  mathFeedback.innerHTML = `
    <span class="math-result-title">${endedEarly ? "Упражнение завершено" : success ? "Верно!" : "Неверно"}</span>
    <span class="math-result-answer">Правильных ответов: ${state.math.correctInSeries}/${state.math.totalRounds}</span>
    ${success ? `<span class="math-result-details">
      <span class="math-result-stat math-result-time"><span>Время</span><strong>${formatSeconds(tookSec)}</strong></span>
      <span class="math-result-stat math-result-record"><span>Рекорд</span><strong>${formatSeconds(bestTimeSec)}</strong></span>
    </span>` : ""}`;
  mathFeedback.className = `feedback ${success ? "ok" : "bad"}`;
  renderMathReview();
  state.math.seriesActive = false;
  state.math.answer = null;
  mathSeriesProgressEl.hidden = true;
  setMathStage("result");
  syncMathControls();
  updateTrainingPlanResultAction("math", mathAgainBtn);
}

let mathReviewResizeObserver = null;

function updateMathReviewLayout() {
  const rows = [...mathReviewEl.querySelectorAll(".math-review-row")];
  rows.forEach((row) => row.classList.remove("word-review-long"));

  const measureNaturalWidth = (element, display) => {
    const probe = element.cloneNode(true);
    Object.assign(probe.style, {
      position: "fixed",
      left: "-10000px",
      top: "0",
      visibility: "hidden",
      display,
      width: "max-content",
      maxWidth: "none",
      minWidth: "0",
      overflow: "visible",
      textOverflow: "clip",
      whiteSpace: "nowrap",
      overflowWrap: "normal",
      wordBreak: "normal",
    });
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  };

  rows.forEach((row) => {
    const columns = row.querySelector(".word-review-columns");
    const expected = row.querySelector(".word-chip.expected");
    const actual = row.querySelector(".word-chip.actual");
    const labels = [...row.querySelectorAll(".word-review-label")];
    if (!columns || !expected || !actual || labels.length !== 2) return;

    const gap = Number.parseFloat(getComputedStyle(columns).columnGap) || 0;
    const columnWidth = Math.max(0, (columns.getBoundingClientRect().width - gap) / 2);
    const contentWidth = Math.max(
      measureNaturalWidth(expected, "inline-flex"),
      measureNaturalWidth(actual, "inline-flex"),
      ...labels.map((label) => measureNaturalWidth(label, "inline-block")),
    );
    row.classList.toggle("word-review-long", contentWidth > columnWidth + 1);
  });
}

function renderMathReview() {
  mathReviewEl.innerHTML = `
    <div class="word-review-head"><strong>Разбор упражнения</strong></div>
    <div class="word-review-grid">${state.math.reviewRows.map((row) => {
      const expectedAnswer = `${row.expression} = ${row.expected}`;
      return `
      <div class="word-review-row math-review-row ${row.correct ? "is-ok" : "is-bad"}">
        <div class="word-review-index">${row.index}</div>
        <div class="word-review-columns">
          <div class="word-review-col">
            <span class="word-review-label">Правильный ответ</span>
            <span class="word-chip expected">${escapeHtml(expectedAnswer)}</span>
          </div>
          <div class="word-review-col">
            <span class="word-review-label">Твой ответ</span>
            <span class="word-chip actual ${row.correct ? "ok" : "bad"}">${row.actual}</span>
          </div>
        </div>
      </div>`;
    }).join("")}</div>`;
  mathReviewEl.hidden = false;
  if (!mathReviewResizeObserver && "ResizeObserver" in window) {
    mathReviewResizeObserver = new ResizeObserver(updateMathReviewLayout);
    mathReviewResizeObserver.observe(mathReviewEl);
  }
  requestAnimationFrame(updateMathReviewLayout);
  document.fonts?.ready.then(updateMathReviewLayout);
}

function startMathTimer() {
  state.math.startedAt = Date.now();
  mathTimerEl.textContent = "Таймер: 0.0с";
  if (state.math.timerId) clearInterval(state.math.timerId);
  state.math.timerId = setInterval(() => {
    if (!state.math.startedAt) return;
    const elapsedSec = (Date.now() - state.math.startedAt) / 1000;
    mathTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  }, 100);
}

function stopMathTimer() {
  if (state.math.timerId) {
    clearInterval(state.math.timerId);
    state.math.timerId = null;
  }
  if (!state.math.startedAt) return 0;
  const elapsedSec = (Date.now() - state.math.startedAt) / 1000;
  state.math.startedAt = null;
  mathTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  return elapsedSec;
}

function stopMathExercise() {
  const hadActive = state.math.seriesActive || state.math.answer !== null || Boolean(state.math.startedAt);
  stopMathTimer();
  state.math.answer = null;
  state.math.seriesActive = false;
  state.math.seriesIndex = 0;
  state.math.correctInSeries = 0;
  state.math.reviewRows = [];
  mathSeriesProgressEl.hidden = true;
  mathReviewEl.hidden = true;
  mathReviewEl.innerHTML = "";
  mathFeedback.textContent = "";
  mathFeedback.className = "feedback";
  setMathTaskPlaceholder("Нажми «Решать»");
  setMathStage("prep");
  mathForm.reset();
  clearMathInputError();
  if (hadActive) {
    recordStoppedExercise("math");
  }
  syncMathControls();
}

function resetMathExercise() {
  stopMathTimer();
  state.math.answer = null;
  state.math.seriesActive = false;
  state.math.seriesIndex = 0;
  state.math.reviewRows = [];
  mathSeriesProgressEl.hidden = true;
  mathReviewEl.hidden = true;
  mathReviewEl.innerHTML = "";
  mathForm.reset();
  clearMathInputError();
  mathFeedback.textContent = "";
  mathFeedback.className = "feedback";
  setMathTaskPlaceholder("Нажми «Решать»");
  setMathStage("prep");
  syncMathControls();
  mathNewBtn.focus();
}

function setMathStage(stage) {
  mathPanelEl.classList.remove("math-stage-prep", "math-stage-task", "math-stage-result");
  mathPanelEl.classList.add(`math-stage-${stage}`);
  state.math.stage = stage;
  mathHelpEl.hidden = stage !== "prep";
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

function syncMathControls() {
  const hasActiveTask = state.math.seriesActive;
  mathNewBtn.disabled = hasActiveTask;
  mathDifficultyEl.disabled = hasActiveTask;
  mathSubmitBtn.disabled = state.math.answer === null || !mathAnswer.value.trim();
  mathSkipBtn.disabled = state.math.answer === null;
  mathStopBtn.disabled = state.math.answer === null && !state.math.startedAt;
  mathAnswer.disabled = state.math.answer === null;
}

function setMathTaskPlaceholder(text) {
  mathTaskEl.textContent = text;
  mathTaskEl.classList.add("challenge-hint");
  mathTaskEl.hidden = true;
}

const numTaskEl = document.getElementById("num-task");
const numForm = document.getElementById("num-form");
const numFeedback = document.getElementById("num-feedback");
const numAnswer = document.getElementById("num-answer");
const numAnswerValidationEl = document.getElementById("num-answer-validation");
const numSubmitBtn = numForm.querySelector('button[type="submit"]');
const numSkipBtn = document.getElementById("num-skip");
const numSeriesProgressEl = document.getElementById("num-series-progress");
const numTimerEl = document.getElementById("num-timer");
const numBestTimeEl = document.getElementById("num-best-time");
const numReviewEl = document.getElementById("num-review");
const numResultEl = document.getElementById("num-result");
const numDifficultyEl = document.getElementById("num-difficulty");
const numPreviewDigitsEl = document.getElementById("num-preview-digits");
const numPreviewDurationEl = document.getElementById("num-preview-duration");
const numPreviewExamplesEl = document.getElementById("num-preview-examples");
const numStartBtn = document.getElementById("num-start");
const numAgainBtn = document.getElementById("num-again");
const numNextBtn = document.getElementById("num-next");
const numStopBtn = document.getElementById("num-stop");
numStartBtn.addEventListener("click", startNumberSeries);
numAgainBtn.addEventListener("click", () => {
  if (!returnFromTrainingPlanExercise("numbers")) resetNumberExercise();
});
numNextBtn.addEventListener("click", runNextNumberRound);
numStopBtn.addEventListener("click", stopNumberExercise);
numSkipBtn.addEventListener("click", () => {
  if (!state.numbers.seriesActive || !state.numbers.awaitingAnswer || !state.numbers.value) return;
  advanceNumberSeries("пропуск");
});
numAnswer.addEventListener("input", () => {
  limitNumberSeriesInput(numAnswer);
  clearNumberAnswerValidation();
  syncNumberControls();
});
numDifficultyEl.addEventListener("change", () => {
  updateNumberDifficultyPreview();
  updateNumberBestTime();
});
numForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.numbers.seriesActive || !state.numbers.awaitingAnswer || !state.numbers.value) return;
  const validation = validateNumberAnswer();
  if (!validation.valid) {
    showNumberAnswerValidation(validation.message);
    numAnswer.focus();
    return;
  }
  const cleanInput = numAnswer.value.trim();
  advanceNumberSeries(cleanInput);
});

function advanceNumberSeries(actual) {
  const expectedValue = state.numbers.value;
  const correct = actual === expectedValue;
  if (correct) state.numbers.correctInSeries += 1;
  state.numbers.reviewRows.push({
    index: state.numbers.seriesIndex,
    expected: expectedValue,
    actual,
    correct,
  });

  numFeedback.textContent = "";
  numFeedback.className = "feedback";
  numReviewEl.hidden = true;
  numReviewEl.innerHTML = "";

  state.numbers.awaitingAnswer = false;
  state.numbers.value = "";
  numForm.reset();
  clearNumberAnswerValidation();
  syncNumberControls();
  if (state.numbers.seriesIndex >= state.numbers.totalRounds) {
    finishNumberSeries();
    return;
  }
  runNextNumberRound();
}

function startNumberSeries() {
  stopNumberTimer();
  numTimerEl.textContent = "Таймер: 0.0с";
  const config = getNumberSeriesConfig();
  state.numbers.totalRounds = config.totalRounds;
  state.numbers.digitsPerRound = config.digitsPerRound;
  state.numbers.showSeconds = config.showSeconds;
  state.numbers.allowedDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  state.numbers.seriesActive = true;
  state.numbers.seriesIndex = 0;
  state.numbers.correctInSeries = 0;
  state.numbers.awaitingAnswer = false;
  state.numbers.value = "";
  state.numbers.reviewRows = [];
  numSeriesProgressEl.textContent = `Ряд: 0/${state.numbers.totalRounds}`;
  numStartBtn.disabled = true;
  numNextBtn.disabled = true;
  numNextBtn.hidden = true;
  numReviewEl.hidden = true;
  numReviewEl.innerHTML = "";
  numResultEl.hidden = true;
  numFeedback.textContent = "";
  numSeriesProgressEl.hidden = false;
  numTimerEl.hidden = false;
  numBestTimeEl.hidden = false;
  numTaskEl.hidden = false;
  numTaskEl.textContent = "Подготовься, начнется первый ряд";
  numTaskEl.classList.add("challenge-hint");
  startNumberTimer();
  setNumberStage("task");
  runNextNumberRound();
  syncNumberControls();
}

function validateNumberAnswer() {
  const value = numAnswer.value.trim();
  if (!value) return { valid: false, message: "Введи числовой ряд в поле ввода" };
  if (/\D/.test(value)) {
    return { valid: false, message: "Используй только цифры от 0 до 9" };
  }
  if (value.length > 6) {
    return { valid: false, message: "Можно ввести максимум 6 цифр" };
  }
  return { valid: true, message: "" };
}

function limitNumberSeriesInput(input) {
  const digits = input.value.replace(/\D/g, "").slice(0, 6);
  if (input.value !== digits) input.value = digits;
}

function showNumberAnswerValidation(message) {
  numAnswerValidationEl.textContent = message;
  numAnswer.setAttribute("aria-invalid", "true");
}

function clearNumberAnswerValidation() {
  numAnswerValidationEl.textContent = "";
  numAnswer.removeAttribute("aria-invalid");
}

function getNumberSeriesConfig() {
  const presets = {
    easy: { totalRounds: 3, digitsPerRound: 3, showSeconds: 2 },
    medium: { totalRounds: 4, digitsPerRound: 4, showSeconds: 1.5 },
    hard: { totalRounds: 5, digitsPerRound: 5, showSeconds: 1 },
    expert: { totalRounds: 6, digitsPerRound: 6, showSeconds: 0.5 },
  };
  return presets[numDifficultyEl.value] || presets.easy;
}

function getNumberRecordDifficulty() {
  return numDifficultyEl.value;
}

const numberDifficultyPreviews = {
  easy: {
    digits: "3",
    duration: "2 сек.",
    examples: ["4 8 2", "7 1 9", "3 6 5"],
  },
  medium: {
    digits: "4",
    duration: "1,5 сек.",
    examples: ["5 2 8 1", "9 4 6 3", "7 0 2 5"],
  },
  hard: {
    digits: "5",
    duration: "1 сек.",
    examples: ["8 3 7 1 6", "4 9 2 5 0", "6 1 8 4 7"],
  },
  expert: {
    digits: "6",
    duration: "0,5 сек.",
    examples: ["9 2 6 4 1 8", "3 7 0 5 9 2", "6 1 8 3 7 4"],
  },
};

function updateNumberDifficultyPreview() {
  const config = getNumberSeriesConfig();
  state.numbers.totalRounds = config.totalRounds;
  if (!state.numbers.seriesActive) {
    numSeriesProgressEl.textContent = `Ряд: 0/${config.totalRounds}`;
  }
  const preview = numberDifficultyPreviews[numDifficultyEl.value] || numberDifficultyPreviews.easy;
  const createPill = (text) => {
    const element = document.createElement("span");
    element.textContent = text;
    return element;
  };
  numPreviewDigitsEl.replaceChildren(createPill(preview.digits));
  numPreviewDurationEl.replaceChildren(createPill(preview.duration));
  numPreviewExamplesEl.replaceChildren(...preview.examples.map((example) => {
    const element = document.createElement("span");
    element.textContent = example;
    return element;
  }));
}

async function runNextNumberRound() {
  if (!state.numbers.seriesActive || state.numbers.awaitingAnswer) return;
  if (state.numbers.seriesIndex >= state.numbers.totalRounds) {
    finishNumberSeries();
    return;
  }

  state.numbers.seriesIndex += 1;
  const value = generateDigits(state.numbers.digitsPerRound, state.numbers.allowedDigits);
  state.numbers.value = value;
  numSeriesProgressEl.textContent = `Ряд: ${state.numbers.seriesIndex}/${state.numbers.totalRounds}`;
  numNextBtn.disabled = true;
  numAnswer.value = "";
  clearNumberAnswerValidation();

  if (!state.numbers.seriesActive) return;
  numTaskEl.textContent = value;
  numTaskEl.classList.remove("challenge-hint");
  numTaskEl.classList.add("mono");
  await sleep(state.numbers.showSeconds * 1000);
  if (!state.numbers.seriesActive) return;
  numTaskEl.textContent = `Введи ${formatOrdinalRow(state.numbers.seriesIndex)} ряд`;
  numTaskEl.classList.add("challenge-hint");
  numTaskEl.classList.remove("mono");
  state.numbers.awaitingAnswer = true;
  numAnswer.focus();
  syncNumberControls();
}

function startNumberTimer() {
  state.numbers.startedAt = Date.now();
  numTimerEl.textContent = "Таймер: 0.0с";
  if (state.numbers.timerId) clearInterval(state.numbers.timerId);
  state.numbers.timerId = setInterval(() => {
    if (!state.numbers.startedAt) return;
    const elapsedSec = (Date.now() - state.numbers.startedAt) / 1000;
    numTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  }, 100);
}

function stopNumberTimer() {
  if (state.numbers.timerId) {
    clearInterval(state.numbers.timerId);
    state.numbers.timerId = null;
  }
  if (!state.numbers.startedAt) return 0;
  const elapsedSec = (Date.now() - state.numbers.startedAt) / 1000;
  state.numbers.startedAt = null;
  numTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  return elapsedSec;
}

function finishNumberSeries(endedEarly = false) {
  const tookSec = stopNumberTimer();
  const success = !endedEarly && state.numbers.correctInSeries === state.numbers.totalRounds;
  const difficulty = getNumberRecordDifficulty();
  applyModeResult("numbers", success, {
    span: state.numbers.correctInSeries,
    timeSec: tookSec,
    difficulty,
  });

  const bestTimeSec = getModeBestTime("numbers", difficulty);
  numFeedback.innerHTML = `
    <span class="math-result-title">${endedEarly ? "Упражнение завершено" : success ? "Верно!" : "Неверно"}</span>
    <span class="math-result-answer">Правильных рядов: ${state.numbers.correctInSeries}/${state.numbers.totalRounds}</span>
    ${success ? `<span class="math-result-details">
      <span class="math-result-stat math-result-time"><span>Время</span><strong>${formatSeconds(tookSec)}</strong></span>
      <span class="math-result-stat math-result-record"><span>Рекорд</span><strong>${formatSeconds(bestTimeSec)}</strong></span>
    </span>` : ""}
  `;
  numFeedback.className = `feedback ${success ? "ok" : "bad"}`;
  renderNumberReview(state.numbers.reviewRows);
  numResultEl.hidden = false;
  state.numbers.seriesActive = false;
  state.numbers.awaitingAnswer = false;
  state.numbers.value = "";
  setNumberTaskPlaceholder("Нажми «Новый пример»");
  numStartBtn.disabled = false;
  numNextBtn.disabled = true;
  numNextBtn.hidden = true;
  setNumberStage("result");
  syncNumberControls();
  updateTrainingPlanResultAction("numbers", numAgainBtn);
}

function stopNumberExercise() {
  const hadActive = state.numbers.seriesActive || Boolean(state.numbers.startedAt);
  stopNumberTimer();
  numTimerEl.textContent = "Таймер: 0.0с";
  state.numbers.seriesActive = false;
  state.numbers.awaitingAnswer = false;
  state.numbers.value = "";
  state.numbers.seriesIndex = 0;
  state.numbers.correctInSeries = 0;
  state.numbers.reviewRows = [];
  state.numbers.totalRounds = getNumberSeriesConfig().totalRounds;
  numSeriesProgressEl.textContent = `Ряд: 0/${state.numbers.totalRounds}`;
  setNumberTaskPlaceholder("Нажми «Новый пример»");
  numStartBtn.disabled = false;
  numNextBtn.disabled = true;
  numNextBtn.hidden = true;
  numForm.reset();
  clearNumberAnswerValidation();
  numReviewEl.hidden = true;
  numReviewEl.innerHTML = "";
  numResultEl.hidden = true;
  numFeedback.textContent = "";
  numFeedback.className = "feedback";
  if (hadActive) {
    recordStoppedExercise("numbers");
  }
  setNumberStage("prep");
  syncNumberControls();
}

function resetNumberExercise() {
  stopNumberExercise();
  numFeedback.textContent = "";
  numFeedback.className = "feedback";
  numStartBtn.focus();
}

function setNumberStage(stage) {
  const numPanelEl = document.getElementById("number-series-panel");
  numPanelEl.classList.remove("num-stage-prep", "num-stage-task", "num-stage-result");
  numPanelEl.classList.add(`num-stage-${stage}`);
  state.numbers.phase = stage;
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

function renderNumberReview(reviewRows) {
  const rows = [];
  for (const row of reviewRows) {
    const actual = row.actual || "пропуск";
    rows.push(`
      <div class="num-review-row ${row.correct ? "is-ok" : "is-bad"}">
        <div class="num-review-index">${row.index}</div>
        <div class="num-review-columns">
          <div class="num-review-col">
            <span class="num-review-label">Правильный ответ</span>
            <span class="num-chip expected">${row.expected}</span>
          </div>
          <div class="num-review-col">
            <span class="num-review-label">Твой ответ</span>
            <span class="num-chip actual ${row.correct ? "ok" : "bad"}">${actual}</span>
          </div>
        </div>
      </div>
    `);
  }

  numReviewEl.innerHTML = `
    <div class="num-review-head">
      <strong>Разбор упражнения</strong>
    </div>
    <div class="num-review-grid">${rows.join("")}</div>
  `;
  numReviewEl.hidden = false;
}

function syncNumberControls() {
  const isFinalRound = state.numbers.seriesIndex >= state.numbers.totalRounds;
  numSubmitBtn.textContent = isFinalRound ? "Проверить" : "Дальше";
  numStartBtn.disabled = state.numbers.seriesActive;
  numDifficultyEl.disabled = state.numbers.seriesActive;
  numSubmitBtn.disabled =
    !state.numbers.seriesActive
    || !state.numbers.awaitingAnswer
    || !state.numbers.value
    || !numAnswer.value.trim();
  numSkipBtn.disabled = !state.numbers.seriesActive || !state.numbers.awaitingAnswer || !state.numbers.value;
  numStopBtn.disabled = !state.numbers.seriesActive && !state.numbers.startedAt;
  numAnswer.disabled = !state.numbers.seriesActive || !state.numbers.awaitingAnswer || !state.numbers.value;
}

function setNumberTaskPlaceholder(text) {
  numTaskEl.textContent = text;
  numTaskEl.classList.add("challenge-hint");
  numTaskEl.classList.remove("mono");
  numTaskEl.hidden = true;
}

function formatOrdinalRow(index) {
  const mod10 = index % 10;
  const mod100 = index % 100;
  if (mod100 >= 11 && mod100 <= 14) return `${index}-й`;
  if (mod10 === 1) return `${index}-й`;
  if (mod10 >= 2 && mod10 <= 4) return `${index}-й`;
  return `${index}-й`;
}

function getNumberSeriesTaskConfig() {
  const config = getNumberSeriesConfig();
  return {
    digitsPerRound: config.digitsPerRound,
    showSeconds: config.showSeconds,
    allowedDigits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  };
}

function buildNumberSeriesTask(config = getNumberSeriesTaskConfig()) {
  return {
    kind: "numbers",
    value: generateDigits(config.digitsPerRound, config.allowedDigits),
    showSeconds: config.showSeconds,
  };
}

const assessmentPanelEl = document.getElementById("assessment-panel");
const assessmentTaskEl = document.getElementById("assessment-task");
const assessmentForm = document.getElementById("assessment-form");
const assessmentAnswer = document.getElementById("assessment-answer");
const assessmentWordsAnswer = document.getElementById("assessment-words-answer");
const assessmentFeedback = document.getElementById("assessment-feedback");
const assessmentSummaryEl = document.getElementById("assessment-summary");
const assessmentSubmitBtn = document.getElementById("assessment-submit");
const assessmentSkipRoundBtn = document.getElementById("assessment-skip-round");
const assessmentStopBtn = document.getElementById("assessment-stop");
const assessmentProgressEl = document.getElementById("assessment-progress");
const assessmentCurrentExerciseEl = document.getElementById("assessment-current-exercise");
const assessmentTutorialEl = document.getElementById("assessment-tutorial");
const assessmentTutorialStepsEl = document.getElementById("assessment-tutorial-steps");
const assessmentTutorialStartBtn = document.getElementById("assessment-tutorial-start");



function launchAssessmentFromHome() {
  const completedAt = getAssessmentCompletionTime(window.mnemonicAuth?.getUser());
  if (completedAt && !isTrainingProgramCompleteForAssessment()) {
    syncAssessmentAccess();
    return;
  }
  updateAssessmentModeCopy();
  if (window.location.hash === "#assessment") {
    openTrainerPage("assessment");
    startAssessment();
    return;
  }
  window.location.hash = "assessment";
  requestAnimationFrame(() => startAssessment());
}

assessmentStartButton.addEventListener("click", launchAssessmentFromHome);
assessmentRepeatButton.addEventListener("click", launchAssessmentFromHome);
assessmentSkipRoundBtn.addEventListener("click", skipAssessmentRound);
assessmentStopBtn.addEventListener("click", stopAssessmentExercise);
assessmentTutorialStartBtn.addEventListener("click", beginAssessmentTask);
function getAssessmentAnswerField() {
  if (state.assessment.currentTask?.kind === "words") return assessmentWordsAnswer;
  if (state.assessment.currentTask?.kind === "balda") {
    return assessmentTaskEl.querySelector(`[data-assessment-balda-step="${state.assessment.currentTask.stepIndex + 1}"]`) || assessmentAnswer;
  }
  return assessmentAnswer;
}

function handleAssessmentAnswerInput() {
  if (state.assessment.currentTask?.kind === "numbers") limitNumberSeriesInput(assessmentAnswer);
  clearAssessmentInputError();
  syncAssessmentControls();
}

assessmentAnswer.addEventListener("input", handleAssessmentAnswerInput);
assessmentWordsAnswer.addEventListener("input", handleAssessmentAnswerInput);
assessmentTaskEl.addEventListener("input", (event) => {
  if (!event.target.matches("[data-assessment-balda-step]")) return;
  clearAssessmentInputError();
  syncAssessmentControls();
});
assessmentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.assessment.active || state.assessment.phase !== "answering" || !state.assessment.currentTask) return;

  const task = state.assessment.currentTask;
  const rawValue = (getAssessmentAnswerField().value || "").trim();
  let correct = false;
  let expected = "";
  let actual = rawValue;
  let reviewRows = [];

  const validation = validateAssessmentTextInput(task.kind, rawValue);
  if (!validation.valid) return showAssessmentInputError(validation.message);

  if (task.kind === "math") {
    const round = task.rounds[task.roundIndex];
    const roundCorrect = Number(rawValue) === round.answer;
    task.answers.push({
      expression: round.expression.replace("*", "×"),
      expected: String(round.answer),
      actual: rawValue,
      correct: roundCorrect,
    });

    if (task.roundIndex < task.rounds.length - 1) {
      task.roundIndex += 1;
      assessmentFeedback.textContent = "";
      assessmentFeedback.className = "feedback";
      assessmentForm.reset();
      presentAssessmentMathTask(task);
      updateAssessmentStats();
      syncAssessmentControls();
      return;
    }

    return finishAssessmentRoundTask(task);
  } else if (task.kind === "numbers") {
    const expectedRow = task.values[task.roundIndex];
    const actualRow = (rawValue.match(/\d+/) || [""])[0];
    const rowCorrect = actualRow === expectedRow;
    task.answers.push({ expected: expectedRow, actual: actualRow, correct: rowCorrect });

    if (task.roundIndex < task.values.length - 1) {
      task.roundIndex += 1;
      state.assessment.phase = "showing";
      assessmentFeedback.textContent = "";
      assessmentFeedback.className = "feedback";
      assessmentForm.reset();
      presentAssessmentNumberTask(task);
      updateAssessmentStats();
      syncAssessmentControls();
      return;
    }

    return finishAssessmentRoundTask(task);
  } else if (task.kind === "guess-word") {
    const expectedWord = task.words[task.roundIndex] || "";
    const actualWord = normalizeWordToken(rawValue);
    const roundCorrect = actualWord === normalizeWordToken(expectedWord);
    task.answers.push({ expected: expectedWord, actual: actualWord || "пропуск", correct: roundCorrect });

    if (task.roundIndex < task.words.length - 1) {
      task.roundIndex += 1;
      assessmentFeedback.textContent = "";
      assessmentFeedback.className = "feedback";
      assessmentForm.reset();
      presentAssessmentGuessWordTask(task);
      updateAssessmentStats();
      syncAssessmentControls();
      return;
    }
    return finishAssessmentRoundTask(task);
  } else if (task.kind === "words") {
    const recalledWords = normalizeWords(rawValue);
    const recalledCounts = recalledWords.reduce((counts, word) => {
      counts[word] = (counts[word] || 0) + 1;
      return counts;
    }, {});
    const reviewRows = task.words.map((word, index) => {
      const normalized = normalizeWordToken(word);
      const wordCorrect = (recalledCounts[normalized] || 0) > 0;
      if (wordCorrect) recalledCounts[normalized] -= 1;
      return { expected: word, actual: wordCorrect ? word : "—", correct: wordCorrect, index: index + 1 };
    });
    task.answers = reviewRows;
    task.passThreshold = Math.ceil(task.words.length * 0.7);
    return finishAssessmentRoundTask(task);
  } else if (task.kind === "balda") {
    const nextIndex = task.stepIndex + 1;
    const previousWord = normalizeWordToken(task.chain[nextIndex - 1]);
    const expectedWord = normalizeWordToken(task.chain[nextIndex]);
    const actualWord = normalizeWordToken(rawValue);
    if (!/^[а-я]+$/i.test(actualWord)) return showAssessmentInputError("Используй только русские буквы");
    if (actualWord.length !== previousWord.length) return showAssessmentInputError(`В слове должно быть ${previousWord.length} букв`);
    const changedLetters = [...actualWord].filter((letter, index) => letter !== previousWord[index]).length;
    if (changedLetters === 0) return showAssessmentInputError("Нужно изменить одну букву");
    if (changedLetters !== 1) return showAssessmentInputError("Можно изменить только одну букву");
    if (actualWord !== expectedWord) return showAssessmentInputError("Не подходит. Попробуй другое слово");
    task.answers.push({ expected: task.chain[nextIndex], actual: rawValue, correct: true });
    if (task.stepIndex < task.chain.length - 2) {
      task.stepIndex += 1;
      assessmentFeedback.textContent = "";
      assessmentFeedback.className = "feedback";
      assessmentForm.reset();
      presentAssessmentBaldaTask(task);
      updateAssessmentStats();
      syncAssessmentControls();
      return;
    }
    return finishAssessmentRoundTask(task);
  } else if (task.kind === "schulte") {
    return;
  }

  state.assessment.results.push({
    index: state.assessment.results.length + 1,
    kind: task.kind,
    prompt: getAssessmentTaskPrompt(task),
    expected,
    actual,
    correct,
    reviewRows,
  });
  if (correct) state.assessment.correctCount += 1;

  assessmentFeedback.textContent = "";
  assessmentFeedback.className = "feedback";
  assessmentForm.reset();
  state.assessment.phase = "transition";
  updateAssessmentStats();
  runNextAssessmentTask();
});

function finishAssessmentRoundTask(task) {
  const skipped = task.answers.length > 0 && task.answers.every((answer) => answer.actual === "пропуск");
  const correctAnswers = task.answers.filter((answer) => answer.correct).length;
  const correct = !skipped && correctAnswers >= (task.passThreshold ?? task.answers.length);
  const isMath = task.kind === "math";
  const expected = task.answers
    .map((answer) => isMath ? `${answer.expression} = ${answer.expected}` : answer.expected)
    .join(" / ");
  const actual = task.answers
    .map((answer) => isMath ? `${answer.expression} = ${answer.actual}` : answer.actual)
    .join(" / ");
  const reviewRows = task.answers.map((answer, index) => ({
    ...answer,
    index: index + 1,
    expected: answer.expected,
  }));
  const progressModeByKind = { numbers: "numbers", "guess-word": "guess-word", math: "math", words: "words", balda: "balda" };
  const elapsedSec = task.startedAt ? (Date.now() - task.startedAt) / 1000 : 0;

  state.assessment.results.push({
    index: state.assessment.results.length + 1,
    kind: task.kind,
    prompt: getAssessmentTaskPrompt(task),
    expected,
    actual,
    correct,
    skipped,
    reviewRows,
  });
  const progressExtra = {
    difficulty: task.difficulty || "medium",
    timeSec: elapsedSec,
    source: "assessment",
    ...(task.kind === "numbers" ? { span: correctAnswers } : { count: correctAnswers }),
  };
  recordAssessmentAttempt(progressModeByKind[task.kind], correct, progressExtra);
  if (correct) state.assessment.correctCount += 1;

  assessmentFeedback.textContent = "";
  assessmentFeedback.className = "feedback";
  assessmentForm.reset();
  state.assessment.phase = "transition";
  updateAssessmentStats();
  runNextAssessmentTask();
}

function isRepeatAssessment() {
  const user = window.mnemonicAuth?.getUser();
  if (!user) return false;
  return Boolean(
    dailyTrainingPlan?.assessmentCompleted
    || hasPreviousAssessment
    || getAssessmentCompletionTime(user),
  );
}

function getAssessmentDifficulty(kind, repeatAssessment = isRepeatAssessment()) {
  if (!repeatAssessment) return "medium";
  const template = trainingPlanTemplateSets.flat().find((task) => task.assessmentKind === kind);
  const planTask = dailyTrainingPlan?.tasks?.find((task) => task.assessmentKind === kind);
  return planTask?.planDifficulty || loadTrainingPlanDifficulties()[template?.exercise] || "medium";
}

function buildAssessmentQueue() {
  const repeatAssessment = isRepeatAssessment();
  const planDifficultyFor = (kind) => getAssessmentDifficulty(kind, repeatAssessment);
  const numberDifficulty = planDifficultyFor("numbers");
  const guessDifficulty = planDifficultyFor("guess-word");
  const mathDifficulty = planDifficultyFor("math");
  const numberPresets = {
    easy: { totalRounds: 3, digitsPerRound: 3, showSeconds: 2 },
    medium: { totalRounds: 4, digitsPerRound: 4, showSeconds: 1.5 },
    hard: { totalRounds: 5, digitsPerRound: 5, showSeconds: 1 },
    expert: { totalRounds: 6, digitsPerRound: 6, showSeconds: 0.5 },
  };
  const numberConfig = numberPresets[numberDifficulty] || numberPresets.medium;
  const mathSettings = {
    easy: { operation: "add", bounds: { min: 1, max: 9 } },
    medium: { operation: "add-or-sub", bounds: { min: 10, max: 99 } },
    hard: { operation: "mul", bounds: { min: 10, max: 50 } },
    expert: { operation: "mul", bounds: { min: 50, max: 99 } },
  };
  const guessWordHiddenPercent = { easy: 60, medium: 65, hard: 70 }[guessDifficulty] || 65;
  const firstRound = [
    {
      kind: "numbers",
      values: Array.from({ length: numberConfig.totalRounds }, () => generateDigits(numberConfig.digitsPerRound, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])),
      showSeconds: numberConfig.showSeconds,
      roundIndex: 0,
      answers: [],
      difficulty: numberDifficulty,
      startedAt: null,
    },
    {
      kind: "guess-word",
      words: shuffle(guessWordPool.length ? guessWordPool : wordPoolRuSimple).slice(0, guessDifficulty === "easy" ? 3 : guessDifficulty === "hard" ? 5 : 4),
      hiddenPercent: guessWordHiddenPercent,
      roundIndex: 0,
      answers: [],
      difficulty: guessDifficulty,
      startedAt: null,
    },
    {
      kind: "math",
      rounds: Array.from({ length: 5 }, () => {
        const config = { ...(mathSettings[mathDifficulty] || mathSettings.medium) };
        if (config.operation === "add-or-sub") config.operation = Math.random() < 0.5 ? "add" : "sub";
        return buildMathTask(config);
      }),
      roundIndex: 0,
      answers: [],
      difficulty: mathDifficulty,
      startedAt: null,
    },
  ];
  if (!repeatAssessment) return firstRound;

  const wordsDifficulty = planDifficultyFor("words");
  const schulteDifficulty = planDifficultyFor("schulte");
  const baldaDifficulty = planDifficultyFor("balda");
  const wordSettings = {
    easy: { count: 10, showSeconds: 5, complex: false },
    medium: { count: 20, showSeconds: 4, complex: false },
    hard: { count: 10, showSeconds: 3, complex: true },
    expert: { count: 20, showSeconds: 2, complex: true },
  }[wordsDifficulty] || { count: 20, showSeconds: 4, complex: false };
  const wordPool = wordSettings.complex ? wordPoolRuComplex : wordPoolRuSimple;
  const schulteSize = ({ easy: 4, medium: 5, hard: 6 })[schulteDifficulty] || 5;
  const baldaLength = ({ easy: 5, medium: 4, hard: 3 })[baldaDifficulty] || 4;
  const baldaChains = getPlayableBaldaChains(baldaLength);
  return [...firstRound,
    {
      kind: "words",
      words: shuffle(wordPool).slice(0, wordSettings.count),
      revealedCount: 0,
      showSeconds: wordSettings.showSeconds,
      answers: [],
      difficulty: wordsDifficulty,
      passThreshold: Math.ceil(wordSettings.count * 0.7),
      startedAt: null,
    },
    {
      kind: "schulte",
      size: schulteSize,
      useLetters: true,
      symbolMode: "mixed",
      values: shuffle(Array.from({ length: schulteSize * schulteSize }, (_, index) => index + 1)),
      nextValue: 1,
      errors: 0,
      difficulty: schulteDifficulty,
      startedAt: null,
    },
    {
      kind: "balda",
      chain: [...baldaChains[randomInt(0, baldaChains.length - 1)]],
      stepIndex: 0,
      answers: [],
      difficulty: baldaDifficulty,
      startedAt: null,
    },
  ];
}

function startAssessment() {
  const user = window.mnemonicAuth?.getUser();
  const completedAt = getAssessmentCompletionTime(user);
  if (completedAt && !isTrainingProgramCompleteForAssessment()) {
    syncAssessmentAccess(user || null);
    return;
  }
  state.assessment.queue = buildAssessmentQueue();
  state.assessment.active = true;
  state.assessment.currentIndex = -1;
  state.assessment.currentTask = null;
  state.assessment.phase = "idle";
  state.assessment.revealToken += 1;
  state.assessment.correctCount = 0;
  state.assessment.results = [];
  assessmentForm.hidden = false;
  assessmentTaskEl.hidden = false;
  assessmentTutorialEl.hidden = true;
  assessmentCurrentExerciseEl.hidden = false;
  assessmentProgressEl.hidden = false;
  assessmentStopBtn.hidden = false;
  updateAssessmentModeCopy();
  setAssessmentStage("showing");
  assessmentSummaryEl.hidden = true;
  assessmentSummaryEl.innerHTML = "";
  assessmentFeedback.textContent = "";
  assessmentFeedback.className = "feedback";
  assessmentForm.reset();
  updateAssessmentStats();
  syncAssessmentControls();
  runNextAssessmentTask();
}

function runNextAssessmentTask() {
  state.assessment.revealToken += 1;
  state.assessment.currentIndex += 1;

  if (state.assessment.currentIndex >= state.assessment.queue.length) {
    finishAssessment();
    return;
  }

  const task = state.assessment.queue[state.assessment.currentIndex];
  state.assessment.currentTask = task;
  assessmentAnswer.inputMode = ["guess-word", "balda"].includes(task.kind) ? "text" : "numeric";
  assessmentAnswer.hidden = ["words", "balda"].includes(task.kind);
  assessmentAnswer.required = !["words", "balda"].includes(task.kind);
  assessmentWordsAnswer.hidden = task.kind !== "words";
  assessmentWordsAnswer.required = task.kind === "words";
  assessmentPanelEl.className = assessmentPanelEl.className.replace(/\bassessment-mode-\S+/g, "");
  assessmentPanelEl.classList.add(`assessment-mode-${task.kind}`);
  state.assessment.phase = "tutorial";
  setAssessmentStage(state.assessment.phase);
  assessmentFeedback.textContent = "";
  assessmentFeedback.className = "feedback";
  assessmentForm.reset();
  assessmentForm.hidden = true;
  assessmentTaskEl.hidden = true;
  assessmentTutorialEl.hidden = false;
  assessmentTutorialStartBtn.textContent = "Начать упражнение";
  renderAssessmentTutorial(task);
  assessmentForm.classList.toggle("is-math-task", task.kind === "math");
  assessmentForm.classList.toggle("is-balda-task", task.kind === "balda");
  assessmentSummaryEl.hidden = true;
  updateAssessmentStats();
  syncAssessmentControls();
}

function renderAssessmentTutorial(task) {
  const selectorsByKind = {
    numbers: ["#num-help ol li:nth-child(2)", "#num-help ol li:nth-child(3)"],
    "guess-word": ["#guess-word-panel .exercise-help ol li:last-child"],
    math: ["#math-help ol li:last-child"],
    words: ["#word-help ol li:nth-child(2)", "#word-help ol li:nth-child(3)"],
    schulte: ["#schulte-help ol li:nth-child(2)", "#schulte-help ol li:nth-child(3)"],
    balda: ["#balda-help ol li:nth-child(2)", "#balda-help ol li:nth-child(3)"],
  };
  const instructions = (selectorsByKind[task.kind] || [])
    .map((selector) => document.querySelector(selector)?.textContent.trim())
    .filter(Boolean);
  assessmentTutorialStepsEl.replaceChildren(...instructions.map((instruction) => {
    const item = document.createElement("li");
    item.textContent = instruction;
    return item;
  }));
}

function beginAssessmentTask() {
  const task = state.assessment.currentTask;
  if (!state.assessment.active || state.assessment.phase !== "tutorial" || !task) return;

  assessmentTutorialEl.hidden = true;
  assessmentTaskEl.hidden = false;
  assessmentForm.hidden = false;
  state.assessment.phase = ["math", "balda"].includes(task.kind) ? "answering" : "showing";
  task.startedAt = Date.now();
  setAssessmentStage(state.assessment.phase);
  updateAssessmentStats();
  if (task.kind === "math") presentAssessmentMathTask(task);
  if (task.kind === "numbers") presentAssessmentNumberTask(task);
  if (task.kind === "guess-word") presentAssessmentGuessWordTask(task);
  if (task.kind === "words") presentAssessmentWordsTask(task);
  if (task.kind === "schulte") presentAssessmentSchulteTask(task);
  if (task.kind === "balda") presentAssessmentBaldaTask(task);
  syncAssessmentControls();
}

function presentAssessmentMathTask(task) {
  clearAssessmentInputError();
  assessmentTaskEl.classList.remove("assessment-balda-task", "guess-word-mask");
  assessmentTaskEl.textContent = task.rounds[task.roundIndex].expression.replace("*", "×");
  assessmentTaskEl.classList.remove("challenge-hint", "mono", "words");
  getAssessmentAnswerField().focus();
}

async function presentAssessmentNumberTask(task) {
  clearAssessmentInputError();
  assessmentTaskEl.classList.remove("assessment-balda-task", "guess-word-mask");
  const revealToken = state.assessment.revealToken;
  const index = task.roundIndex;
  assessmentTaskEl.classList.remove("challenge-hint");
  assessmentTaskEl.classList.add("mono");
  assessmentTaskEl.textContent = task.values[index];
  syncAssessmentControls();

  await sleep(task.showSeconds * 1000);
  if (!isCurrentAssessmentReveal(task, revealToken)) return;
  state.assessment.phase = "answering";
  assessmentTaskEl.textContent = `Введи ${index + 1}-й ряд`;
  assessmentTaskEl.classList.add("challenge-hint");
  assessmentTaskEl.classList.remove("mono");
  getAssessmentAnswerField().focus();
  syncAssessmentControls();
}

async function presentAssessmentGuessWordTask(task) {
  clearAssessmentInputError();
  const word = task.words[task.roundIndex] || "";
  assessmentTaskEl.classList.remove("assessment-balda-task", "challenge-hint", "mono", "guess-word-mask");
  assessmentTaskEl.classList.add("guess-word-mask");
  assessmentTaskEl.innerHTML = `<span class="assessment-guess-word-value">${escapeHtml(word)}</span>`;
  assessmentTaskEl.style.setProperty("--guess-word-hidden", `${task.hiddenPercent}%`);
  assessmentTaskEl.dataset.assessmentExpected = word;
  state.assessment.phase = "answering";
  getAssessmentAnswerField().focus();
  syncAssessmentControls();
}

async function presentAssessmentWordsTask(task) {
  clearAssessmentInputError();
  const revealToken = state.assessment.revealToken;
  assessmentTaskEl.classList.remove("assessment-balda-task", "guess-word-mask", "mono", "challenge-hint");
  assessmentTaskEl.classList.add("words");
  for (let index = 0; index < task.words.length; index += 1) {
    if (!isCurrentAssessmentReveal(task, revealToken)) return;
    task.revealedCount = index + 1;
    assessmentTaskEl.textContent = task.words.slice(0, index + 1).join(" • ");
    updateAssessmentStats();
    await sleep(task.showSeconds * 1000);
  }
  if (!isCurrentAssessmentReveal(task, revealToken)) return;
  state.assessment.phase = "answering";
  assessmentTaskEl.textContent = "Показ завершён. Запиши слова, которые запомнил";
  assessmentTaskEl.classList.remove("words");
  assessmentTaskEl.classList.add("challenge-hint");
  assessmentWordsAnswer.value = "";
  assessmentWordsAnswer.focus();
  syncAssessmentControls();
}

function presentAssessmentSchulteTask(task) {
  state.assessment.phase = "interacting";
  assessmentTaskEl.classList.remove("challenge-hint", "mono", "words", "assessment-balda-task", "guess-word-mask");
  assessmentTaskEl.replaceChildren();
  const next = document.createElement("div");
  next.className = "exam-schulte-next";
  next.textContent = `Следующий символ: ${formatExamSchulteValue(task.nextValue, task.useLetters, task.symbolMode)}`;
  const board = document.createElement("div");
  board.className = "schulte-board assessment-schulte-board";
  board.dataset.size = String(task.size);
  board.setAttribute("role", "grid");
  board.setAttribute("aria-label", `Таблица Шульте ${task.size} на ${task.size}`);
  task.values.forEach((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "schulte-cell";
    button.dataset.value = String(value);
    button.textContent = formatExamSchulteValue(value, task.useLetters, task.symbolMode);
    button.addEventListener("click", () => handleAssessmentSchulteClick(button, task));
    board.appendChild(button);
  });
  const nextSymbolButton = document.createElement("button");
  nextSymbolButton.type = "button";
  nextSymbolButton.className = "btn btn-ghost assessment-schulte-next-symbol";
  nextSymbolButton.textContent = "Следующий символ";
  nextSymbolButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (nextSymbolButton.dataset.tapLocked === "true") return;
    nextSymbolButton.dataset.tapLocked = "true";
    window.setTimeout(() => { nextSymbolButton.dataset.tapLocked = "false"; }, 350);
    skipToNextAssessmentSchulteSymbol(task, board);
  });
  assessmentTaskEl.append(next, board);
  assessmentForm.querySelectorAll(".assessment-schulte-next-symbol").forEach((button) => button.remove());
  assessmentForm.appendChild(nextSymbolButton);
  syncAssessmentControls();
}

function skipToNextAssessmentSchulteSymbol(task, board) {
  if (!state.assessment.active || state.assessment.currentTask !== task || state.assessment.phase !== "interacting") return;
  const nextCell = board.querySelector(`[data-value="${task.nextValue}"]`);
  if (!nextCell) return;
  task.errors += 1;
  handleAssessmentSchulteClick(nextCell, task);
}

function handleAssessmentSchulteClick(button, task) {
  if (!state.assessment.active || state.assessment.currentTask !== task || state.assessment.phase !== "interacting") return;
  const value = Number(button.dataset.value);
  if (value !== task.nextValue) {
    task.errors += 1;
    button.classList.add("is-wrong");
    window.setTimeout(() => button.classList.remove("is-wrong"), 260);
    return;
  }
  button.disabled = true;
  button.classList.add("is-found");
  task.nextValue += 1;
  const next = assessmentTaskEl.querySelector(".exam-schulte-next");
  if (next) next.textContent = task.nextValue <= task.size * task.size
    ? `Следующий символ: ${formatExamSchulteValue(task.nextValue, task.useLetters, task.symbolMode)}`
    : "Таблица пройдена";
  if (task.nextValue > task.size * task.size) {
    const correct = task.errors === 0;
    finishAssessmentInteractiveTask(task, {
      correct,
      expected: "Таблица пройдена без ошибок",
      actual: correct ? "Пройдена без ошибок" : `Ошибок: ${task.errors}`,
      reviewRows: [{ expected: "Без ошибок", actual: String(task.errors), correct }],
    });
  }
}

function presentAssessmentBaldaTask(task) {
  clearAssessmentInputError();
  assessmentTaskEl.classList.remove("challenge-hint", "mono", "words", "guess-word-mask");
  assessmentTaskEl.classList.add("assessment-balda-task");
  assessmentTaskEl.innerHTML = `<p class="exam-balda-start-word">Начальное слово — ${escapeHtml(task.chain[0])}</p><div class="balda-ladder assessment-balda-ladder"></div>`;
  renderAssessmentBaldaLadder(task);
}

function renderAssessmentBaldaLadder(task) {
  const ladder = assessmentTaskEl.querySelector(".assessment-balda-ladder");
  if (!ladder) return;
  ladder.innerHTML = task.chain.slice(1).map((word, rowIndex) => {
    const index = rowIndex + 1;
    const completed = index <= task.stepIndex;
    const current = index === task.stepIndex + 1;
    const answer = task.answers[rowIndex];
    const skipped = completed && answer && !answer.correct;
    const value = completed ? (skipped ? word : answer?.actual || word) : "";
    return `<div class="balda-row ${completed && !skipped ? "is-complete" : ""} ${skipped ? "is-skipped" : ""} ${current ? "is-current" : ""}">
      <span class="balda-row-index">${index}</span>
      <input class="balda-word-input assessment-balda-word-input" data-assessment-balda-step="${index}" form="assessment-form" type="text" maxlength="${word.length}" autocomplete="off" spellcheck="false" placeholder="Введи слово" value="${escapeHtml(value)}" ${current ? "" : "disabled"} aria-label="Слово для шага ${index}" />
    </div>`;
  }).join("");
  ladder.querySelector(`[data-assessment-balda-step="${task.stepIndex + 1}"]`)?.focus();
}

function finishAssessmentInteractiveTask(task, result) {
  const elapsedSec = task.startedAt ? (Date.now() - task.startedAt) / 1000 : 0;
  state.assessment.results.push({
    index: state.assessment.results.length + 1,
    kind: task.kind,
    prompt: getAssessmentTaskPrompt(task),
    expected: result.expected,
    actual: result.actual,
    correct: result.correct,
    reviewRows: result.reviewRows,
  });
  recordAssessmentAttempt(task.kind, result.correct, {
    difficulty: task.difficulty || "medium",
    timeSec: elapsedSec,
    source: "assessment",
    count: result.correct ? 1 : 0,
  });
  if (result.correct) state.assessment.correctCount += 1;
  state.assessment.phase = "transition";
  runNextAssessmentTask();
}

function validateAssessmentTextInput(kind, value) {
  if (!value) return { valid: false, message: "Введи ответ в поле ввода" };
  if (kind === "math") {
    if (!/^\d+$/.test(value)) return { valid: false, message: "Используй только цифры от 0 до 9" };
    if (value.length > 6) return { valid: false, message: "Можно ввести максимум 6 цифр" };
    return { valid: true, message: "" };
  }
  if (kind === "numbers") {
    if (/\D/.test(value)) return { valid: false, message: "Используй только цифры от 0 до 9" };
    if (value.length > 6) return { valid: false, message: "Можно ввести максимум 6 цифр" };
    return { valid: true, message: "" };
  }
  if (kind === "guess-word" && !/^[а-яё]+$/i.test(value)) {
    return { valid: false, message: "Используй только русские буквы без пробелов, цифр и знаков." };
  }
  if (["words", "balda"].includes(kind) && !/^[а-яё\s,;'-]+$/i.test(value)) {
    return { valid: false, message: "Используй русские слова без цифр и специальных символов." };
  }
  return { valid: true, message: "" };
}

function showAssessmentInputError(message) {
  assessmentFeedback.textContent = message;
  assessmentFeedback.className = "feedback bad";
  const answerField = getAssessmentAnswerField();
  answerField.classList.add("is-invalid");
  answerField.setAttribute("aria-invalid", "true");
  answerField.focus();
}

function clearAssessmentInputError() {
  assessmentFeedback.textContent = "";
  assessmentFeedback.className = "feedback";
  [assessmentAnswer, assessmentWordsAnswer].forEach((field) => {
    field.classList.remove("is-invalid");
    field.removeAttribute("aria-invalid");
  });
}

function skipAssessmentRound() {
  if (!state.assessment.active || !state.assessment.currentTask || state.assessment.phase === "transition") return;
  const task = state.assessment.currentTask;
  if (task.kind === "balda") {
    const expected = task.chain[task.stepIndex + 1];
    task.answers.push({ expected, actual: "пропуск", correct: false });
    if (task.stepIndex < task.chain.length - 2) {
      task.stepIndex += 1;
      assessmentFeedback.textContent = "";
      assessmentFeedback.className = "feedback";
      presentAssessmentBaldaTask(task);
      updateAssessmentStats();
      syncAssessmentControls();
      return;
    }
    finishAssessmentRoundTask(task);
    return;
  }
  const expected = task.kind === "math"
    ? String(task.rounds[task.roundIndex].answer)
    : task.kind === "numbers"
      ? task.values[task.roundIndex]
      : task.words[task.roundIndex];
  task.answers.push({ expected, actual: "пропуск", correct: false });
  if (task.roundIndex < (task.rounds || task.values || task.words).length - 1) {
    task.roundIndex += 1;
    assessmentFeedback.textContent = "";
    assessmentFeedback.className = "feedback";
    assessmentForm.reset();
    if (task.kind === "numbers") {
      state.assessment.phase = "showing";
      presentAssessmentNumberTask(task);
    } else if (task.kind === "guess-word") {
      presentAssessmentGuessWordTask(task);
    } else {
      presentAssessmentMathTask(task);
    }
    updateAssessmentStats();
    syncAssessmentControls();
    return;
  }
  finishAssessmentRoundTask(task);
}

function isCurrentAssessmentReveal(task, revealToken) {
  return state.assessment.active
    && state.assessment.currentTask === task
    && state.assessment.revealToken === revealToken;
}

function arraysEqual(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function getAssessmentTaskPrompt(task) {
  if (task.kind === "math") return `${task.rounds.length} примера`;
  if (task.kind === "numbers") return `${task.values.length} ряда`;
  if (task.kind === "words") return `${task.words.length} слов`;
  if (task.kind === "schulte") return `${task.size} × ${task.size}, числа и буквы`;
  if (task.kind === "balda") return `Начальное слово: ${task.chain[0]}`;
  return "Упражнение";
}

function finishAssessment() {
  finishInitialAssessment();
}

function recordAssessmentAttempt(mode, success, score) {
  if (window.mnemonicAuth?.getUser()) {
    applyModeResult(mode, success, score);
    return;
  }
  state.assessment.results.at(-1).attempt = { mode, success, score, at: new Date().toISOString() };
}

function saveGuestAssessment(results) {
  try {
    localStorage.setItem(GUEST_ASSESSMENT_KEY, JSON.stringify({
      completedAt: Date.now(),
      results: results.map(({ kind, correct, reviewRows = [], attempt }) => ({
        kind, correct, reviewRows: reviewRows.map((row) => ({ correct: row.correct })), attempt,
      })),
    }));
  } catch (error) {
    console.warn("Не удалось сохранить гостевую оценку навыков:", error);
  }
}

function loadGuestAssessment(key = GUEST_ASSESSMENT_KEY) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

window.addEventListener("mnemonic-registered", (event) => {
  const draft = loadGuestAssessment();
  const userId = event.detail?.userId;
  if (!draft || !userId) return;
  try {
    localStorage.setItem(`${GUEST_ASSESSMENT_KEY}_${userId}`, JSON.stringify(draft));
    localStorage.removeItem(GUEST_ASSESSMENT_KEY);
  } catch (error) {
    console.warn("Не удалось привязать гостевую оценку к аккаунту:", error);
    return;
  }
  const user = window.mnemonicAuth?.getUser();
  if (user?.id === userId) void syncProgressForUser(user);
});

function claimGuestAssessment(user) {
  const key = `${GUEST_ASSESSMENT_KEY}_${user.id}`;
  const draft = loadGuestAssessment(key);
  if (!draft?.results?.length || !Number.isFinite(draft.completedAt)
    || getAssessmentCompletionTime(user)) return;

  for (const result of draft.results) {
    const attempt = result.attempt;
    if (!attempt || !state.progress[attempt.mode]) continue;
    addResultToProgress(state.progress, attempt.mode, attempt.success, attempt.score, attempt.at);
    void saveRemoteAttempt(attempt.mode, attempt.success, attempt.score, attempt.at);
  }
  saveAssessmentCompletion(draft.results, user, draft.completedAt);
  applyAssessmentTrainingPlan(draft.results);
  previousAssessmentScores = getAssessmentScoreSnapshot(draft.results);
  hasPreviousAssessment = true;
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn("Не удалось удалить гостевую копию оценки навыков:", error);
  }
}

function updateAssessmentModeCopy() {
  document.getElementById("assessment-title").textContent = "Оценка навыков";
  const isRepeat = isRepeatAssessment() || state.assessment.phase === "done";
  const description = document.getElementById("assessment-description");
  description.hidden = isRepeat;
  if (!isRepeat) {
    description.textContent = "Пройди упражнения на память, внимание и мышление.";
  }
  assessmentStopBtn.textContent = "Закончить оценку";
}

function finishInitialAssessment() {
  const user = window.mnemonicAuth?.getUser();
  const previousScores = user ? getPreviousAssessmentScoreSnapshot(user) : null;
  const results = state.assessment.results;
  const currentScores = getAssessmentScoreSnapshot(results);
  document.getElementById("assessment-description").hidden = true;
  if (user) saveAssessmentCompletion(results, user);
  else saveGuestAssessment(results);
  const labels = {
    math: { title: "Мышление", exercise: "Счёт в уме" },
    "guess-word": { title: "Внимание", exercise: "Угадай слово" },
    numbers: { title: "Память", exercise: "Числовой ряд" },
    words: { title: "Память", exercise: "Запоминание слов" },
    schulte: { title: "Внимание", exercise: "Таблицы Шульте" },
    balda: { title: "Мышление", exercise: "Балда" },
  };
  const report = results.map((result) => {
    const rows = result.reviewRows || [];
    const correct = rows.filter((row) => row.correct).length;
    const total = rows.length;
    const scoreClass = result.correct ? "is-correct" : "is-incorrect";
    const indicators = rows.map((row) => `<span class="assessment-mark ${row.correct ? "is-correct" : "is-incorrect"}" aria-label="${row.correct ? "Верно" : "Неверно"}" title="${row.correct ? "Верно" : "Неверно"}"></span>`).join("");
    return `<article class="assessment-result-card"><div class="assessment-result-heading"><div><span>${labels[result.kind]?.exercise || "Упражнение"}</span><h3>${labels[result.kind]?.title || "Навык"}</h3></div><strong class="${scoreClass}">${correct} из ${total}</strong></div><div class="assessment-score-track" role="img" aria-label="Верно: ${correct} из ${total}; неверно: ${total - correct} из ${total}">${indicators}</div></article>`;
  }).join("");

  const comparisonKinds = ["numbers", "guess-word", "math", "words", "schulte", "balda"].filter((kind) => (
    currentScores[kind] && Number(currentScores[kind].total) > 0
    && previousScores?.[kind] && Number(previousScores[kind].total) > 0
  ));
  const comparison = comparisonKinds.length
    ? `<section class="assessment-comparison" aria-labelledby="assessment-comparison-title"><div class="assessment-comparison-heading"><h3 id="assessment-comparison-title">Динамика результатов</h3></div><div class="assessment-comparison-list">${comparisonKinds.map((kind) => {
      const label = labels[kind];
      const current = currentScores[kind];
      const previous = previousScores[kind];
      const delta = current.correct - previous.correct;
      const deltaText = delta > 0 ? `+${delta}` : delta < 0 ? `−${Math.abs(delta)}` : "+0";
      const deltaClass = delta >= 0 ? "is-up" : "is-down";
      return `<article class="assessment-comparison-row"><div class="assessment-comparison-label"><span>${label.exercise}</span><strong>${label.title}</strong></div><div class="assessment-comparison-scores"><span>${previous.correct} из ${previous.total}</span><span aria-hidden="true">→</span><strong>${current.correct} из ${current.total}</strong></div><b class="assessment-comparison-delta ${deltaClass}">${deltaText}</b></article>`;
    }).join("")}</div></section>`
    : "";

  const difficultyUpdates = user ? applyAssessmentTrainingPlan(results) : [];
  const difficultyRank = { easy: 0, medium: 1, hard: 2, expert: 3 };
  const difficultySummary = `<section class="assessment-plan-impact" aria-labelledby="assessment-plan-impact-title"><div><h3 id="assessment-plan-impact-title">Твой персональный план</h3><p>Составлен на основе твоих обновленных результатов</p></div><ul>${difficultyUpdates.map((task) => {
    const fromRank = difficultyRank[task.previousDifficulty] ?? 1;
    const toRank = difficultyRank[task.planDifficulty] ?? 1;
    const fromClass = fromRank === toRank || fromRank > toRank ? "is-higher" : "is-lower";
    const toClass = fromRank === toRank || toRank > fromRank ? "is-higher" : "is-lower";
    const separator = "→";
    return `<li><span>${task.details}</span><strong class="assessment-difficulty-transition"><span class="${fromClass}">${trainingPlanDifficultyLabels[task.previousDifficulty] || trainingPlanDifficultyLabels.medium}</span><i aria-hidden="true">${separator}</i><span class="${toClass}">${trainingPlanDifficultyLabels[task.planDifficulty] || trainingPlanDifficultyLabels.medium}</span></strong></li>`;
  }).join("")}</ul></section>`;

  state.assessment.active = false;
  state.assessment.currentTask = null;
  state.assessment.phase = "done";
  updateAssessmentModeCopy();
  const continuation = user
    ? `${difficultySummary}<button type="button" class="assessment-back-button" id="assessment-back">Перейти к плану</button>`
    : `<section class="assessment-plan-impact"><div id="assessment-signup-copy"><h3>Твой персональный план</h3><p>Создай аккаунт, чтобы сохранить результат и получить план тренировок по итогам оценки.</p></div><button type="button" class="assessment-back-button" id="assessment-back">Зарегистрироваться</button></section>`;
  assessmentSummaryEl.className = "assessment-summary assessment-summary-stack";
  assessmentSummaryEl.innerHTML = `<section class="assessment-results-block"><div class="assessment-summary-head"><h3>Твои результаты</h3></div><div class="assessment-result-list">${report}</div></section>${comparison ? `<hr class="assessment-summary-divider" />${comparison}<hr class="assessment-summary-divider" />` : `<hr class="assessment-summary-divider" />`}${continuation}`;
  if (user) {
    previousAssessmentScores = currentScores;
    hasPreviousAssessment = true;
  }
  assessmentSummaryEl.hidden = false;
  assessmentForm.hidden = true;
  assessmentTaskEl.hidden = true;
  assessmentTutorialEl.hidden = true;
  assessmentCurrentExerciseEl.hidden = true;
  assessmentProgressEl.hidden = true;
  assessmentStopBtn.hidden = true;
  setAssessmentStage("done");
  syncAssessmentControls();
  document.getElementById("assessment-back").addEventListener("click", () => {
    if (window.mnemonicAuth?.getUser()) returnToTrainingPlan();
    else window.mnemonicAuth?.openRegistration();
  });
}

function applyAssessmentTrainingPlan(results) {
  const previousPlan = dailyTrainingPlan;
  const difficultyByExercise = loadTrainingPlanDifficulties();
  const resultByKind = Object.fromEntries(results.map((result) => [result.kind, result]));
  const allPlanTasks = trainingPlanTemplateSets.flat();
  const difficultyUpdates = allPlanTasks.map((template) => {
    const previousTask = previousPlan?.tasks?.find((task) => task.exercise === template.exercise);
    const from = previousTask?.planDifficulty || difficultyByExercise[template.exercise] || "medium";
    const result = resultByKind[template.assessmentKind];
    const levels = getTrainingPlanDifficultyLevels(template.exercise);
    const currentIndex = Math.max(0, levels.indexOf(from));
    const nextIndex = result
      ? result.correct ? Math.min(currentIndex + 1, levels.length - 1) : Math.max(currentIndex - 1, 0)
      : currentIndex;
    const to = levels[nextIndex] || "medium";
    if (result) saveTrainingPlanDifficulty(template.exercise, to);
    return { ...template, previousDifficulty: from, planDifficulty: to, changed: from !== to };
  });
  trainingPlanTemplates = trainingPlanTemplateSets[0];
  const nextPlan = createDailyTrainingPlan(results);
  nextPlan.setIndex = 0;
  nextPlan.assessmentCompleted = true;
  nextPlan.completedSets = [];
  nextPlan.assessmentCycleCompleted = false;
  nextPlan.completedAt = null;
  // A new assessment creates a fresh plan for today. The old round only
  // becomes "yesterday" after this new plan is completed and advanced.
  nextPlan.previousPlan = null;
  nextPlan.tasks = nextPlan.tasks.map((task) => ({
    ...task,
    done: false,
    passed: undefined,
    planDifficulty: difficultyUpdates.find((update) => update.exercise === task.exercise).planDifficulty,
  }));
  dailyTrainingPlan = nextPlan;
  trainingPlanView = "today";
  saveDailyTrainingPlan();
  renderDailyTrainingPlan();
  syncAssessmentAccess();
  return difficultyUpdates;
}

function stopAssessmentExercise(options = {}) {
  const { returnHome = true } = options;
  state.assessment.revealToken += 1;
  state.assessment.active = false;
  state.assessment.queue = [];
  state.assessment.currentIndex = -1;
  state.assessment.currentTask = null;
  state.assessment.phase = "idle";
  setAssessmentStage("idle");
  state.assessment.correctCount = 0;
  state.assessment.results = [];
  assessmentForm.reset();
  assessmentForm.hidden = false;
  assessmentTaskEl.hidden = false;
  assessmentTutorialEl.hidden = true;
  assessmentSummaryEl.hidden = true;
  assessmentSummaryEl.innerHTML = "";
  assessmentFeedback.textContent = "";
  assessmentFeedback.className = "feedback";
  setAssessmentTaskPlaceholder("Нажми «Начать оценку»");
  assessmentCurrentExerciseEl.innerHTML = "";
  assessmentCurrentExerciseEl.hidden = true;
  assessmentProgressEl.hidden = true;
  assessmentStopBtn.hidden = true;
  updateAssessmentModeCopy();
  updateAssessmentStats();
  syncAssessmentControls();
  if (returnHome) {
    if (window.location.hash !== "#home") window.location.hash = "home";
    openTrainerCatalog();
  }
}

function updateAssessmentStats() {
  const defaultTotal = isRepeatAssessment() ? 6 : 3;
  const totalTasks = state.assessment.queue.length || defaultTotal;
  const currentTaskNumber = state.assessment.currentTask
    ? state.assessment.currentIndex + 1
    : state.assessment.phase === "done"
      ? totalTasks
      : 0;
  const modeLabels = {
    math: "Счёт в уме", numbers: "Числовой ряд", "guess-word": "Угадай слово",
    words: "Запоминание слов", schulte: "Таблицы Шульте", balda: "Балда",
  };
  const modeLabel = modeLabels[state.assessment.currentTask?.kind] || "Упражнение";
  assessmentCurrentExerciseEl.innerHTML = state.assessment.currentTask
    ? `<span>Упражнение ${currentTaskNumber} из ${totalTasks} — ${modeLabel}</span>`
    : "";
  assessmentProgressEl.hidden = state.assessment.phase === "tutorial" || !["math", "numbers", "guess-word", "words"].includes(state.assessment.currentTask?.kind);
  if (state.assessment.currentTask?.kind === "math") {
    assessmentProgressEl.textContent = `Пример: ${state.assessment.currentTask.roundIndex + 1}/${state.assessment.currentTask.rounds.length}`;
    return;
  }
  if (state.assessment.currentTask?.kind === "numbers") {
    assessmentProgressEl.textContent = `Ряд: ${state.assessment.currentTask.roundIndex + 1}/${state.assessment.currentTask.values.length}`;
    return;
  }
  if (state.assessment.currentTask?.kind === "guess-word") {
    assessmentProgressEl.hidden = state.assessment.phase === "tutorial";
    const progressLabel = "Слово";
    assessmentProgressEl.textContent = `${progressLabel}: ${state.assessment.currentTask.roundIndex + 1}/${state.assessment.currentTask.words.length}`;
    return;
  }
  if (state.assessment.currentTask?.kind === "words") {
    assessmentProgressEl.hidden = state.assessment.phase === "tutorial";
    assessmentProgressEl.textContent = `Показ слов: ${state.assessment.currentTask.revealedCount || 0}/${state.assessment.currentTask.words.length}`;
    return;
  }
  const mathRound = state.assessment.currentTask?.kind === "math"
    ? ` (пример ${state.assessment.currentTask.roundIndex + 1}/${state.assessment.currentTask.rounds.length})`
    : state.assessment.currentTask?.kind === "numbers"
      ? ` (ряд ${state.assessment.currentTask.roundIndex + 1}/${state.assessment.currentTask.values.length})`
      : "";
  assessmentProgressEl.textContent = `Упражнение №${currentTaskNumber}/${totalTasks} — ${modeLabel}${mathRound}`;
}

function syncAssessmentControls() {
  const readyForAnswer =
    state.assessment.active
    && state.assessment.phase === "answering"
    && Boolean(state.assessment.currentTask);
  const taskKind = state.assessment.currentTask?.kind;
  const canSkipRound = ["math", "numbers", "guess-word", "balda"].includes(taskKind);
  const currentTask = state.assessment.currentTask;
  const taskRounds = currentTask?.rounds || currentTask?.values || currentTask?.words || [];
  const isFinalRound = currentTask?.kind === "words"
    || (currentTask?.kind === "balda"
      ? currentTask.stepIndex >= currentTask.chain.length - 2
      : taskRounds.length > 0 && currentTask.roundIndex >= taskRounds.length - 1);
  assessmentSubmitBtn.textContent = taskKind === "balda" ? "Дальше" : isFinalRound ? "Проверить" : "Дальше";
  assessmentSkipRoundBtn.hidden = !canSkipRound;
  assessmentSkipRoundBtn.textContent = "Пропустить";
  const answerField = getAssessmentAnswerField();
  const hasAnswer = Boolean(answerField?.value.trim());
  assessmentSubmitBtn.disabled = !readyForAnswer || !hasAnswer;
  assessmentSkipRoundBtn.disabled = !state.assessment.active
    || !canSkipRound
    || state.assessment.phase === "transition"
    || (taskKind === "numbers" && state.assessment.phase !== "answering");
  assessmentStopBtn.disabled = !state.assessment.active;
  assessmentAnswer.hidden = ["words", "balda"].includes(taskKind);
  assessmentAnswer.disabled = !readyForAnswer || ["words", "balda"].includes(taskKind);
  assessmentWordsAnswer.hidden = taskKind !== "words";
  assessmentWordsAnswer.disabled = !readyForAnswer || taskKind !== "words";
  assessmentAnswer.inputMode = ["math", "numbers"].includes(taskKind) ? "numeric" : "text";
  if (["math", "numbers"].includes(taskKind)) assessmentAnswer.maxLength = 6;
  else assessmentAnswer.removeAttribute("maxlength");
  assessmentAnswer.placeholder = taskKind === "numbers" ? "Введи ряд" : taskKind === "balda" ? "Введи слово" : "Введи ответ";
  assessmentWordsAnswer.placeholder = "Введи слова через пробел или запятую";
}

function setAssessmentTaskPlaceholder(text) {
  assessmentTaskEl.textContent = text;
  assessmentTaskEl.classList.add("challenge-hint");
  assessmentTaskEl.classList.remove("mono", "words", "assessment-balda-task", "guess-word-mask");
}

const examPanelEl = document.getElementById("exam-panel");
const examActionControlsEl = document.querySelector("#exam-panel .exam-action-controls");
const examTaskEl = document.getElementById("exam-task");
const examForm = document.getElementById("exam-form");
const examAnswer = document.getElementById("exam-answer");
const examWordsAnswer = document.getElementById("exam-words-answer");
const examFeedback = document.getElementById("exam-feedback");
const examSummaryEl = document.getElementById("exam-summary");
const examReviewEl = document.getElementById("exam-review");
const examSubmitBtn = document.getElementById("exam-submit");
const examSkipRoundBtn = document.getElementById("exam-skip-round");
const examSkipBtn = document.getElementById("exam-skip");
const examDifficultyEl = document.getElementById("exam-difficulty");
const examWordShowAllEl = document.getElementById("exam-word-show-all");
const examWordShowAllWrapEl = document.getElementById("exam-word-show-all-wrap");
let examWordShowAllPreference = false;
const examStartBtn = document.getElementById("exam-start");
const examStopBtn = document.getElementById("exam-stop");
const examProgressEl = document.getElementById("exam-progress");
const examCurrentExerciseEl = document.getElementById("exam-current-exercise");
const examTimerEl = document.getElementById("exam-timer");
const examBestTimeEl = document.getElementById("exam-best-time");
const examResultMetricsEl = document.getElementById("exam-result-metrics");
const examLevelStatusEl = document.getElementById("exam-level-status");

const examLevelOrder = ["easy", "medium", "hard", "expert"];
const examLevelLabels = { easy: "Лёгкий", medium: "Средний", hard: "Высокий", expert: "Эксперт" };

function isExamLevelUnlocked(level) {
  const index = examLevelOrder.indexOf(level);
  return index <= 0 || Boolean(state.progress.exam.levels?.[examLevelOrder[index - 1]]);
}

function syncExamLevelOptions() {
  [...examDifficultyEl.options].forEach((option) => {
    option.disabled = !isExamLevelUnlocked(option.value);
    option.textContent = examLevelLabels[option.value];
  });
  if (!isExamLevelUnlocked(examDifficultyEl.value)) examDifficultyEl.value = "easy";
  const unlocked = examLevelOrder.filter(isExamLevelUnlocked).length;
  examLevelStatusEl.innerHTML = examLevelOrder.map((level) => {
    const available = isExamLevelUnlocked(level);
    const completed = Boolean(state.progress.exam.levels?.[level]);
    const statusClass = completed ? "is-completed" : available ? "is-available" : "is-locked";
    const icon = completed ? "✓" : available ? "○" : "🔒";
    return `<span class="meta-chip ${statusClass}">${icon} ${examLevelLabels[level]}</span>`;
  }).join("");
  examLevelStatusEl.setAttribute("aria-label", `Открыто уровней: ${unlocked} из ${examLevelOrder.length}`);
}

examStartBtn.addEventListener("click", startExam);
examSkipRoundBtn.addEventListener("click", skipExamRound);
examSkipBtn.addEventListener("click", skipExamTask);
examStopBtn.addEventListener("click", stopExamExercise);
function getExamAnswerField() {
  return state.exam.currentTask?.kind === "words" ? examWordsAnswer : examAnswer;
}

function handleExamAnswerInput() {
  if (state.exam.currentTask?.kind === "numbers") limitNumberSeriesInput(examAnswer);
  clearExamInputError();
  syncExamControls();
}

examAnswer.addEventListener("input", handleExamAnswerInput);
examWordsAnswer.addEventListener("input", handleExamAnswerInput);
examWordShowAllEl.addEventListener("change", () => {
  const task = state.exam.currentTask;
  if (!task || task.kind !== "words" || !state.exam.active) return;
  examWordShowAllPreference = examWordShowAllEl.checked;
  task.showAll = examWordShowAllEl.checked;
  state.exam.phase = "showing";
  state.exam.revealToken += 1;
  presentExamWordsTask(task);
});
examTaskEl.addEventListener("input", (event) => {
  const input = event.target.closest(".exam-balda-word-input");
  if (!input) return;
  input.classList.remove("is-invalid");
  const validation = examTaskEl.querySelector(".exam-balda-validation");
  if (validation) validation.textContent = "";
  syncExamControls();
});
examDifficultyEl.addEventListener("change", () => { syncExamLevelOptions(); updateExamStats(); updateExamBestTime(); });
syncExamLevelOptions();

examForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!state.exam.active || state.exam.phase !== "answering" || !state.exam.currentTask) return;

  const task = state.exam.currentTask;
  const rawValue = (getExamAnswerField().value || "").trim();
  let correct = false;
  let expected = "";
  let actual = rawValue;
  let reviewRows = [];

  if (task.kind !== "balda") {
    const validation = validateExamTextInput(task.kind, rawValue);
    if (!validation.valid) return showExamInputError(validation.message);
  }

  if (task.kind === "math") {
    const round = task.rounds[task.roundIndex];
    const roundCorrect = Number(rawValue) === round.answer;
    task.answers.push({
      expression: round.expression.replace("*", "×"),
      expected: String(round.answer),
      actual: rawValue,
      correct: roundCorrect,
    });

    if (task.roundIndex < task.rounds.length - 1) {
      task.roundIndex += 1;
      examFeedback.textContent = "";
      examFeedback.className = "feedback";
      examForm.reset();
      presentExamMathTask(task);
      updateExamStats();
      syncExamControls();
      return;
    }

    return finishExamRoundTask(task);
  } else if (task.kind === "numbers") {
    const expectedRow = task.values[task.roundIndex];
    const actualRow = (rawValue.match(/\d+/) || [""])[0];
    const rowCorrect = actualRow === expectedRow;
    task.answers.push({ expected: expectedRow, actual: actualRow, correct: rowCorrect });

    if (task.roundIndex < task.values.length - 1) {
      task.roundIndex += 1;
      state.exam.phase = "showing";
      examFeedback.textContent = "";
      examFeedback.className = "feedback";
      examForm.reset();
      presentExamNumberTask(task);
      updateExamStats();
      syncExamControls();
      return;
    }

    return finishExamRoundTask(task);
  } else if (task.kind === "words") {
    const actualWords = normalizeWords(rawValue);
    const expectedWords = task.words.map(normalizeWordToken);
    correct = examArraysEqual(actualWords, expectedWords);
    expected = task.words.join(" / ");
    actual = actualWords.join(" / ");
    reviewRows = task.words.map((word, index) => ({
      index: index + 1,
      expected: word,
      actual: actualWords[index] || "пропуск",
      correct: actualWords[index] === expectedWords[index],
    }));
  } else if (task.kind === "guess-word" || task.kind === "what-word") {
    const expectedWord = task.words[task.roundIndex] || "";
    const actualWord = normalizeWordToken(rawValue);
    const roundCorrect = actualWord === normalizeWordToken(expectedWord);
    task.answers.push({ expected: expectedWord, actual: actualWord || "пропуск", correct: roundCorrect });

    if (task.roundIndex < task.words.length - 1) {
      task.roundIndex += 1;
      state.exam.phase = "answering";
      examFeedback.textContent = "";
      examFeedback.className = "feedback";
      examForm.reset();
      if (task.kind === "guess-word") presentExamGuessWordTask(task);
      else presentExamWhatWordTask(task);
      updateExamStats();
      syncExamControls();
      return;
    }

    return finishExamRoundTask(task);
  } else if (task.kind === "balda") {
    const nextIndex = task.stepIndex + 1;
    const input = examTaskEl.querySelector(`[data-exam-balda-step="${nextIndex}"]`);
    const value = normalizeWordToken(input?.value || "");
    const previous = task.chain[nextIndex - 1];
    const expectedWord = task.chain[nextIndex];

    if (!input || !value) return showExamBaldaError("Введи следующее слово", input);
    if (!/^[а-я]+$/i.test(value)) return showExamBaldaError("Используй только русские буквы", input);
    if (value.length !== previous.length) return showExamBaldaError(`В слове должно быть ${previous.length} букв`, input);
    const changedLetters = [...value].filter((letter, index) => letter !== previous[index]).length;
    if (changedLetters === 0) return showExamBaldaError("Нужно изменить одну букву", input);
    if (changedLetters !== 1) return showExamBaldaError("Можно изменить только одну букву", input);
    if (value !== expectedWord) return showExamBaldaError("Не подходит. Попробуй другое слово", input);

    task.answers.push({ expected: expectedWord, actual: value, correct: true });
    task.stepIndex = nextIndex;
    if (task.stepIndex < task.chain.length - 1) {
      renderExamBaldaLadder(task);
      syncExamControls();
      return;
    }

    correct = true;
    expected = task.answers.map((answer) => answer.expected).join(" / ");
    actual = task.answers.map((answer) => answer.actual).join(" / ");
    reviewRows = task.answers.map((answer, index) => ({
      index: index + 1,
      expected: answer.expected,
      actual: answer.actual,
      correct: true,
    }));
  }

  state.exam.results.push({
    index: state.exam.results.length + 1,
    kind: task.kind,
    prompt: getExamTaskPrompt(task),
    expected,
    actual,
    correct,
    reviewRows,
  });
  if (correct) state.exam.correctCount += 1;

  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  examForm.reset();
  state.exam.phase = "transition";
  updateExamStats();
  runNextExamTask();
});

function finishExamRoundTask(task) {
  const skipped = task.answers.length > 0 && task.answers.every((answer) => answer.actual === "пропуск");
  const correct = !skipped && task.answers.every((answer) => answer.correct);
  const isMath = task.kind === "math";
  const expected = task.answers
    .map((answer) => isMath ? `${answer.expression} = ${answer.expected}` : answer.expected)
    .join(" / ");
  const actual = task.answers
    .map((answer) => isMath ? `${answer.expression} = ${answer.actual}` : answer.actual)
    .join(" / ");
  const reviewRows = task.answers.map((answer, index) => ({
    ...answer,
    index: index + 1,
    expected: answer.expected,
  }));

  state.exam.results.push({
    index: state.exam.results.length + 1,
    kind: task.kind,
    prompt: getExamTaskPrompt(task),
    expected,
    actual,
    correct,
    skipped,
    reviewRows,
  });
  if (correct) state.exam.correctCount += 1;

  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  examForm.reset();
  state.exam.phase = "transition";
  updateExamStats();
  runNextExamTask();
}

function buildExamQueue() {
  const difficulty = examDifficultyEl.value;
  const mathOperations = difficulty === "easy" || difficulty === "medium"
    ? ["add", "sub", "mul"]
    : ["mul"];
  const mathOperation = mathOperations[randomInt(0, mathOperations.length - 1)];
  const mathBounds = difficulty === "easy"
    ? { min: 1, max: 9 }
    : difficulty === "medium" && mathOperation === "mul"
      ? { min: 10, max: 20 }
      : difficulty === "medium"
        ? { min: 10, max: 99 }
        : { min: 20, max: 100 };
  const numberPresets = {
    easy: { totalRounds: 3, digitsPerRound: 3, showSeconds: 2 },
    medium: { totalRounds: 4, digitsPerRound: 4, showSeconds: 1.5 },
    hard: { totalRounds: 5, digitsPerRound: 5, showSeconds: 1 },
    expert: { totalRounds: 6, digitsPerRound: 6, showSeconds: 0.5 },
  };
  const wordPresets = {
    easy: { count: 10, showSeconds: 5, isComplex: false },
    medium: { count: 20, showSeconds: 4, isComplex: false },
    hard: { count: 10, showSeconds: 3, isComplex: true },
    expert: { count: 20, showSeconds: 2, isComplex: true },
  };
  const numberConfig = numberPresets[difficulty] || numberPresets.easy;
  const wordConfig = wordPresets[difficulty] || wordPresets.easy;
  const wordPool = wordConfig.isComplex ? wordPoolRuComplex : wordPoolRuSimple;
  const guessWordHiddenPercent = { easy: 65, medium: 70, hard: 75, expert: 80 }[difficulty] || 70;
  const schulteConfig = getSchulteConfig();
  const schulteSize = schulteConfig.size;
  const baldaLength = difficulty === "easy" ? 5 : difficulty === "medium" ? 4 : 3;
  const baldaChains = getPlayableBaldaChains(baldaLength);

  const tasks = [
    {
      kind: "math",
      rounds: Array.from(
        { length: 4 },
        () => buildMathTask({ operation: mathOperation, bounds: mathBounds }),
      ),
      roundIndex: 0,
      answers: [],
    },
    {
      kind: "numbers",
      values: Array.from(
        { length: numberConfig.totalRounds },
        () => generateDigits(numberConfig.digitsPerRound, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
      ),
      showSeconds: numberConfig.showSeconds,
      roundIndex: 0,
      answers: [],
    },
    {
      kind: "words",
      words: shuffle(wordPool).slice(0, wordConfig.count),
      showSeconds: wordConfig.showSeconds,
      showAll: examWordShowAllPreference,
    },
    {
      kind: "guess-word",
      words: shuffle(wordPool).slice(0, 4),
      hiddenPercent: guessWordHiddenPercent,
      roundIndex: 0,
      answers: [],
    },
    {
      kind: "what-word",
      words: shuffle(wordPool).slice(0, 4),
      roundIndex: 0,
      answers: [],
    },
    {
      kind: "schulte",
      size: schulteSize,
      // В экзамене таблица Шульте всегда смешанная: числа и буквы.
      // Размер при этом берётся из настроек отдельного упражнения.
      useLetters: true,
      symbolMode: "mixed",
      values: shuffle(Array.from({ length: schulteSize * schulteSize }, (_, index) => index + 1)),
      nextValue: 1,
      errors: 0,
    },
    {
      kind: "balda",
      chain: [...baldaChains[randomInt(0, baldaChains.length - 1)]],
      stepIndex: 0,
      answers: [],
    },
  ];

  return tasks;
}

function startExam() {
  if (!isExamLevelUnlocked(examDifficultyEl.value)) return;
  stopExamTimer();
  state.exam.queue = buildExamQueue();
  state.exam.active = true;
  state.exam.currentIndex = -1;
  state.exam.currentTask = null;
  state.exam.phase = "idle";
  state.exam.revealToken += 1;
  state.exam.correctCount = 0;
  state.exam.results = [];
  setExamStage("showing");
  examSummaryEl.hidden = true;
  examSummaryEl.innerHTML = "";
  examReviewEl.hidden = true;
  examReviewEl.innerHTML = "";
  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  examForm.reset();
  examWordsAnswer.value = "";
  examTimerEl.textContent = "Таймер: 0.0с";
  startExamTimer();
  updateExamStats();
  syncExamControls();
  runNextExamTask();
}

function runNextExamTask() {
  state.exam.revealToken += 1;
  state.exam.currentIndex += 1;

  if (state.exam.currentIndex >= state.exam.queue.length) {
    finishExam();
    return;
  }

  const task = state.exam.queue[state.exam.currentIndex];
  state.exam.currentTask = task;
  examPanelEl.className = examPanelEl.className.replace(/\bexam-mode-\S+/g, "");
  examPanelEl.classList.add(`exam-mode-${task.kind}`);
  state.exam.phase = task.kind === "math" || task.kind === "balda" ? "answering" : "showing";
  setExamStage(state.exam.phase);
  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  examForm.reset();
  examWordsAnswer.value = "";
  examForm.classList.toggle("is-balda-task", task.kind === "balda");
  examForm.classList.toggle("is-math-task", task.kind === "math");
  examSummaryEl.hidden = true;
  examReviewEl.hidden = true;
  updateExamStats();

  if (task.kind === "math") presentExamMathTask(task);
  if (task.kind === "numbers") presentExamNumberTask(task);
  if (task.kind === "words") presentExamWordsTask(task);
  if (task.kind === "guess-word") presentExamGuessWordTask(task);
  if (task.kind === "what-word") presentExamWhatWordTask(task);
  if (task.kind === "schulte") presentExamSchulteTask(task);
  if (task.kind === "balda") presentExamBaldaTask(task);

  syncExamControls();
}

function presentExamMathTask(task) {
  clearExamInputError();
  examTaskEl.classList.remove("exam-balda-task", "guess-word-mask");
  examTaskEl.textContent = task.rounds[task.roundIndex].expression.replace("*", "×");
  examTaskEl.classList.remove("challenge-hint", "mono", "words");
  getExamAnswerField().focus();
}

async function presentExamNumberTask(task) {
  clearExamInputError();
  examTaskEl.classList.remove("exam-balda-task", "guess-word-mask");
  const revealToken = state.exam.revealToken;
  const index = task.roundIndex;
  examTaskEl.classList.remove("challenge-hint");
  examTaskEl.classList.add("mono");
  examTaskEl.textContent = task.values[index];
  syncExamControls();

  await sleep(task.showSeconds * 1000);
  if (!isCurrentExamReveal(task, revealToken)) return;
  state.exam.phase = "answering";
  examTaskEl.textContent = `Введи ${index + 1}-й ряд`;
  examTaskEl.classList.add("challenge-hint");
  examTaskEl.classList.remove("mono");
  getExamAnswerField().focus();
  syncExamControls();
}

async function presentExamWordsTask(task) {
  clearExamInputError();
  examTaskEl.classList.remove("exam-balda-task", "guess-word-mask");
  const revealToken = state.exam.revealToken;
  examTaskEl.classList.remove("challenge-hint", "mono");
  examTaskEl.classList.add("words");
  syncExamControls();

  if (task.showAll) {
    examTaskEl.textContent = task.words.join(" • ");
    await sleep(task.words.length * task.showSeconds * 1000);
  } else for (let index = 0; index < task.words.length; index += 1) {
    if (!isCurrentExamReveal(task, revealToken)) return;
    examTaskEl.textContent = task.words.slice(0, index + 1).join(" • ");
    await sleep(task.showSeconds * 1000);
  }

  if (!isCurrentExamReveal(task, revealToken)) return;
  state.exam.phase = "answering";
  examTaskEl.textContent = "Показ завершен";
  examTaskEl.classList.remove("words");
  examTaskEl.classList.add("challenge-hint");
  getExamAnswerField().focus();
  syncExamControls();
}

function presentExamGuessWordTask(task) {
  clearExamInputError();
  const word = task.words[task.roundIndex] || "";
  examTaskEl.classList.remove("exam-balda-task", "challenge-hint", "mono", "guess-word-mask");
  examTaskEl.classList.add("guess-word-mask");
  examTaskEl.innerHTML = `<span class="exam-guess-word-value">${escapeHtml(word)}</span>`;
  examTaskEl.style.setProperty("--guess-word-hidden", `${task.hiddenPercent}%`);
  examTaskEl.dataset.examExpected = word;
  state.exam.phase = "answering";
  getExamAnswerField().focus();
  syncExamControls();
}

function presentExamWhatWordTask(task) {
  clearExamInputError();
  const word = task.words[task.roundIndex] || "";
  examTaskEl.classList.remove("exam-balda-task", "challenge-hint", "mono", "guess-word-mask");
  examTaskEl.classList.add("words");
  examTaskEl.textContent = consonantsOnly(word);
  examTaskEl.dataset.examExpected = word;
  state.exam.phase = "answering";
  getExamAnswerField().focus();
  syncExamControls();
}

function presentExamBaldaTask(task) {
  clearExamInputError();
  examTaskEl.classList.add("exam-balda-task");
  examTaskEl.classList.remove("challenge-hint", "mono", "words");
  examTaskEl.innerHTML = `
    <p class="exam-balda-start-word">Начальное слово — ${escapeHtml(task.chain[0])}</p>
    <div class="balda-ladder exam-balda-ladder"></div>
    <p class="field-validation exam-balda-validation" aria-live="polite"></p>
  `;
  renderExamBaldaLadder(task);
}

function renderExamBaldaLadder(task) {
  const ladder = examTaskEl.querySelector(".exam-balda-ladder");
  if (!ladder) return;
  ladder.innerHTML = task.chain.slice(1).map((word, rowIndex) => {
    const index = rowIndex + 1;
    const completed = index <= task.stepIndex;
    const current = index === task.stepIndex + 1;
    return `
      <div class="balda-row ${completed ? "is-complete" : ""} ${current ? "is-current" : ""}">
        <span class="balda-row-index">${index}</span>
        <input
          class="balda-word-input exam-balda-word-input"
          data-exam-balda-step="${index}"
          type="text"
          maxlength="${word.length}"
          autocomplete="off"
          spellcheck="false"
          placeholder="Введи слово"
          value="${completed ? escapeHtml(task.answers[rowIndex]?.actual || word) : ""}"
          ${current ? "" : "disabled"}
          aria-label="Слово для шага ${index}"
        />
      </div>`;
  }).join("");
  ladder.querySelector(`[data-exam-balda-step="${task.stepIndex + 1}"]`)?.focus();
}

function showExamBaldaError(message, input) {
  const validation = examTaskEl.querySelector(".exam-balda-validation");
  if (validation) validation.textContent = message;
  if (input) {
    input.classList.add("is-invalid");
    input.focus();
  }
}

function validateExamTextInput(kind, value) {
  if (!value) return { valid: false, message: "Введи ответ в поле ввода" };
  if (kind === "math" || kind === "numbers") {
    if (!/^\d+$/.test(value)) return { valid: false, message: "Используй только цифры от 0 до 9" };
    if (kind === "numbers" && value.length > 6) {
      return { valid: false, message: "Можно ввести максимум 6 цифр" };
    }
    return { valid: true, message: "" };
  }
  if (kind === "words") {
    const words = normalizeWords(value);
    return words.length && /^[а-яё\s,;'-]+$/i.test(value)
      ? { valid: true, message: "" }
      : { valid: false, message: "Используй только русские слова, разделяя их пробелом, запятой или новой строкой" };
  }
  return { valid: true, message: "" };
}

function showExamInputError(message) {
  examFeedback.textContent = message;
  examFeedback.className = "feedback bad";
  const answerField = getExamAnswerField();
  answerField.classList.add("is-invalid");
  answerField.focus();
}

function clearExamInputError() {
  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  examAnswer.classList.remove("is-invalid");
  examWordsAnswer.classList.remove("is-invalid");
}

function presentExamSchulteTask(task) {
  state.exam.phase = "interacting";
  examTaskEl.classList.remove("challenge-hint", "mono", "words", "exam-balda-task");
  examTaskEl.innerHTML = "";

  const next = document.createElement("div");
  next.className = "exam-schulte-next";
  next.textContent = `Следующий символ: ${formatExamSchulteValue(task.nextValue, task.useLetters, task.symbolMode)}`;
  examTaskEl.appendChild(next);

  const board = document.createElement("div");
  board.className = "schulte-board exam-schulte-board";
  board.dataset.size = String(task.size);
  board.setAttribute("role", "grid");
  board.setAttribute("aria-label", `Экзаменационная таблица Шульте ${task.size} на ${task.size}`);

  task.values.forEach((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "schulte-cell";
    button.dataset.value = String(value);
    button.textContent = formatExamSchulteValue(value, task.useLetters, task.symbolMode);
    button.addEventListener("click", () => handleExamSchulteClick(button, task));
    board.appendChild(button);
  });

  examTaskEl.appendChild(board);
  syncExamControls();
}

function handleExamSchulteClick(button, task) {
  if (!state.exam.active || state.exam.currentTask !== task || state.exam.phase !== "interacting") return;
  const value = Number(button.dataset.value);
  if (value !== task.nextValue) {
    task.errors += 1;
    button.classList.remove("is-wrong");
    void button.offsetWidth;
    button.classList.add("is-wrong");
    window.setTimeout(() => button.classList.remove("is-wrong"), 260);
    return;
  }

  button.disabled = true;
  button.classList.add("is-found");
  task.nextValue += 1;
  const next = examTaskEl.querySelector(".exam-schulte-next");
  if (next) next.textContent = task.nextValue <= task.size * task.size
    ? `Следующий символ: ${formatExamSchulteValue(task.nextValue, task.useLetters, task.symbolMode)}`
    : "Таблица пройдена";
  if (task.nextValue <= task.size * task.size) return;
  completeExamSchulteTask(task);
}

async function completeExamSchulteTask(task) {
  if (!state.exam.active || state.exam.currentTask !== task) return;
  const correct = task.errors === 0;
  const completionText = correct
    ? "Таблица пройдена без ошибок"
    : `Таблица пройдена с ${task.errors} ${formatSchulteErrorWord(task.errors)}`;
  state.exam.results.push({
    index: state.exam.results.length + 1,
    kind: task.kind,
    prompt: getExamTaskPrompt(task),
    expected: "Таблица пройдена без ошибок",
    actual: completionText,
    correct,
    errors: task.errors,
    reviewRows: [{ index: 1, expected: "Таблица пройдена без ошибок", actual: completionText, correct }],
  });
  if (correct) state.exam.correctCount += 1;
  state.exam.phase = "transition";
  updateExamStats();
  runNextExamTask();
}

function skipExamTask() {
  if (!state.exam.active || !state.exam.currentTask || state.exam.phase === "transition") return;
  state.exam.revealToken += 1;
  const skippedTask = state.exam.currentTask;
  if (!skippedTask) return;
  const reviewRows = getSkippedExamReviewRows(skippedTask);
  state.exam.results.push({
    index: state.exam.results.length + 1,
    kind: skippedTask.kind,
    prompt: getExamTaskPrompt(skippedTask),
    expected: reviewRows[0]?.expected || "",
    actual: "пропуск",
    correct: false,
    skipped: true,
    reviewRows,
  });
  state.exam.currentTask = null;
  state.exam.phase = "transition";
  examForm.reset();
  runNextExamTask();
}

function skipExamRound() {
  if (!state.exam.active || !state.exam.currentTask || state.exam.phase === "transition") return;
  const task = state.exam.currentTask;
  if (!["math", "numbers", "guess-word", "what-word"].includes(task.kind)) return;
  state.exam.revealToken += 1;
  skipExamCurrentRound(task);
}

function skipExamCurrentRound(task) {
  const roundIndex = task.roundIndex;
  let answer = { actual: "пропуск", correct: false };

  if (task.kind === "math") {
    const round = task.rounds[roundIndex];
    answer = {
      ...answer,
      expression: round.expression.replace("*", "×"),
      expected: String(round.answer),
    };
  } else if (task.kind === "numbers") {
    answer = { ...answer, expected: task.values[roundIndex] };
  } else {
    answer = { ...answer, expected: task.words[roundIndex] || "" };
  }
  task.answers.push(answer);

  const totalRounds = task.kind === "math"
    ? task.rounds.length
    : task.kind === "numbers"
      ? task.values.length
      : task.words.length;

  if (roundIndex >= totalRounds - 1) {
    finishExamRoundTask(task);
    return;
  }

  task.roundIndex += 1;
  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  examForm.reset();
  state.exam.phase = task.kind === "numbers" ? "showing" : "answering";
  if (task.kind === "math") presentExamMathTask(task);
  if (task.kind === "numbers") presentExamNumberTask(task);
  if (task.kind === "guess-word") presentExamGuessWordTask(task);
  if (task.kind === "what-word") presentExamWhatWordTask(task);
  updateExamStats();
  syncExamControls();
}

function getSkippedExamReviewRows(task) {
  const skipped = (expected, index, extra = {}) => ({
    index: index + 1,
    expected,
    actual: "пропуск",
    correct: false,
    ...extra,
  });

  if (task.kind === "math") {
    return task.rounds.map((round, index) => skipped(String(round.answer), index, {
      expression: round.expression.replace("*", "×"),
    }));
  }
  if (task.kind === "numbers") return task.values.map((value, index) => skipped(value, index));
  if (["words", "guess-word", "what-word"].includes(task.kind)) {
    return task.words.map((word, index) => skipped(word, index));
  }
  if (task.kind === "balda") return task.chain.slice(1).map((word, index) => skipped(word, index));
  if (task.kind === "schulte") return [{ index: 1, expected: "Таблица пройдена", actual: "пропуск", correct: false }];
  return [{ index: 1, expected: "—", actual: "пропуск", correct: false }];
}

function isCurrentExamReveal(task, revealToken) {
  return state.exam.active
    && state.exam.currentTask === task
    && state.exam.revealToken === revealToken;
}

function formatExamSchulteValue(value, useLetters, symbolMode = useLetters ? "mixed" : "numbers") {
  if (!useLetters) return String(value);
  const russianAlphabet = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ";
  if (symbolMode === "letters") return russianAlphabet[value - 1] || String(value);
  if (value % 2 === 1) return String(Math.ceil(value / 2));
  return russianAlphabet[value / 2 - 1] || String(value);
}

function examArraysEqual(left, right) {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function getExamTaskPrompt(task) {
  if (task.kind === "math") return `${task.rounds.length} примера`;
  if (task.kind === "numbers") return `${task.values.length} ряда`;
  if (task.kind === "words") return `${task.words.length} слов`;
  if (task.kind === "schulte") return `${task.size} × ${task.size}${task.useLetters ? ", числа и буквы" : ""}`;
  if (task.kind === "balda") return `Начальное слово: ${task.chain[0]}`;
  return "Упражнение";
}

function startExamTimer() {
  state.exam.startedAt = Date.now();
  examTimerEl.textContent = "Таймер: 0.0с";
  if (state.exam.timerId) clearInterval(state.exam.timerId);
  state.exam.timerId = setInterval(() => {
    if (!state.exam.startedAt) return;
    const elapsedSec = (Date.now() - state.exam.startedAt) / 1000;
    examTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  }, 100);
}

function stopExamTimer() {
  if (state.exam.timerId) {
    clearInterval(state.exam.timerId);
    state.exam.timerId = null;
  }
  if (!state.exam.startedAt) return 0;
  const elapsedSec = (Date.now() - state.exam.startedAt) / 1000;
  state.exam.startedAt = null;
  examTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  return elapsedSec;
}

function finishExam() {
  const tookSec = stopExamTimer();
  const totalTasks = state.exam.results.length;
  const modeLabels = {
    math: "Счет в уме",
    numbers: "Числовой ряд",
    words: "Запоминание слов",
    "guess-word": "Угадай слово",
    "what-word": "Что за слово?",
    schulte: "Таблицы Шульте",
    balda: "Балда",
  };
  const isPassed = totalTasks === state.exam.queue.length && state.exam.correctCount === totalTasks;
  const modeSummary = state.exam.results
    .map((result) => {
      const rowClass = result.skipped ? "is-skipped" : result.correct ? "is-ok" : "is-bad";
      return `<div class="exam-summary-row ${rowClass}"><span>${modeLabels[result.kind] || "Упражнение"}</span><strong>${getExamSummaryStatus(result)}</strong></div>`;
    })
    .join("");

  const difficulty = examDifficultyEl.value;
  state.progress.exam.bestTimeByDifficulty ||= {};
  const levelBest = state.progress.exam.bestTimeByDifficulty[difficulty] ?? Number.POSITIVE_INFINITY;
  state.progress.exam.bestTimeByDifficulty[difficulty] = Math.min(levelBest, tookSec);
  const prevBest = state.progress.exam.bestTimeSec ?? Number.POSITIVE_INFINITY;
  state.progress.exam.bestTimeSec = Math.min(prevBest, tookSec);
  if (isPassed) {
    state.progress.exam.levels = { ...(state.progress.exam.levels || {}), [difficulty]: true };
  }
  persist();
  syncExamLevelOptions();
  updateExamBestTime();

  state.exam.active = false;
  state.exam.currentTask = null;
  state.exam.phase = "done";
  examStartBtn.textContent = "Начать заново";
  examPanelEl.insertBefore(examActionControlsEl, examStopBtn);
  examForm.classList.remove("is-balda-task");
  setExamStage("done");
  examTaskEl.textContent = "Экзамен завершен";
  examTaskEl.classList.add("challenge-hint");
  examTaskEl.classList.remove("mono");
  examSummaryEl.innerHTML = `
    <div class="exam-summary-status ${isPassed ? "is-passed" : "is-failed"}">${isPassed ? "Экзамен сдан" : "Экзамен не сдан"}</div>
    <div class="exam-summary-overview"><span>Итог экзамена</span><strong>${state.exam.correctCount}/${totalTasks}</strong></div>
    <div class="exam-summary-grid">${modeSummary}</div>
  `;
  examSummaryEl.hidden = false;
  renderExamReview(state.exam.results);
  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  updateExamStats();
  syncExamControls();
}

function stopExamExercise(options = {}) {
  const { silent = false } = options;
  const hadActive = state.exam.active || Boolean(state.exam.startedAt);
  state.exam.revealToken += 1;
  stopExamTimer();
  state.exam.active = false;
  state.exam.queue = [];
  state.exam.currentIndex = -1;
  state.exam.currentTask = null;
  state.exam.phase = "idle";
  examStartBtn.textContent = "Начать экзамен";
  examPanelEl.insertBefore(examActionControlsEl, examCurrentExerciseEl);
  setExamStage("idle");
  state.exam.correctCount = 0;
  state.exam.results = [];
  examForm.reset();
  examForm.classList.remove("is-balda-task");
  examSummaryEl.hidden = true;
  examSummaryEl.innerHTML = "";
  examReviewEl.hidden = true;
  examReviewEl.innerHTML = "";
  examFeedback.textContent = "";
  examFeedback.className = "feedback";
  setExamTaskPlaceholder("Нажми «Начать экзамен»");
  if (hadActive && !silent) {
    examFeedback.textContent = "Экзамен остановлен.";
    examFeedback.className = "feedback";
  }
  updateExamStats();
  syncExamControls();
}

function updateExamStats() {
  const defaultTotal = 7;
  const totalTasks = state.exam.queue.length || defaultTotal;
  const currentTaskNumber = state.exam.currentTask
    ? state.exam.currentIndex + 1
    : state.exam.phase === "done"
      ? totalTasks
      : 0;
  const modeLabels = {
    math: "Счёт в уме",
    numbers: "Числовой ряд",
    words: "Запоминание слов",
    "guess-word": "Угадай слово",
    "what-word": "Что за слово?",
    schulte: "Таблицы Шульте",
    balda: "Балда",
  };
  const modeLabel = modeLabels[state.exam.currentTask?.kind] || "Упражнение";
  examCurrentExerciseEl.innerHTML = state.exam.currentTask
    ? `<span>Упражнение ${currentTaskNumber} из ${totalTasks} — ${modeLabel}</span>`
    : "";
  examProgressEl.hidden = !["math", "numbers"].includes(state.exam.currentTask?.kind);
  if (state.exam.currentTask?.kind === "math") {
    examProgressEl.textContent = `Пример: ${state.exam.currentTask.roundIndex + 1}/${state.exam.currentTask.rounds.length}`;
    return;
  }
  if (state.exam.currentTask?.kind === "numbers") {
    examProgressEl.textContent = `Ряд: ${state.exam.currentTask.roundIndex + 1}/${state.exam.currentTask.values.length}`;
    return;
  }
  if (state.exam.currentTask?.kind === "guess-word" || state.exam.currentTask?.kind === "what-word") {
    examProgressEl.hidden = false;
    const progressLabel = "Слово";
    examProgressEl.textContent = `${progressLabel}: ${state.exam.currentTask.roundIndex + 1}/${state.exam.currentTask.words.length}`;
    return;
  }
  const mathRound = state.exam.currentTask?.kind === "math"
    ? ` (пример ${state.exam.currentTask.roundIndex + 1}/${state.exam.currentTask.rounds.length})`
    : state.exam.currentTask?.kind === "numbers"
      ? ` (ряд ${state.exam.currentTask.roundIndex + 1}/${state.exam.currentTask.values.length})`
      : "";
  examProgressEl.textContent = `Упражнение №${currentTaskNumber}/${totalTasks} — ${modeLabel}${mathRound}`;
}

function syncExamControls() {
  examResultMetricsEl.hidden = true;
  const readyForAnswer =
    state.exam.active
    && state.exam.phase === "answering"
    && Boolean(state.exam.currentTask);
  examStartBtn.disabled = state.exam.active;
  examDifficultyEl.disabled = state.exam.active;
  const taskKind = state.exam.currentTask?.kind;
  const isWordsTask = taskKind === "words";
  const canSkipRound = ["math", "numbers", "guess-word", "what-word"].includes(taskKind);
  examSubmitBtn.textContent = taskKind === "balda" ? "Проверить" : "Дальше";
  examSkipRoundBtn.hidden = !canSkipRound;
  examSkipRoundBtn.textContent = "Пропустить";
  examSkipBtn.textContent = canSkipRound ? "Пропустить упражнение" : "Пропустить";
  examWordShowAllWrapEl.hidden = !isWordsTask;
  examWordShowAllEl.disabled = !state.exam.active || !isWordsTask || state.exam.phase !== "showing";
  const baldaInput = examTaskEl.querySelector(".exam-balda-word-input:not(:disabled)");
  const hasAnswer = taskKind === "balda" ? Boolean(baldaInput?.value.trim()) : Boolean(getExamAnswerField().value.trim());
  examSubmitBtn.disabled = !readyForAnswer || !hasAnswer;
  examSkipBtn.disabled = !state.exam.active
    || !state.exam.currentTask
    || state.exam.phase === "transition";
  examSkipRoundBtn.disabled = !state.exam.active
    || !canSkipRound
    || state.exam.phase === "transition";
  examStopBtn.disabled = !state.exam.active && !state.exam.startedAt;
  examAnswer.hidden = isWordsTask;
  examWordsAnswer.hidden = !isWordsTask;
  examAnswer.disabled = !readyForAnswer || isWordsTask;
  examWordsAnswer.disabled = !readyForAnswer || !isWordsTask;
  examAnswer.inputMode = ["math", "numbers"].includes(taskKind) ? "numeric" : "text";
  if (taskKind === "numbers") examAnswer.maxLength = 6;
  else examAnswer.removeAttribute("maxlength");
  examAnswer.placeholder = taskKind === "numbers"
    ? "Введи ряд"
    : taskKind === "words"
      ? "Введи слова по порядку через пробел или с новой строки"
      : "Введи ответ";
}

function setExamTaskPlaceholder(text) {
  examTaskEl.textContent = text;
  examTaskEl.classList.add("challenge-hint");
  examTaskEl.classList.remove("mono", "words", "exam-balda-task", "guess-word-mask");
}

function updateExamBestTime() {
  const best = state.progress.exam.bestTimeByDifficulty?.[examDifficultyEl.value] ?? null;
  examBestTimeEl.textContent = Number.isFinite(best)
    ? `Рекорд: ${best.toFixed(1)}с`
    : "Рекорд: --";
}

function renderExamReview(results) {
  const modeLabels = {
    math: "Счет в уме",
    numbers: "Числовой ряд",
    words: "Запоминание слов",
    "guess-word": "Угадай слово",
    "what-word": "Что за слово?",
    schulte: "Таблицы Шульте",
    balda: "Балда",
  };
  const sections = results.map((result) => renderExamExerciseReview(result, modeLabels[result.kind] || "Упражнение"));

  examReviewEl.innerHTML = `<div class="exam-review-grid">${sections.join("")}</div>`;
  examReviewEl.hidden = false;
}

function renderExamExerciseReview(result, label) {
  const rows = result.reviewRows?.length
    ? result.reviewRows
    : [{ index: 1, expected: result.expected || "—", actual: result.actual || "пропуск", correct: result.correct }];
  const correctCount = rows.filter((row) => row.correct).length;
  const total = rows.length;
  const feedbackClass = result.skipped ? "skipped" : result.correct ? "ok" : "bad";
  const statusText = result.skipped ? "пропуск упражнения" : result.correct ? "Верно!" : "Неверно";
  const resultLabel = result.skipped ? "" : getExamReviewResultLabel(result, correctCount, total);

  return `
    <section class="math-result exam-exercise-result" aria-label="Разбор: ${escapeHtml(label)}">
      <h3>${escapeHtml(label)}</h3>
      <div class="math-result-card">
        <p class="feedback ${feedbackClass}">
          <span class="math-result-title">${statusText}</span>
          ${resultLabel ? `<span class="math-result-answer">${escapeHtml(resultLabel)}</span>` : ""}
        </p>
      </div>
      ${result.skipped ? "" : renderExamReviewRows(result.kind, rows)}
    </section>
  `;
}

function getExamReviewResultLabel(result, correctCount, total) {
  const { kind } = result;
  if (kind === "schulte") return result.correct
    ? "Таблица пройдена без ошибок"
    : `Таблица пройдена с ${result.errors || 0} ${formatSchulteErrorWord(result.errors || 0)}`;
  if (kind === "numbers") return `Правильных рядов: ${correctCount}/${total}`;
  if (kind === "guess-word") return `Угадано слов: ${correctCount}/${total}`;
  if (kind === "balda") return `Угаданных слов: ${correctCount}/${total}`;
  return `Правильных ${kind === "math" ? "ответов" : "слов"}: ${correctCount}/${total}`;
}

function getExamSummaryStatus(result) {
  if (result.skipped) return "пропуск";
  const rows = result.reviewRows || [];
  if (rows.length > 1) return `${rows.filter((row) => row.correct).length}/${rows.length}`;
  return result.correct ? "Верно" : "Неверно";
}

function renderExamReviewRows(kind, rows) {
  if (kind === "schulte") return "";
  if (kind === "numbers") {
    return `<div class="num-review"><div class="num-review-head"><strong>Разбор упражнения</strong></div><div class="num-review-grid">${rows.map((row) => `
      <div class="num-review-row ${row.correct ? "is-ok" : "is-bad"}">
        <div class="num-review-index">${row.index}</div>
        <div class="num-review-columns">
          <div class="num-review-col"><span class="num-review-label">Правильный ответ</span><span class="num-chip expected">${escapeHtml(row.expected)}</span></div>
          <div class="num-review-col"><span class="num-review-label">Твой ответ</span><span class="num-chip actual ${row.correct ? "ok" : "bad"}">${escapeHtml(row.actual || "пропуск")}</span></div>
        </div>
      </div>`).join("")}</div></div>`;
  }

  const isWordReview = ["words", "guess-word", "what-word", "balda"].includes(kind);
  return `<div class="word-review"><div class="word-review-head"><strong>Разбор упражнения</strong></div><div class="word-review-grid">${rows.map((row) => {
    const expected = kind === "math" ? `${row.expression || ""} = ${row.expected}` : row.expected;
    const actual = isWordReview ? formatReviewAnswer(row.actual) : (row.actual || "пропуск");
    const long = isWordReview && isLongReviewWord(row.expected, row.actual) ? " word-review-long" : "";
    return `<div class="word-review-row ${row.correct ? "is-ok" : "is-bad"}${long}">
      <div class="word-review-index">${row.index}</div>
      <div class="word-review-columns">
        <div class="word-review-col"><span class="word-review-label">Правильный ответ</span><span class="word-chip expected${isWordReview ? " word-chip--word" : ""}">${escapeHtml(expected)}</span></div>
        <div class="word-review-col"><span class="word-review-label">Твой ответ</span><span class="word-chip actual ${row.correct ? "ok" : "bad"}">${escapeHtml(actual)}</span></div>
      </div>
    </div>`;
  }).join("")}</div></div>`;
}



const memoryCardForm = document.getElementById("memory-card-form");
const memoryImageInput = document.getElementById("memory-image-input");
const memoryNumberInput = document.getElementById("memory-number-input");
const memoryText1Input = document.getElementById("memory-text1-input");
const memoryText2Input = document.getElementById("memory-text2-input");
const memoryText3Input = document.getElementById("memory-text3-input");
const memorySubmitBtn = document.getElementById("memory-submit-btn");
const memoryClearAllBtn = document.getElementById("memory-clear-all-btn");
const memoryEditBanner = document.getElementById("memory-edit-banner");
const memoryCancelEditBtn = document.getElementById("memory-cancel-edit");
const memoryCardCountEl = document.getElementById("memory-card-count");
const memoryCardGrid = document.getElementById("memory-card-grid");
const memoryEmptyState = document.getElementById("memory-empty-state");
const memoryCardFilter = document.getElementById("memory-card-filter");
const memoryCardTemplate = document.getElementById("memory-card-template");
const memoryAnswerTemplate = document.getElementById("memory-answer-template");
const memoryRowCountSelect = document.getElementById("memory-row-count-select");
const memoryTrainerProgress = document.getElementById("memory-trainer-progress");
const memoryRandomRows = document.getElementById("memory-random-rows");
const memoryRandomBtn = document.getElementById("memory-random-btn");
const memoryNextRowBtn = document.getElementById("memory-next-row-btn");
const memoryToggleAnswerBtn = document.getElementById("memory-toggle-answer-btn");
const memoryCheckInput = document.getElementById("memory-check-input");
const memoryCheckBtn = document.getElementById("memory-check-btn");
const memoryShowAssociationsBtn = document.getElementById("memory-show-associations-btn");
const memoryRestartBtn = document.getElementById("memory-restart-btn");
const memoryCheckResult = document.getElementById("memory-check-result");
const memoryAnswerCards = document.getElementById("memory-answer-cards");

const memoryState = {
  cards: loadMemoryCards(),
  filterNumber: "all",
  currentCards: [],
  editingCardId: null,
  currentRowIndex: 0,
  currentRowCount: Number(memoryRowCountSelect.value) || 1,
  isChecking: false,
  resultRecorded: false,
};

memoryNumberInput.addEventListener("input", () => {
  memoryNumberInput.value = memoryNumberInput.value.replace(/\D/g, "").slice(0, 2);
});

memoryCardForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const file = memoryImageInput.files?.[0];
  if (!file && !memoryState.editingCardId) {
    window.alert("Добавьте фото для новой ассоциации.");
    return;
  }

  const imageDataUrl = file ? await fileToDataUrl(file) : null;
  const baseCard = memoryState.editingCardId
    ? memoryState.cards.find((card) => card.id === memoryState.editingCardId)
    : null;

  const card = {
    id: memoryState.editingCardId ?? crypto.randomUUID(),
    number: memoryNumberInput.value.trim().padStart(2, "0"),
    texts: [
      memoryText1Input.value.trim(),
      memoryText2Input.value.trim(),
      memoryText3Input.value.trim(),
    ],
    image: imageDataUrl ?? baseCard?.image ?? "",
    createdAt: baseCard?.createdAt ?? Date.now(),
  };

  if (card.number.length !== 2) {
    window.alert("Введите двузначное число.");
    return;
  }

  if (card.texts.some((text) => !text)) {
    window.alert("Заполните персонажа, действие и предмет.");
    return;
  }

  if (memoryState.editingCardId) {
    memoryState.cards = memoryState.cards.map((savedCard) => (
      savedCard.id === memoryState.editingCardId ? card : savedCard
    ));
  } else {
    memoryState.cards.unshift(card);
  }

  memoryExitEditMode();
  saveMemoryCards();
  memoryCardForm.reset();
  memoryRender();
});

memoryCancelEditBtn.addEventListener("click", () => {
  memoryExitEditMode();
  memoryCardForm.reset();
});

memoryClearAllBtn.addEventListener("click", () => {
  if (!memoryState.cards.length) return;
  if (!window.confirm("Удалить все ассоциации?")) return;

  memoryState.cards = [];
  memoryState.currentCards = [];
  memoryState.currentRowIndex = 0;
  memoryExitEditMode();
  memoryCardForm.reset();
  memoryResetTrainerState();
  saveMemoryCards();
  memoryRender();
});

memoryRandomBtn.addEventListener("click", () => {
  if (!memoryState.cards.length) {
    window.alert("Сначала добавьте хотя бы одну ассоциацию.");
    return;
  }

  memoryState.currentRowCount = Number(memoryRowCountSelect.value) || 1;
  memoryState.currentCards = memoryGetRandomCards(memoryState.currentRowCount * 3);
  memoryState.currentRowIndex = 0;
  memoryRenderRandomNumbers();
  memoryResetTrainerState();
});

memoryNextRowBtn.addEventListener("click", () => {
  if (!memoryState.currentCards.length) {
    window.alert("Сначала нажмите «Начать запоминание».");
    return;
  }

  const totalRows = Math.ceil(memoryState.currentCards.length / 3);
  if (memoryState.currentRowIndex >= totalRows - 1) return;

  memoryState.currentRowIndex += 1;
  memoryRenderRandomNumbers();
  memoryResetTrainerState();
});

memoryToggleAnswerBtn.addEventListener("click", () => {
  if (!memoryState.currentCards.length) {
    window.alert("Сначала нажмите «Начать запоминание».");
    return;
  }

  if (!memoryState.isChecking) {
    memoryState.isChecking = true;
    memoryRandomRows.classList.add("hidden");
    memoryTrainerProgress.classList.add("hidden");
    memoryNextRowBtn.classList.add("hidden");
    memoryToggleAnswerBtn.textContent = "Показать числа";
  } else {
    memoryState.isChecking = false;
    memoryRandomRows.classList.remove("hidden");
    memoryTrainerProgress.classList.remove("hidden");
    memoryRenderRandomNumbers();
    memoryToggleAnswerBtn.textContent = "Готов";
  }
});

memoryCheckBtn.addEventListener("click", () => {
  if (!memoryState.currentCards.length) {
    window.alert("Сначала нажмите «Начать запоминание».");
    return;
  }

  const userValues = memoryNormalizeNumbers(memoryCheckInput.value);
  if (!userValues.length) {
    window.alert("Введите числа для проверки.");
    return;
  }

  const expectedValues = memoryState.currentCards.map((card) => card.number);
  const matchedCount = expectedValues.filter((value, index) => value === userValues[index]).length;
  const isFullyCorrect =
    userValues.length === expectedValues.length &&
    matchedCount === expectedValues.length;

  memoryCheckResult.hidden = false;
  memoryCheckResult.className = `memory-check-result ${isFullyCorrect ? "success" : "error"}`;
  memoryCheckResult.innerHTML = `
    <strong>${isFullyCorrect ? "Вы молодец, все верно!" : "Есть ошибки."}</strong>
    <div class="memory-check-summary">Вы правильно назвали ${matchedCount} ${memoryPluralizeDigits(matchedCount)} из ${expectedValues.length}.</div>
    <div class="memory-check-grid">${memoryRenderComparisonRows(userValues, expectedValues)}</div>
  `;
  if (!memoryState.resultRecorded) {
    memoryState.resultRecorded = true;
    applyModeResult("memory", isFullyCorrect, { count: expectedValues.length });
  }
});

memoryShowAssociationsBtn.addEventListener("click", () => {
  if (!memoryState.currentCards.length) {
    window.alert("Сначала нажмите «Начать запоминание».");
    return;
  }

  const isHidden = memoryAnswerCards.hidden;
  if (isHidden) {
    memoryShowAnswers(memoryState.currentCards);
  } else {
    memoryAnswerCards.hidden = true;
    memoryAnswerCards.innerHTML = "";
    memoryShowAssociationsBtn.textContent = "Показать ассоциации";
  }
});

memoryRestartBtn.addEventListener("click", () => {
  memoryState.currentCards = [];
  memoryState.currentRowIndex = 0;
  memoryState.currentRowCount = Number(memoryRowCountSelect.value) || 1;
  memoryRenderRandomNumbers();
  memoryResetTrainerState();
});

memoryRowCountSelect.addEventListener("change", () => {
  memoryState.currentCards = [];
  memoryState.currentRowIndex = 0;
  memoryState.currentRowCount = Number(memoryRowCountSelect.value) || 1;
  memoryRenderRandomNumbers();
  memoryResetTrainerState();
});

memoryCardFilter.addEventListener("change", () => {
  memoryState.filterNumber = memoryCardFilter.value;
  memoryRenderGrid();
});

function memoryRender() {
  memoryRenderStats();
  memoryRenderFilter();
  memoryRenderGrid();
  memoryRenderRandomNumbers();
}

function memoryRenderStats() {
  memoryCardCountEl.textContent = String(memoryState.cards.length);
}

function memoryRenderGrid() {
  memoryCardGrid.innerHTML = "";
  const filteredCards = memoryGetFilteredCards();
  memoryEmptyState.hidden = filteredCards.length > 0;
  if (!filteredCards.length) {
    memoryEmptyState.textContent = memoryState.cards.length
      ? "По выбранному числу карточки не найдены."
      : "Пока нет ассоциаций. Добавь первую карточку и сразу можно будет тренироваться.";
    return;
  }

  filteredCards.forEach((card) => {
    const cardNode = memoryCardTemplate.content.firstElementChild.cloneNode(true);
    cardNode.querySelector(".memory-card-image").src = card.image;
    cardNode.querySelector(".memory-card-number").textContent = `Число: ${card.number}`;

    const textsNode = cardNode.querySelector(".memory-card-texts");
    card.texts.forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      textsNode.appendChild(item);
    });

    cardNode.querySelector(".memory-edit-btn").addEventListener("click", () => {
      memoryStartEdit(card);
    });

    memoryCardGrid.appendChild(cardNode);
  });
}

function memoryRenderFilter() {
  const uniqueNumbers = [...new Set(memoryState.cards.map((card) => card.number))].sort();
  const selected = uniqueNumbers.includes(memoryState.filterNumber) ? memoryState.filterNumber : "all";
  memoryState.filterNumber = selected;
  memoryCardFilter.innerHTML = `
    <option value="all">Все</option>
    ${uniqueNumbers.map((number) => `<option value="${number}">${number}</option>`).join("")}
  `;
  memoryCardFilter.value = selected;
}

function memoryGetFilteredCards() {
  if (memoryState.filterNumber === "all") return memoryState.cards;
  return memoryState.cards.filter((card) => card.number === memoryState.filterNumber);
}

function memoryShowAnswers(selectedCards) {
  memoryAnswerCards.innerHTML = "";

  const uniqueCards = Array.from(new Map(selectedCards.map((card) => [card.id, card])).values());
  uniqueCards.forEach((card) => {
    const answerNode = memoryAnswerTemplate.content.firstElementChild.cloneNode(true);
    answerNode.querySelector(".memory-answer-image").src = card.image;
    answerNode.querySelector(".memory-answer-number").textContent = `Число: ${card.number}`;

    const textsNode = answerNode.querySelector(".memory-answer-texts");
    card.texts.forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      textsNode.appendChild(item);
    });

    memoryAnswerCards.appendChild(answerNode);
  });

  memoryAnswerCards.hidden = false;
  memoryShowAssociationsBtn.textContent = "Скрыть ассоциации";
}

function memoryRenderRandomNumbers() {
  memoryRandomRows.innerHTML = "";
  const rowNode = document.createElement("div");
  rowNode.className = "memory-trainer-numbers";

  const rowCards = memoryGetCurrentRowCards(memoryState.currentCards);
  for (let columnIndex = 0; columnIndex < 3; columnIndex += 1) {
    const numberNode = document.createElement("div");
    numberNode.className = "memory-trainer-number";
    numberNode.textContent = rowCards[columnIndex]?.number ?? "—";
    rowNode.appendChild(numberNode);
  }

  memoryRandomRows.appendChild(rowNode);
  const totalRows = Math.max(
    1,
    memoryState.currentCards.length ? memoryState.currentRowCount : Number(memoryRowCountSelect.value) || 1,
  );
  memoryTrainerProgress.textContent = `Ряд ${Math.min(memoryState.currentRowIndex + 1, totalRows)} из ${totalRows}`;
  memoryNextRowBtn.classList.toggle("hidden", totalRows <= 1 || memoryState.isChecking);
  memoryNextRowBtn.disabled = memoryState.currentRowIndex >= totalRows - 1;
}

function memoryResetTrainerState() {
  memoryState.isChecking = false;
  memoryState.resultRecorded = false;
  memoryAnswerCards.hidden = true;
  memoryAnswerCards.innerHTML = "";
  memoryRandomRows.classList.remove("hidden");
  memoryTrainerProgress.classList.remove("hidden");
  memoryToggleAnswerBtn.textContent = "Готов";
  memoryShowAssociationsBtn.textContent = "Показать ассоциации";
  memoryCheckInput.value = "";
  memoryCheckResult.hidden = true;
  memoryCheckResult.className = "memory-check-result";
  memoryCheckResult.innerHTML = "";
  memoryRenderRandomNumbers();
}

function memoryStartEdit(card) {
  memoryState.editingCardId = card.id;
  memoryNumberInput.value = card.number;
  memoryText1Input.value = card.texts[0] ?? "";
  memoryText2Input.value = card.texts[1] ?? "";
  memoryText3Input.value = card.texts[2] ?? "";
  memoryImageInput.value = "";
  memoryEditBanner.hidden = false;
  memorySubmitBtn.textContent = "Сохранить ассоциацию";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function memoryExitEditMode() {
  memoryState.editingCardId = null;
  memoryEditBanner.hidden = true;
  memorySubmitBtn.textContent = "Добавить ассоциацию";
}

function memoryGetRandomCards(count) {
  const selectedCards = [];
  for (let index = 0; index < count; index += 1) {
    const randomIndex = Math.floor(Math.random() * memoryState.cards.length);
    selectedCards.push(memoryState.cards[randomIndex]);
  }
  return selectedCards;
}

function memoryNormalizeNumbers(value) {
  return value
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function memoryRenderComparisonRows(userValues, expectedValues) {
  const rows = [];
  for (let index = 0; index < expectedValues.length; index += 3) {
    const rowValues = expectedValues.slice(index, index + 3);
    if (!rowValues.length) continue;

    const cells = [];
    for (let offset = 0; offset < rowValues.length; offset += 1) {
      const currentIndex = index + offset;
      const expected = expectedValues[currentIndex];
      const actual = userValues[currentIndex] ?? "—";
      const isMatch = actual === expected;
      cells.push(isMatch
        ? `<span class="memory-check-cell ok">${actual}</span>`
        : `<span class="memory-check-cell bad"><span class="memory-wrong-value">${actual}</span><span class="memory-correct-value">${expected}</span></span>`);
    }

    rows.push(`<div class="memory-check-row">${cells.join("")}</div>`);
  }
  return rows.join("");
}

function memoryPluralizeDigits(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 14) return "цифр";
  if (mod10 === 1) return "цифру";
  if (mod10 >= 2 && mod10 <= 4) return "цифры";
  return "цифр";
}

function memoryGetCurrentRowCards(selectedCards) {
  const startIndex = memoryState.currentRowIndex * 3;
  return selectedCards.slice(startIndex, startIndex + 3);
}

function loadMemoryCards() {
  try {
    const current = JSON.parse(localStorage.getItem(MEMORY_CARDS_KEY) || "null");
    if (Array.isArray(current)) return normalizeMemoryCards(current);
  } catch {}

  const migrated = migrateLegacyMemoryCards();
  localStorage.setItem(MEMORY_CARDS_KEY, JSON.stringify(migrated));
  return migrated;
}

function saveMemoryCards() {
  localStorage.setItem(MEMORY_CARDS_KEY, JSON.stringify(memoryState.cards));
}

function migrateLegacyMemoryCards() {
  const merged = [];

  try {
    const profiles = JSON.parse(localStorage.getItem(LEGACY_MEMORY_PROFILES_KEY) || "null");
    if (profiles && typeof profiles === "object") {
      Object.values(profiles).forEach((profile) => {
        if (Array.isArray(profile)) {
          merged.push(...profile);
          return;
        }
        if (profile && Array.isArray(profile.cards)) {
          merged.push(...profile.cards);
        }
      });
    }
  } catch {}

  try {
    const legacyCards = JSON.parse(localStorage.getItem(LEGACY_MEMORY_CARDS_KEY) || "null");
    if (Array.isArray(legacyCards)) merged.push(...legacyCards);
  } catch {}

  const normalized = normalizeMemoryCards(merged);
  const unique = Array.from(new Map(normalized.map((card) => [card.id, card])).values());
  return unique.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function normalizeMemoryCards(cards) {
  return cards
    .filter((card) => card && typeof card === "object")
    .map((card) => ({
      id: String(card.id || crypto.randomUUID()),
      number: String(card.number || "").replace(/\D/g, "").slice(0, 2).padStart(2, "0"),
      texts: Array.isArray(card.texts) ? card.texts.slice(0, 3).map((text) => String(text || "").trim()) : [],
      image: String(card.image || ""),
      createdAt: Number(card.createdAt) || Date.now(),
    }))
    .filter((card) => card.number.length === 2 && card.texts.length === 3 && card.texts.every(Boolean) && card.image);
}

const wordLanguageEl = document.getElementById("word-language");
const wordLevelEl = document.getElementById("word-level");
const wordPreviewCountEl = document.getElementById("word-preview-count");
const wordPreviewTypeEl = document.getElementById("word-preview-type");
const wordPreviewDurationEl = document.getElementById("word-preview-duration");
const wordPreviewDurationLabelEl = document.getElementById("word-preview-duration-label");
const wordPreviewLanguageEl = document.getElementById("word-preview-language");
const wordPreviewExamplesEl = document.getElementById("word-preview-examples");
const wordShowAllEl = document.getElementById("word-show-all");
const wordTaskEl = document.getElementById("word-task");
const wordForm = document.getElementById("word-form");
const wordFeedback = document.getElementById("word-feedback");
const wordAnswer = document.getElementById("word-answer");
const wordAnswerValidationEl = document.getElementById("word-answer-validation");
const wordSubmitBtn = wordForm.querySelector('button[type="submit"]');
const wordReviewEl = document.getElementById("word-review");
const wordStartBtn = document.getElementById("word-start");
const wordAgainBtn = document.getElementById("word-again");
const wordReadyBtn = document.getElementById("word-ready");
const wordStopBtn = document.getElementById("word-stop");
const wordTimerEl = document.getElementById("word-timer");
const wordBestTimeEl = document.getElementById("word-best-time");
wordStartBtn.addEventListener("click", startWordRound);
wordAgainBtn.addEventListener("click", () => {
  if (!returnFromTrainingPlanExercise("words")) resetWordExercise();
});
wordReadyBtn.addEventListener("click", finishWordMemorizing);
wordStopBtn.addEventListener("click", stopWordExercise);
wordAnswer.addEventListener("input", () => {
  clearWordInputError();
  syncWordControls();
});
wordLevelEl.addEventListener("change", () => {
  updateWordDifficultyPreview();
  updateWordBestTime();
});
wordLanguageEl.addEventListener("change", updateWordDifficultyPreview);
wordShowAllEl.addEventListener("change", updateWordDifficultyPreview);

wordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state.words.running || !state.words.value.length) return;
  if (state.words.phase !== "recall") {
    wordFeedback.textContent = "Дождись окончания показа слов.";
    wordFeedback.className = "feedback bad";
    return;
  }

  const rawValue = wordAnswer.value.trim();
  const language = wordLanguageEl.value === "en" ? "en" : "ru";
  const allowedPattern = language === "en"
    ? /^[a-z\s,;'-]+$/i
    : /^[а-яё\s,;'-]+$/i;
  if (!rawValue) {
    return showWordInputError("Введи слова в поле ввода");
  }
  if (!allowedPattern.test(rawValue)) {
    return showWordInputError("Используй только слова и разделители: пробел, запятая или новая строка");
  }

  const inputWords = normalizeWords(wordAnswer.value);
  const expected = state.words.value.map(normalizeWordToken);
  let hitByPosition = 0;
  let correctlyRememberedWords = 0;
  for (let i = 0; i < expected.length; i += 1) {
    if (inputWords[i] === expected[i]) hitByPosition += 1;
  }
  const unmatchedInputs = [...inputWords];
  expected.forEach((word) => {
    const matchIndex = unmatchedInputs.indexOf(word);
    if (matchIndex !== -1) {
      correctlyRememberedWords += 1;
      unmatchedInputs.splice(matchIndex, 1);
    }
  });
  const perfect = hitByPosition === expected.length && inputWords.length === expected.length;
  const elapsedSec = stopWordTimer();
  const difficulty = getExerciseDifficulty("words");
  applyModeResult("words", perfect, { count: expected.length, timeSec: elapsedSec, difficulty });
  renderWordReview(inputWords, state.words.value);

  const bestTimeSec = getModeBestTime("words", difficulty);
  wordFeedback.innerHTML = `
    <span class="math-result-title">${perfect ? "Верно!" : "Неверно"}</span>
    <span class="math-result-answer">Верно запомненных слов: ${correctlyRememberedWords}/${expected.length}</span>
    <span class="math-result-answer">Верно запомненных последовательно слов: ${hitByPosition}/${expected.length}</span>
    ${perfect ? `<span class="math-result-details">
      <span class="math-result-stat math-result-time"><span>Время</span><strong>${formatSeconds(elapsedSec)}</strong></span>
      <span class="math-result-stat math-result-record"><span>Рекорд</span><strong>${formatSeconds(bestTimeSec)}</strong></span>
    </span>` : ""}
  `;
  wordFeedback.className = `feedback ${perfect ? "ok" : "bad"}`;
  clearWordRevealTimer();
  state.words.running = false;
  state.words.phase = "idle";
  state.words.value = [];
  state.words.revealedCount = 0;
  setWordTaskPlaceholder();
  wordForm.reset();
  clearWordInputError();
  setWordStage("result");
  updateTrainingPlanResultAction("words", wordAgainBtn);
  syncWordControls();
});

function showWordInputError(message) {
  wordAnswerValidationEl.textContent = message;
  wordAnswer.setAttribute("aria-invalid", "true");
  wordAnswer.focus();
  syncWordControls();
}

function clearWordInputError() {
  wordAnswerValidationEl.textContent = "";
  wordAnswer.removeAttribute("aria-invalid");
}

function startWordRound() {
  clearWordRevealTimer();
  stopWordTimer();
  const config = getWordConfig();
  state.words.targetCount = config.targetCount;
  state.words.revealSeconds = config.revealSeconds;
  const isRu = wordLanguageEl.value !== "en";
  const isComplex = config.isComplex;
  const pool = isRu
    ? (isComplex ? wordPoolRuComplex : wordPoolRuSimple)
    : (isComplex ? wordPoolEnComplex : wordPoolEnSimple);
  const chosen = shuffle(pool).slice(0, state.words.targetCount);
  state.words.targetCount = chosen.length;
  state.words.running = true;
  state.words.phase = "memorize";
  state.words.value = chosen;
  state.words.revealedCount = 0;
  wordFeedback.textContent = "";
  wordReviewEl.hidden = true;
  wordReviewEl.innerHTML = "";
  wordTaskEl.hidden = false;
  wordTaskEl.textContent = wordShowAllEl.checked
    ? `Все слова показаны на ${state.words.targetCount * state.words.revealSeconds} сек.`
    : `Слова появляются автоматически каждые ${state.words.revealSeconds} сек.`;
  wordTaskEl.classList.add("challenge-hint");
  startWordTimer();
  setWordStage("task");
  wordForm.reset();
  clearWordInputError();
  if (wordShowAllEl.checked) {
    state.words.revealedCount = state.words.targetCount;
    wordTaskEl.textContent = state.words.value.join(" • ");
    wordTaskEl.classList.remove("challenge-hint");
    scheduleWordRecallTransition(state.words.targetCount * state.words.revealSeconds);
  } else {
    revealNextWord();
    startWordRevealSequence();
  }
  syncWordControls();
}

function getWordConfig() {
  const presets = {
    easy: { targetCount: 10, revealSeconds: 5, isComplex: false },
    medium: { targetCount: 20, revealSeconds: 4, isComplex: false },
    hard: { targetCount: 10, revealSeconds: 3, isComplex: true },
    expert: { targetCount: 20, revealSeconds: 2, isComplex: true },
  };
  return presets[wordLevelEl.value] || presets.easy;
}

const wordDifficultyPreviews = {
  easy: {
    count: "10",
    type: "Простые",
    duration: "5 сек.",
    ru: ["лес", "книга", "мост"],
    en: ["forest", "book", "bridge"],
  },
  medium: {
    count: "20",
    type: "Простые",
    duration: "4 сек.",
    ru: ["окно", "река", "фонарь"],
    en: ["window", "river", "lantern"],
  },
  hard: {
    count: "10",
    type: "Сложные",
    duration: "3 сек.",
    ru: ["лабиринт", "созвездие", "равновесие"],
    en: ["labyrinth", "constellation", "equilibrium"],
  },
  expert: {
    count: "20",
    type: "Сложные",
    duration: "2 сек.",
    ru: ["метаморфоза", "противоречие", "воображение"],
    en: ["metamorphosis", "contradiction", "imagination"],
  },
};

function updateWordDifficultyPreview() {
  const preview = wordDifficultyPreviews[wordLevelEl.value] || wordDifficultyPreviews.easy;
  const language = wordLanguageEl.value === "en" ? "en" : "ru";
  const exampleWords = preview[language];
  const createPill = (text) => {
    const element = document.createElement("span");
    element.textContent = text;
    return element;
  };
  wordPreviewCountEl.replaceChildren(createPill(preview.count));
  wordPreviewTypeEl.replaceChildren(createPill(preview.type));
  const showAll = wordShowAllEl.checked;
  const durationSeconds = Number.parseInt(preview.duration, 10) * Number.parseInt(preview.count, 10);
  wordPreviewDurationLabelEl.textContent = showAll ? "Общее время показа" : "Время показа одного слова";
  wordPreviewDurationEl.replaceChildren(createPill(showAll ? `${durationSeconds} сек.` : preview.duration));
  wordPreviewLanguageEl.replaceChildren(createPill(language === "ru" ? "Русский" : "Английский"));
  wordPreviewExamplesEl.classList.toggle("has-long-words", exampleWords.some((word) => word.length >= 10));
  wordPreviewExamplesEl.replaceChildren(...exampleWords.map((word) => {
    const element = document.createElement("span");
    element.textContent = word;
    return element;
  }));
}

function revealNextWord() {
  if (!state.words.running || !state.words.value.length) return;
  if (state.words.revealedCount >= state.words.targetCount) return;
  state.words.revealedCount += 1;
  const visibleWords = state.words.value.slice(0, state.words.revealedCount);
  wordTaskEl.textContent = visibleWords.join(" • ");
  wordTaskEl.classList.remove("challenge-hint");
}

function startWordRevealSequence() {
  clearWordRevealTimer();
  if (state.words.revealedCount >= state.words.targetCount) {
    scheduleWordRecallTransition();
    return;
  }

  state.words.revealTimerId = setInterval(() => {
    if (!state.words.running || state.words.phase !== "memorize") {
      clearWordRevealTimer();
      return;
    }

    revealNextWord();
    if (state.words.revealedCount >= state.words.targetCount) {
      clearWordRevealTimer();
      scheduleWordRecallTransition();
      return;
    }
    syncWordControls();
  }, state.words.revealSeconds * 1000);
}

function clearWordRevealTimer() {
  if (state.words.revealTimerId) {
    clearInterval(state.words.revealTimerId);
    state.words.revealTimerId = null;
  }
}

function scheduleWordRecallTransition(delaySeconds = state.words.revealSeconds) {
  wordFeedback.textContent = "";
  wordFeedback.className = "feedback";
  syncWordControls();

  state.words.revealTimerId = setTimeout(() => {
    state.words.revealTimerId = null;
    finishWordMemorizing();
  }, delaySeconds * 1000);
}

function finishWordMemorizing() {
  if (!state.words.running || !state.words.value.length) return;
  clearWordRevealTimer();
  state.words.phase = "recall";
  wordTaskEl.textContent = "Показ завершен";
  wordTaskEl.classList.add("challenge-hint");
  wordFeedback.textContent = "";
  wordAnswer.focus();
  syncWordControls();
}

function startWordTimer() {
  state.words.startedAt = Date.now();
  wordTimerEl.textContent = "Таймер: 0.0с";
  if (state.words.timerId) clearInterval(state.words.timerId);
  state.words.timerId = setInterval(() => {
    if (!state.words.startedAt) return;
    const elapsedSec = (Date.now() - state.words.startedAt) / 1000;
    wordTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  }, 100);
}

function stopWordTimer() {
  if (state.words.timerId) {
    clearInterval(state.words.timerId);
    state.words.timerId = null;
  }
  if (!state.words.startedAt) return 0;
  const elapsedSec = (Date.now() - state.words.startedAt) / 1000;
  state.words.startedAt = null;
  wordTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  return elapsedSec;
}

function stopWordExercise() {
  const hadActive = state.words.running || Boolean(state.words.startedAt);
  clearWordRevealTimer();
  stopWordTimer();
  state.words.running = false;
  state.words.phase = "idle";
  state.words.value = [];
  state.words.revealedCount = 0;
  setWordTaskPlaceholder();
  wordForm.reset();
  clearWordInputError();
  wordReviewEl.hidden = true;
  wordReviewEl.innerHTML = "";
  wordFeedback.textContent = "";
  wordFeedback.className = "feedback";
  if (hadActive) {
    recordStoppedExercise("words");
  }
  setWordStage("prep");
  syncWordControls();
}

function resetWordExercise() {
  stopWordExercise();
  wordFeedback.textContent = "";
  wordFeedback.className = "feedback";
  wordStartBtn.focus();
}

function setWordStage(stage) {
  const wordsPanelEl = document.getElementById("words-panel");
  wordsPanelEl.classList.remove("word-stage-prep", "word-stage-task", "word-stage-result");
  wordsPanelEl.classList.add(`word-stage-${stage}`);
  state.words.stage = stage;
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

let guessWordPool = ["дедушка", "фонарь", "путешествие", "малина", "самолёт", "библиотека", "карандаш", "облако", "костёр", "черепаха"];
const guessWordPanelEl = document.getElementById("guess-word-panel");
const guessWordPercentEl = document.getElementById("guess-word-percent");
const guessWordPreviewPercentEl = document.getElementById("guess-word-preview-percent");
const guessWordPreviewCountEl = document.getElementById("guess-word-preview-count");
const guessWordPreviewExamplesEl = document.getElementById("guess-word-preview-examples");
const guessWordStartBtn = document.getElementById("guess-word-start");
const guessWordMaskEl = document.getElementById("guess-word-mask");
const guessWordValueEl = document.getElementById("guess-word-value");
const guessWordCountEl = document.getElementById("guess-word-progress");
const guessWordForm = document.getElementById("guess-word-form");
const guessWordAnswerEl = document.getElementById("guess-word-answer");
const guessWordValidationEl = document.getElementById("guess-word-validation");
const guessWordSubmitBtn = guessWordForm.querySelector('button[type="submit"]');
const guessWordFeedbackEl = document.getElementById("guess-word-feedback");
const guessWordReviewEl = document.getElementById("guess-word-review");
const guessWordSkipBtn = document.getElementById("guess-word-skip");

guessWordPercentEl.addEventListener("change", () => {
  updateGuessWordPreview();
});
guessWordStartBtn.addEventListener("click", startGuessWordRound);
document.getElementById("guess-word-again").addEventListener("click", () => {
  if (!returnFromTrainingPlanExercise("guess-word")) resetGuessWordExercise();
});
document.getElementById("guess-word-stop").addEventListener("click", stopGuessWordExercise);
guessWordSkipBtn.addEventListener("click", () => advanceGuessWord(false));
guessWordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state.guessWord.active) return;
  const validation = validateGuessWordInput();
  if (!validation.valid) {
    showGuessWordInputError(validation.message);
    guessWordAnswerEl.focus();
    return;
  }
  const expected = state.guessWord.words[state.guessWord.index];
  const actual = normalizeWordToken(guessWordAnswerEl.value);
  advanceGuessWord(actual === normalizeWordToken(expected), guessWordAnswerEl.value.trim());
});

function validateGuessWordInput() {
  const value = guessWordAnswerEl.value.trim();
  if (!value) return { valid: false, message: "Введи слово в поле ввода." };
  if (!/^[а-яё]+$/i.test(value)) return { valid: false, message: "Используй только русские буквы без пробелов, цифр и знаков." };
  return { valid: true, message: "" };
}

function showGuessWordInputError(message) {
  guessWordValidationEl.textContent = message;
  guessWordAnswerEl.setAttribute("aria-invalid", "true");
  guessWordAnswerEl.classList.add("is-invalid");
}

function clearGuessWordInputError() {
  guessWordValidationEl.textContent = "";
  guessWordAnswerEl.removeAttribute("aria-invalid");
  guessWordAnswerEl.classList.remove("is-invalid");
  syncGuessWordSubmitState();
}

function syncGuessWordSubmitState() {
  guessWordSubmitBtn.disabled = !state.guessWord.active || !guessWordAnswerEl.value.trim();
}

function advanceGuessWord(correct, actual = "пропуск") {
  if (!state.guessWord.active) return;
  const expected = state.guessWord.words[state.guessWord.index];
  state.guessWord.reviewRows.push({
    index: state.guessWord.index + 1,
    expected,
    actual: actual || "пропуск",
    correct,
  });
  if (correct) state.guessWord.correct += 1;
  state.guessWord.index += 1;
  if (state.guessWord.index < state.guessWord.words.length) {
    guessWordAnswerEl.value = "";
    clearGuessWordInputError();
    guessWordAnswerEl.focus();
    renderGuessWordTask();
    return;
  }
  finishGuessWordExercise();
}

function finishGuessWordExercise(endedEarly = false) {
  const total = state.guessWord.words.length;
  if (endedEarly) {
    for (let index = state.guessWord.index; index < total; index += 1) {
      state.guessWord.reviewRows.push({ index: index + 1, expected: state.guessWord.words[index], actual: "Не отвечено", correct: false });
    }
    state.guessWord.index = total;
  }
  const success = !endedEarly && state.guessWord.correct === total;
  const tookSec = state.guessWord.startedAt ? (Date.now() - state.guessWord.startedAt) / 1000 : 0;
  state.guessWord.startedAt = null;
  const difficulty = getExerciseDifficulty("guess-word");
  applyModeResult("guess-word", success, { count: state.guessWord.correct, timeSec: tookSec, difficulty });
  const bestTimeSec = getModeBestTime("guess-word", difficulty);
  state.guessWord.active = false;
  guessWordPercentEl.disabled = false;
  guessWordFeedbackEl.innerHTML = `<span class="math-result-title">${endedEarly ? "Упражнение завершено" : success ? "Верно!" : "Неверно"}</span><span class="math-result-answer">Угадано слов: ${state.guessWord.correct}/${total}</span>${success ? `<span class="math-result-details"><span class="math-result-stat math-result-time"><span>Время</span><strong>${formatSeconds(tookSec)}</strong></span><span class="math-result-stat math-result-record"><span>Рекорд</span><strong>${formatSeconds(bestTimeSec)}</strong></span></span>` : ""}`;
  guessWordFeedbackEl.className = `feedback ${success ? "ok" : "bad"}`;
  renderGuessWordReview();
  setGuessWordStage("result");
  updateTrainingPlanResultAction("guess-word", document.getElementById("guess-word-again"));
}
guessWordAnswerEl.addEventListener("input", clearGuessWordInputError);

function startGuessWordRound() {
  state.guessWord.words = shuffle(guessWordPool).slice(0, getGuessWordCount());
  state.guessWord.index = 0;
  state.guessWord.correct = 0;
  state.guessWord.reviewRows = [];
  state.guessWord.active = true;
  state.guessWord.startedAt = Date.now();
  guessWordPercentEl.disabled = true;
  guessWordFeedbackEl.textContent = "";
  guessWordReviewEl.hidden = true;
  guessWordReviewEl.innerHTML = "";
  guessWordAnswerEl.value = "";
  clearGuessWordInputError();
  renderGuessWordTask();
  setGuessWordStage("task");
  guessWordAnswerEl.focus();
  syncGuessWordSubmitState();
}

function renderGuessWordTask() {
  const word = state.guessWord.words[state.guessWord.index] || "";
  guessWordValueEl.textContent = word;
  guessWordMaskEl.style.setProperty("--guess-word-hidden", `${Number(guessWordPercentEl.value) || 70}%`);
  guessWordCountEl.textContent = `Слово: ${state.guessWord.index + 1}/${state.guessWord.words.length}`;
  guessWordSubmitBtn.textContent = state.guessWord.index === state.guessWord.words.length - 1 ? "Проверить" : "Дальше";
}

function stopGuessWordExercise() {
  const hadActive = state.guessWord.active || Boolean(state.guessWord.startedAt);
  state.guessWord.active = false;
  state.guessWord.startedAt = null;
  state.guessWord.index = 0;
  state.guessWord.correct = 0;
  state.guessWord.reviewRows = [];
  guessWordPercentEl.disabled = false;
  guessWordAnswerEl.value = "";
  guessWordFeedbackEl.textContent = "";
  guessWordFeedbackEl.className = "feedback";
  guessWordReviewEl.hidden = true;
  guessWordReviewEl.innerHTML = "";
  clearGuessWordInputError();
  if (hadActive) recordStoppedExercise("guess-word");
  setGuessWordStage("prep");
  syncGuessWordSubmitState();
}

function resetGuessWordExercise() {
  state.guessWord.active = false;
  state.guessWord.startedAt = null;
  guessWordPercentEl.disabled = false;
  state.guessWord.correct = 0;
  state.guessWord.reviewRows = [];
  guessWordFeedbackEl.textContent = "";
  guessWordReviewEl.hidden = true;
  guessWordReviewEl.innerHTML = "";
  guessWordAnswerEl.value = "";
  clearGuessWordInputError();
  setGuessWordStage("prep");
  syncGuessWordSubmitState();
}

function renderGuessWordReview() {
  guessWordReviewEl.innerHTML = `
    <div class="word-review-head"><strong>Разбор упражнения</strong></div>
    <div class="word-review-grid">${state.guessWord.reviewRows.map((row) => `
      <div class="word-review-row ${row.correct ? "is-ok" : "is-bad"}${isLongReviewWord(row.expected, row.actual) ? " word-review-long" : ""}">
        <div class="word-review-index">${row.index}</div>
        <div class="word-review-columns">
          <div class="word-review-col"><span class="word-review-label">Правильный ответ</span><span class="word-chip expected word-chip--word">${escapeHtml(row.expected)}</span></div>
          <div class="word-review-col"><span class="word-review-label">Твой ответ</span><span class="word-chip actual ${row.correct ? "ok" : "bad"}">${escapeHtml(formatReviewAnswer(row.actual))}</span></div>
        </div>
      </div>`).join("")}</div>`;
  guessWordReviewEl.hidden = false;
}

function updateGuessWordPreview() {
  const hiddenPercent = Number(guessWordPercentEl.value) || 65;
  const wordCount = getGuessWordCount();
  guessWordPreviewPercentEl.textContent = `${hiddenPercent}%`;
  guessWordPreviewCountEl.textContent = String(wordCount);
  guessWordPreviewExamplesEl.replaceChildren(...guessWordPool.slice(0, 3).map((word) => {
    const item = document.createElement("span");
    item.className = "guess-word-preview-word";
    const mask = document.createElement("div");
    mask.className = "guess-word-mask guess-word-preview-mask";
    mask.style.setProperty("--guess-word-hidden", `${hiddenPercent}%`);
    const value = document.createElement("em");
    value.textContent = word;
    mask.appendChild(value);
    item.appendChild(mask);
    return item;
  }));
}

function getGuessWordCount() {
  return ({ 60: 3, 65: 4, 70: 5 })[Number(guessWordPercentEl.value)] || 4;
}

async function loadGuessWordPoolFromCsv() {
  try {
    const response = await fetch("./data/guess-word.csv", { cache: "no-store" });
    if (!response.ok) throw new Error(`Не удалось загрузить CSV: ${response.status}`);
    const words = (await response.text())
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .slice(1)
      .map((row) => row.trim().toLowerCase())
      .filter((word) => /^[а-яё]+$/i.test(word));
    const uniqueWords = [...new Set(words)];
    if (uniqueWords.length >= 10) {
      guessWordPool = uniqueWords;
      updateGuessWordPreview();
    }
  } catch (error) {
    console.warn("Не удалось загрузить слова для упражнения «Угадай слово?», используются встроенные данные.", error);
  }
}

updateGuessWordPreview();

function setGuessWordStage(stage) {
  guessWordPanelEl.classList.remove("guess-word-stage-prep", "guess-word-stage-task", "guess-word-stage-result");
  guessWordPanelEl.classList.add(`guess-word-stage-${stage}`);
  state.guessWord.stage = stage;
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

let whatWordPools = {
  easy: ["воображение", "последовательность", "взаимодействие", "достопримечательность", "целеустремлённость", "самосовершенствование", "неопределённость", "производительность", "мировоззрение", "интеллектуальность"],
  medium: ["карандаш", "малина", "корова", "машина", "дорога", "ромашка", "помидор", "телефон", "молоко", "подарок"],
  hard: ["библиотека", "самолёт", "путешествие", "зеркало", "календарь", "профессия", "природа", "воскресенье", "апельсин", "университет"],
};
const whatWordPanelEl = document.getElementById("what-word-panel");
const whatWordDifficultyEl = document.getElementById("what-word-difficulty");
const whatWordPreviewCountEl = document.getElementById("what-word-preview-count");
const whatWordPreviewExamplesEl = document.getElementById("what-word-preview-examples");
const whatWordStartBtn = document.getElementById("what-word-start");
const whatWordConsonantsEl = document.getElementById("what-word-consonants");
const whatWordProgressEl = document.getElementById("what-word-progress");
const whatWordForm = document.getElementById("what-word-form");
const whatWordAnswerEl = document.getElementById("what-word-answer");
const whatWordSubmitBtn = document.getElementById("what-word-submit");
const whatWordValidationEl = document.getElementById("what-word-validation");
const whatWordFeedbackEl = document.getElementById("what-word-feedback");
const whatWordReviewEl = document.getElementById("what-word-review");
const whatWordSkipBtn = document.getElementById("what-word-skip");

function consonantsOnly(word) {
  return word.replace(/[аеёиоуыэюяь]/gi, "");
}

function updateWhatWordPreview() {
  const level = whatWordDifficultyEl.value;
  whatWordPreviewCountEl.textContent = getWhatWordCount(level);
  whatWordPreviewExamplesEl.replaceChildren(...whatWordPools[level].slice(0, 3).map((word) => {
    const example = document.createElement("span");
    const consonants = consonantsOnly(word);
    example.textContent = consonants;
    if (consonants.length >= 11) example.classList.add("what-word-preview-long");
    return example;
  }));
}

function getWhatWordCount(level = whatWordDifficultyEl.value) {
  return { easy: 3, medium: 4, hard: 5 }[level] || 3;
}

function renderWhatWordTask() {
  const word = state.whatWord.words[state.whatWord.index] || "";
  whatWordConsonantsEl.textContent = consonantsOnly(word);
  whatWordProgressEl.textContent = `Слово: ${state.whatWord.index + 1}/${state.whatWord.words.length}`;
  whatWordAnswerEl.value = "";
  whatWordValidationEl.textContent = "";
  whatWordSubmitBtn.textContent = state.whatWord.index === state.whatWord.words.length - 1 ? "Проверить" : "Дальше";
  whatWordAnswerEl.focus();
  syncWhatWordControls();
}

function validateWhatWordInput() {
  const value = whatWordAnswerEl.value.trim();
  if (!value) return { valid: false, message: "" };
  if (!/^[а-яё]+$/i.test(value)) {
    return { valid: false, message: "Используй только русские буквы без пробелов и знаков" };
  }
  return { valid: true, message: "" };
}

function syncWhatWordControls({ showValidation = false } = {}) {
  const validation = validateWhatWordInput();
  const hasInput = Boolean(whatWordAnswerEl.value.trim());
  whatWordSubmitBtn.disabled = !state.whatWord.active || !hasInput;
  whatWordSkipBtn.disabled = !state.whatWord.active;
  if (hasInput && !validation.valid && showValidation) {
    whatWordValidationEl.textContent = validation.message;
    whatWordAnswerEl.setAttribute("aria-invalid", "true");
  } else if (!showValidation || validation.valid || !hasInput) {
    whatWordValidationEl.textContent = "";
    whatWordAnswerEl.removeAttribute("aria-invalid");
  }
  return validation;
}

async function loadWhatWordPools() {
  try {
    const response = await fetch("./data/what-word.csv", { cache: "no-store" });
    if (!response.ok) throw new Error(`Не удалось загрузить CSV: ${response.status}`);
    const rows = (await response.text()).replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1);
    const nextPools = { easy: [], medium: [], hard: [] };
    rows.forEach((row) => {
      const [difficulty, word] = row.split(",").map((value) => value.trim());
      if (nextPools[difficulty] && word) nextPools[difficulty].push(word);
    });
    if (Object.values(nextPools).every((pool) => pool.length >= 10)) {
      whatWordPools = nextPools;
      updateWhatWordPreview();
    }
  } catch (error) {
    console.warn("Не удалось загрузить слова для упражнения «Что за слово?», используются встроенные данные.", error);
  }
}

function startWhatWordExercise() {
  const count = getWhatWordCount();
  state.whatWord.words = shuffle(whatWordPools[whatWordDifficultyEl.value] || whatWordPools.easy).slice(0, count);
  state.whatWord.index = 0;
  state.whatWord.correct = 0;
  state.whatWord.reviewRows = [];
  state.whatWord.startedAt = Date.now();
  state.whatWord.active = true;
  whatWordFeedbackEl.textContent = "";
  whatWordReviewEl.hidden = true;
  whatWordReviewEl.innerHTML = "";
  renderWhatWordTask();
  setWhatWordStage("task");
}

function renderWhatWordReview(rows) {
  whatWordReviewEl.innerHTML = `<div class="word-review-head"><strong>Разбор упражнения</strong></div><div class="word-review-grid">${rows.map((row, index) => `<div class="word-review-row ${row.correct ? "is-ok" : "is-bad"}${isLongReviewWord(row.expected, row.actual) ? " word-review-long" : ""}"><div class="word-review-index">${index + 1}</div><div class="word-review-columns"><div class="word-review-col"><span class="word-review-label">Правильный ответ</span><span class="word-chip expected word-chip--word">${row.expected}</span></div><div class="word-review-col"><span class="word-review-label">Твой ответ</span><span class="word-chip actual ${row.correct ? "ok" : "bad"}">${formatReviewAnswer(row.actual)}</span></div></div></div>`).join("")}</div>`;
  whatWordReviewEl.hidden = false;
}

function finishWhatWordExercise(endedEarly = false) {
  if (endedEarly) {
    while (state.whatWord.index < state.whatWord.words.length) {
      state.whatWord.reviewRows.push({ expected: state.whatWord.words[state.whatWord.index], actual: "Не отвечено", correct: false });
      state.whatWord.index += 1;
    }
  }
  const total = state.whatWord.words.length;
  const success = !endedEarly && state.whatWord.correct === total;
  const tookSec = state.whatWord.startedAt ? (Date.now() - state.whatWord.startedAt) / 1000 : 0;
  state.whatWord.startedAt = null;
  const difficulty = getExerciseDifficulty("what-word");
  applyModeResult("what-word", success, { span: state.whatWord.correct, timeSec: tookSec, difficulty });
  const bestTimeSec = getModeBestTime("what-word", difficulty);
  whatWordFeedbackEl.innerHTML = `<span class="math-result-title">${endedEarly ? "Упражнение завершено" : success ? "Верно!" : "Неверно"}</span><span class="math-result-answer">Правильных слов: ${state.whatWord.correct}/${total}</span>${success ? `<span class="math-result-details"><span class="math-result-stat math-result-time"><span>Время</span><strong>${formatSeconds(tookSec)}</strong></span><span class="math-result-stat math-result-record"><span>Рекорд</span><strong>${formatSeconds(bestTimeSec)}</strong></span></span>` : ""}`;
  whatWordFeedbackEl.className = `feedback ${success ? "ok" : "bad"}`;
  renderWhatWordReview(state.whatWord.reviewRows);
  state.whatWord.active = false;
  setWhatWordStage("result");
}

function advanceWhatWord(actual) {
  const expected = state.whatWord.words[state.whatWord.index];
  const correct = actual === normalizeWordToken(expected);
  state.whatWord.reviewRows.push({ expected, actual, correct });
  if (correct) state.whatWord.correct += 1;
  state.whatWord.index += 1;
  if (state.whatWord.index >= state.whatWord.words.length) finishWhatWordExercise();
  else renderWhatWordTask();
}

function stopWhatWordExercise() {
  const hadActive = state.whatWord.active || Boolean(state.whatWord.startedAt);
  state.whatWord.active = false;
  state.whatWord.startedAt = null;
  state.whatWord.index = 0;
  state.whatWord.correct = 0;
  state.whatWord.words = [];
  state.whatWord.reviewRows = [];
  whatWordAnswerEl.value = "";
  whatWordValidationEl.textContent = "";
  whatWordFeedbackEl.textContent = "";
  whatWordFeedbackEl.className = "feedback";
  whatWordReviewEl.hidden = true;
  whatWordReviewEl.innerHTML = "";
  if (hadActive) recordStoppedExercise("what-word");
  syncWhatWordControls();
  setWhatWordStage("prep");
}

function resetWhatWordExercise() {
  state.whatWord.active = false;
  state.whatWord.startedAt = null;
  whatWordFeedbackEl.textContent = "";
  whatWordReviewEl.hidden = true;
  whatWordReviewEl.innerHTML = "";
  syncWhatWordControls();
  setWhatWordStage("prep");
  whatWordStartBtn.focus();
}

function setWhatWordStage(stage) {
  whatWordPanelEl.classList.remove("what-word-stage-prep", "what-word-stage-task", "what-word-stage-result");
  whatWordPanelEl.classList.add(`what-word-stage-${stage}`);
  state.whatWord.stage = stage;
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

whatWordDifficultyEl.addEventListener("change", updateWhatWordPreview);
whatWordStartBtn.addEventListener("click", startWhatWordExercise);
document.getElementById("what-word-stop").addEventListener("click", stopWhatWordExercise);
document.getElementById("what-word-again").addEventListener("click", resetWhatWordExercise);
whatWordSkipBtn.addEventListener("click", () => {
  if (!state.whatWord.active) return;
  advanceWhatWord("");
});
whatWordAnswerEl.addEventListener("input", () => syncWhatWordControls());
whatWordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!state.whatWord.active) return;
  const validation = syncWhatWordControls({ showValidation: true });
  if (!validation.valid) {
    if (!whatWordAnswerEl.value.trim()) {
      whatWordValidationEl.textContent = "Введи загаданное слово.";
      whatWordAnswerEl.setAttribute("aria-invalid", "true");
    }
    whatWordAnswerEl.focus();
    return;
  }
  const actual = normalizeWordToken(whatWordAnswerEl.value);
  const expected = normalizeWordToken(state.whatWord.words[state.whatWord.index]);
  if (actual !== expected) {
    whatWordValidationEl.textContent = "Не подходит. Попробуй другое слово";
    whatWordAnswerEl.setAttribute("aria-invalid", "true");
    whatWordAnswerEl.focus();
    return;
  }
  advanceWhatWord(actual);
});
updateWhatWordPreview();
loadWhatWordPools();

function renderWordReview(inputWords, originalWords) {
  const rows = [];
  for (let index = 0; index < originalWords.length; index += 1) {
    const expectedRaw = originalWords[index];
    const expected = normalizeWordToken(expectedRaw);
    const actualRaw = inputWords[index] || "";
    const isMatch = actualRaw === expected;
    rows.push(`
      <div class="word-review-row ${isMatch ? "is-ok" : "is-bad"}${isLongReviewWord(expectedRaw, actualRaw) ? " word-review-long" : ""}">
        <div class="word-review-index">${index + 1}</div>
        <div class="word-review-columns">
          <div class="word-review-col">
            <span class="word-review-label">Правильный ответ</span>
            <span class="word-chip expected word-chip--word">${expectedRaw}</span>
          </div>
          <div class="word-review-col">
            <span class="word-review-label">Твой ответ</span>
            ${isMatch
              ? `<span class="word-chip actual ok">${formatReviewAnswer(actualRaw || expectedRaw)}</span>`
              : `<span class="word-chip actual bad">${formatReviewAnswer(actualRaw)}</span>`}
          </div>
        </div>
      </div>
    `);
  }

  for (let index = originalWords.length; index < inputWords.length; index += 1) {
    rows.push(`
      <div class="word-review-row is-bad">
        <div class="word-review-index">+</div>
        <div class="word-review-columns">
          <div class="word-review-col">
            <span class="word-review-label">Правильный ответ</span>
            <span class="word-chip expected">Лишнее слово</span>
          </div>
          <div class="word-review-col">
            <span class="word-review-label">Твой ответ</span>
            <span class="word-chip actual bad">${inputWords[index]}</span>
          </div>
        </div>
      </div>
    `);
  }

  wordReviewEl.innerHTML = `
    <div class="word-review-head">
      <strong>Разбор упражнения</strong>
    </div>
    <div class="word-review-grid">${rows.join("")}</div>
  `;
  wordReviewEl.hidden = false;
}

function setWordTaskPlaceholder() {
  wordTaskEl.textContent = "";
  wordTaskEl.classList.add("challenge-hint");
  wordTaskEl.hidden = true;
}

async function loadWordPoolsFromCsv() {
  try {
    const response = await fetch("./data/words.csv", { cache: "no-store" });
    if (!response.ok) throw new Error(`Не удалось загрузить CSV: ${response.status}`);
    const rows = (await response.text())
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter((line) => line.trim() && !line.trimStart().startsWith("#"));
    if (rows.length < 2) return;

    const headers = parseCsvRow(rows[0]).map((value) => value.trim());
    const pools = {
      ru_simple: [],
      ru_complex: [],
      en_simple: [],
      en_complex: [],
    };

    for (const line of rows.slice(1)) {
      const values = parseCsvRow(line);
      headers.forEach((header, index) => {
        if (!(header in pools)) return;
        const word = (values[index] || "").trim();
        if (word && !pools[header].includes(word)) pools[header].push(word);
      });
    }

    if (pools.ru_simple.length) wordPoolRuSimple = pools.ru_simple;
    if (pools.ru_complex.length) wordPoolRuComplex = pools.ru_complex;
    if (pools.en_simple.length) wordPoolEnSimple = pools.en_simple;
    if (pools.en_complex.length) wordPoolEnComplex = pools.en_complex;
  } catch (error) {
    console.warn("Используются встроенные списки слов:", error);
  }
}

function parseCsvRow(line) {
  const values = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && quoted && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(value);
      value = "";
    } else {
      value += char;
    }
  }
  values.push(value);
  return values;
}

function syncWordControls() {
  wordStartBtn.disabled = state.words.running;
  wordLanguageEl.disabled = state.words.running;
  wordLevelEl.disabled = state.words.running;
  wordShowAllEl.disabled = state.words.running;
  wordReadyBtn.hidden = !["memorize", "recall"].includes(state.words.phase);
  const canFinishWordDisplay = wordShowAllEl.checked
    || state.words.revealedCount >= state.words.targetCount;
  wordReadyBtn.disabled = !state.words.running
    || state.words.phase !== "memorize"
    || !canFinishWordDisplay;
  wordReadyBtn.textContent = "Готов";
  wordSubmitBtn.disabled = state.words.phase !== "recall" || !wordAnswer.value.trim();
  wordStopBtn.disabled = !state.words.running && !state.words.startedAt;
  wordAnswer.disabled = state.words.phase !== "recall";
}

const baldaStartBtn = document.getElementById("balda-start");
const baldaDifficultyEl = document.getElementById("balda-difficulty");
const baldaPreviewLengthEl = document.getElementById("balda-preview-length");
const baldaPreviewStepsEl = document.getElementById("balda-preview-steps");
const baldaPreviewExamplesEl = document.getElementById("balda-preview-examples");
const baldaStopBtn = document.getElementById("balda-stop");
const baldaCheckBtn = document.getElementById("balda-check");
const baldaSkipBtn = document.getElementById("balda-skip");
const baldaForm = document.getElementById("balda-form");
const baldaLadderEl = document.getElementById("balda-ladder");
const baldaValidationEl = document.getElementById("balda-validation");
const baldaFeedbackEl = document.getElementById("balda-feedback");
const baldaStartWordEl = document.getElementById("balda-start-word");
const baldaResultFeedbackEl = document.getElementById("balda-result-feedback");
const baldaReviewEl = document.getElementById("balda-review");
const baldaAgainBtn = document.getElementById("balda-again");

baldaStartBtn.addEventListener("click", startBaldaGame);
baldaDifficultyEl.addEventListener("change", updateBaldaDifficultyPreview);
baldaStopBtn.addEventListener("click", stopBaldaGame);
baldaAgainBtn.addEventListener("click", () => {
  if (!returnFromTrainingPlanExercise("balda")) resetBaldaExercise();
});
baldaSkipBtn.addEventListener("click", skipBaldaStep);
baldaForm.addEventListener("submit", checkBaldaStep);
baldaLadderEl.addEventListener("input", (event) => {
  const input = event.target.closest(".balda-word-input");
  if (!input) return;
  input.classList.remove("is-invalid");
  input.placeholder = "Введи слово";
  baldaValidationEl.textContent = "";
  syncBaldaCheckButton();
});

function getBaldaWordLength() {
  const wordLengths = { easy: 5, medium: 4, hard: 3 };
  return wordLengths[baldaDifficultyEl.value] || wordLengths.easy;
}

function updateBaldaDifficultyPreview() {
  const wordLength = getBaldaWordLength();
  const createPill = (text) => {
    const element = document.createElement("span");
    element.textContent = text;
    return element;
  };
  const letterLabel = wordLength === 5 ? "букв" : "буквы";
  const previewChain = state.balda.chains[wordLength]?.[0] || [];
  baldaPreviewLengthEl.replaceChildren(createPill(`${wordLength} ${letterLabel}`));
  baldaPreviewStepsEl.replaceChildren(createPill(String(wordLength)));
  baldaPreviewExamplesEl.replaceChildren(createPill(previewChain.join(" → ")));
}

function getPlayableBaldaChains(wordLength) {
  const chains = state.balda.chains[wordLength] || state.balda.chains[5];
  return chains.length > 1 ? chains.slice(1) : chains;
}

updateBaldaDifficultyPreview();

function startBaldaGame() {
  stopBaldaTimer();
  const selectedLength = getBaldaWordLength();
  const availableChains = getPlayableBaldaChains(selectedLength);
  state.balda.chain = availableChains[randomInt(0, availableChains.length - 1)];
  state.balda.currentStep = 0;
  state.balda.reviewRows = [];
  state.balda.active = true;
  setBaldaStage("task");
  baldaFeedbackEl.textContent = "";
  baldaFeedbackEl.className = "feedback";
  baldaValidationEl.textContent = "";
  baldaResultFeedbackEl.textContent = "";
  baldaResultFeedbackEl.className = "feedback";
  baldaReviewEl.hidden = true;
  baldaReviewEl.innerHTML = "";
  baldaForm.hidden = false;
  baldaStartBtn.disabled = true;
  baldaDifficultyEl.disabled = true;
  baldaCheckBtn.disabled = true;
  baldaSkipBtn.disabled = false;
  baldaStopBtn.disabled = false;
  baldaStartWordEl.textContent = `Начальное слово — ${state.balda.chain[0]}`;
  renderBaldaLadder();
  startBaldaTimer();
  focusCurrentBaldaInput();
}

function renderBaldaLadder() {
  const { chain, currentStep, reviewRows } = state.balda;
  baldaLadderEl.innerHTML = chain.slice(1).map((word, rowIndex) => {
    const index = rowIndex + 1;
    const completed = index <= currentStep;
    const current = index === currentStep + 1;
    const review = reviewRows.find((row) => row.index === index);
    const skipped = completed && review && !review.correct;
    const displayedValue = completed ? (skipped ? word : review?.actual || word) : "";
    return `
      <div class="balda-row ${completed && !skipped ? "is-complete" : ""} ${skipped ? "is-skipped" : ""} ${current ? "is-current" : ""}">
        <span class="balda-row-index">${index}</span>
        <input
          class="balda-word-input"
          data-balda-step="${index}"
          type="text"
          maxlength="${word.length}"
          autocomplete="off"
          spellcheck="false"
          placeholder="Введи слово"
          value="${displayedValue}"
          ${current ? "" : "disabled"}
          aria-label="Слово для ряда ${index}"
        />
      </div>`;
  }).join("");
  syncBaldaCheckButton();
}

function syncBaldaCheckButton() {
  const input = baldaLadderEl.querySelector(`[data-balda-step="${state.balda.currentStep + 1}"]`);
  baldaCheckBtn.disabled = !state.balda.active || !input || !input.value.trim();
  baldaSkipBtn.disabled = !state.balda.active || !input;
}

function checkBaldaStep(event) {
  event.preventDefault();
  if (!state.balda.active) return;
  const nextIndex = state.balda.currentStep + 1;
  const input = baldaLadderEl.querySelector(`[data-balda-step="${nextIndex}"]`);
  if (!input) return;
  const value = input.value.trim().toLowerCase().replace(/ё/g, "е");
  const previous = state.balda.chain[nextIndex - 1];
  const expected = state.balda.chain[nextIndex];

  if (!value) return showBaldaError("Введи слово для следующего ряда", input);
  if (!/^[а-я]+$/i.test(value)) return showBaldaError("Используй только русские буквы", input);
  if (value.length !== previous.length) {
    return showBaldaError(`В слове должно быть ${previous.length} букв`, input);
  }
  const changedLetters = [...value].filter((letter, index) => letter !== previous[index]).length;
  if (changedLetters === 0) return showBaldaError("Нужно изменить одну букву", input);
  if (changedLetters !== 1) return showBaldaError("Можно изменить только одну букву", input);
  if (value !== expected) return showBaldaError("Не подходит. Попробуй другое слово", input);

  advanceBaldaStep({ index: nextIndex, expected, actual: value, correct: true });
}

function skipBaldaStep() {
  if (!state.balda.active) return;
  const nextIndex = state.balda.currentStep + 1;
  const expected = state.balda.chain[nextIndex];
  if (!expected) return;
  advanceBaldaStep({ index: nextIndex, expected, actual: "пропуск", correct: false });
}

function advanceBaldaStep(reviewRow) {
  state.balda.reviewRows.push(reviewRow);
  state.balda.currentStep = reviewRow.index;
  baldaFeedbackEl.textContent = "";
  baldaFeedbackEl.className = "feedback";
  baldaValidationEl.textContent = "";
  renderBaldaLadder();

  if (reviewRow.index === state.balda.chain.length - 1) {
    finishBaldaGame();
    return;
  }
  focusCurrentBaldaInput();
}

function showBaldaError(message, input) {
  baldaFeedbackEl.textContent = "";
  baldaFeedbackEl.className = "feedback";
  baldaValidationEl.textContent = message;
  input.classList.add("is-invalid");
  input.focus();
}

function focusCurrentBaldaInput() {
  const input = baldaLadderEl.querySelector(`[data-balda-step="${state.balda.currentStep + 1}"]`);
  if (input) input.focus();
}

function startBaldaTimer() {
  state.balda.startedAt = Date.now();
}

function stopBaldaTimer() {
  if (state.balda.timerId) clearInterval(state.balda.timerId);
  state.balda.timerId = null;
  if (!state.balda.startedAt) return 0;
  const elapsed = (Date.now() - state.balda.startedAt) / 1000;
  state.balda.startedAt = null;
  return elapsed;
}

function finishBaldaGame(endedEarly = false) {
  const tookSec = stopBaldaTimer();
  const total = state.balda.chain.length - 1;
  const correctCount = state.balda.reviewRows.filter((row) => row.correct).length;
  const success = !endedEarly && correctCount === total;
  state.balda.active = false;
  baldaStartBtn.disabled = false;
  baldaDifficultyEl.disabled = false;
  baldaCheckBtn.disabled = true;
  baldaSkipBtn.disabled = true;
  baldaStopBtn.disabled = true;
  const difficulty = getExerciseDifficulty("balda");
  applyModeResult("balda", success, { timeSec: tookSec, difficulty });
  const bestTimeSec = getModeBestTime("balda", difficulty);
  baldaResultFeedbackEl.innerHTML = `
    <span class="math-result-title">${endedEarly ? "Упражнение завершено" : success ? "Верно!" : "Неверно"}</span>
    <span class="math-result-answer">Угаданных слов: ${correctCount}/${total}</span>
    ${success ? `<span class="math-result-details">
      <span class="math-result-stat math-result-time"><span>Время</span><strong>${formatSeconds(tookSec)}</strong></span>
      <span class="math-result-stat math-result-record"><span>Рекорд</span><strong>${formatSeconds(bestTimeSec)}</strong></span>
    </span>` : ""}
  `;
  baldaResultFeedbackEl.className = `feedback ${success ? "ok" : "bad"}`;
  renderBaldaReview(state.balda.reviewRows);
  setBaldaStage("result");
  updateTrainingPlanResultAction("balda", baldaAgainBtn);
}

function renderBaldaReview(rows) {
  baldaReviewEl.innerHTML = `<div class="word-review-head"><strong>Разбор упражнения</strong></div><div class="word-review-grid">${rows.map((row) => `<div class="word-review-row ${row.correct ? "is-ok" : "is-bad"}${isLongReviewWord(row.expected, row.actual) ? " word-review-long" : ""}"><div class="word-review-index">${row.index}</div><div class="word-review-columns"><div class="word-review-col"><span class="word-review-label">Правильный ответ</span><span class="word-chip expected word-chip--word">${row.expected}</span></div><div class="word-review-col"><span class="word-review-label">Твой ответ</span><span class="word-chip actual ${row.correct ? "ok" : "bad"}">${formatReviewAnswer(row.actual)}</span></div></div></div>`).join("")}</div>`;
  baldaReviewEl.hidden = false;
}

function formatReviewAnswer(value) {
  const text = String(value || "пропуск").toLocaleLowerCase("ru-RU");
  return text;
}

function isLongReviewWord(...values) {
  return values.some((value) => String(value || "").trim().length >= 9);
}

function stopBaldaGame() {
  const wasActive = state.balda.active;
  stopBaldaTimer();
  state.balda.active = false;
  state.balda.currentStep = 0;
  state.balda.chain = [];
  state.balda.reviewRows = [];
  baldaForm.hidden = true;
  baldaLadderEl.innerHTML = "";
  baldaResultFeedbackEl.textContent = "";
  baldaResultFeedbackEl.className = "feedback";
  baldaReviewEl.hidden = true;
  baldaReviewEl.innerHTML = "";
  baldaStartBtn.disabled = false;
  baldaDifficultyEl.disabled = false;
  baldaCheckBtn.disabled = true;
  baldaSkipBtn.disabled = true;
  baldaStopBtn.disabled = true;
  if (wasActive) {
    recordStoppedExercise("balda");
    baldaFeedbackEl.textContent = "";
    baldaFeedbackEl.className = "feedback";
  }
  setBaldaStage("prep");
}

function resetBaldaExercise() {
  stopBaldaGame();
  baldaResultFeedbackEl.textContent = "";
  baldaResultFeedbackEl.className = "feedback";
  baldaStartBtn.focus();
}

function setBaldaStage(stage) {
  const baldaPanelEl = document.getElementById("balda-panel");
  baldaPanelEl.classList.remove("balda-stage-prep", "balda-stage-task", "balda-stage-result");
  baldaPanelEl.classList.add(`balda-stage-${stage}`);
  state.balda.stage = stage;
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

async function loadBaldaChainsFromCsv() {
  try {
    const response = await fetch("./data/balda.csv", { cache: "no-store" });
    if (!response.ok) throw new Error(`Не удалось загрузить CSV: ${response.status}`);
    const rows = (await response.text())
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .filter((line) => line.trim() && !line.trimStart().startsWith("#"));
    if (rows.length < 2) return;

    const headers = parseCsvRow(rows[0]).map((value) => value.trim());
    const lengthIndex = headers.indexOf("length");
    const wordIndexes = headers
      .map((header, index) => (/^word_\d+$/.test(header) ? index : -1))
      .filter((index) => index >= 0);
    if (lengthIndex < 0 || wordIndexes.length < 2) return;

    const loadedChains = { 3: [], 4: [], 5: [] };
    rows.slice(1).forEach((line) => {
      const values = parseCsvRow(line);
      const wordLength = Number(values[lengthIndex]);
      if (!(wordLength in loadedChains)) return;
      const chain = wordIndexes
        .map((index) => (values[index] || "").trim().toLowerCase().replace(/ё/g, "е"))
        .filter(Boolean);
      if (isValidBaldaChain(chain, wordLength)) loadedChains[wordLength].push(chain);
    });

    [3, 4, 5].forEach((length) => {
      if (loadedChains[length].length) state.balda.chains[length] = loadedChains[length];
    });
    updateBaldaDifficultyPreview();
  } catch (error) {
    console.warn("Используются встроенные цепочки для «Балды»:", error);
  }
}

function isValidBaldaChain(chain, wordLength) {
  if (chain.length !== wordLength) return false;
  return chain.every((word, index) => {
    if (!new RegExp(`^[а-я]{${wordLength}}$`, "i").test(word)) return false;
    if (index === 0) return true;
    return [...word].filter((letter, letterIndex) => letter !== chain[index - 1][letterIndex]).length === 1;
  });
}

const attentionDifficultyEl = document.getElementById("attention-difficulty");
const attentionStartBtn = document.getElementById("attention-start");
const attentionStopBtn = document.getElementById("attention-stop");
const attentionAgainBtn = document.getElementById("attention-again");
const attentionCompareBtn = document.getElementById("attention-compare");
const attentionStageEl = document.getElementById("attention-stage");
const attentionPreviewEl = document.getElementById("attention-preview");
const attentionStageMessageEl = document.getElementById("attention-stage-message");
const attentionAnswerEl = document.getElementById("attention-answer");
const attentionFeedbackEl = document.getElementById("attention-feedback");
const attentionCompareResultEl = document.getElementById("attention-compare-result");
const attentionCompareDefaultLabel = attentionCompareBtn.textContent;
const attentionPreviewDurationEl = document.getElementById("attention-preview-duration");
const attentionPreviewFocusEl = document.getElementById("attention-preview-focus");

attentionStartBtn.addEventListener("click", startAttentionRound);
attentionStopBtn.addEventListener("click", stopAttentionExercise);
attentionAgainBtn.addEventListener("click", () => {
  stopAttentionExercise({ record: false });
  attentionStartBtn.focus();
});
attentionCompareBtn.addEventListener("click", compareAttentionAnswer);
attentionAnswerEl.addEventListener("input", syncAttentionDescribeAvailability);
attentionDifficultyEl.addEventListener("change", () => {
  updateAttentionPreview();
  if (state.attention.file) clearAttentionMedia();
});

function updateAttentionPreview() {
  attentionPreviewDurationEl.textContent = `${getAttentionShowSeconds()} сек.`;
  const focusByDifficulty = {
    easy: "Крупные и хорошо заметные предметы.",
    medium: "Предметы, их цвета и заметные детали.",
    hard: "Мелкие детали, цвета и расположение предметов.",
  };
  attentionPreviewFocusEl.textContent = focusByDifficulty[attentionDifficultyEl.value] || focusByDifficulty.easy;
}

function getAttentionShowSeconds() {
  return { easy: 10, medium: 7, hard: 3 }[attentionDifficultyEl.value] || 10;
}

function setAttentionStage(stage) {
  const attentionPanelEl = document.getElementById("attention-panel");
  attentionPanelEl.classList.remove("attention-stage-prep", "attention-stage-task", "attention-stage-result");
  attentionPanelEl.classList.add(`attention-stage-${stage}`);
  state.attention.stage = stage;
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

updateAttentionPreview();

async function loadRandomAttentionImage() {
  if (state.attention.randomLoading || state.attention.file) return;

  state.attention.randomLoading = true;
  attentionFeedbackEl.textContent = "";
  attentionFeedbackEl.className = "feedback";
  syncAttentionDescribeAvailability();

  try {
    const response = await fetch(`/api/random-attention-image?difficulty=${encodeURIComponent(attentionDifficultyEl.value)}`);
    const payload = await parseJsonSafely(response);
    if (!response.ok) {
      throw new Error(payload?.error || "Не удалось получить случайное фото.");
    }

    if (!payload?.imageDataUrl) {
      throw new Error("Сервер не вернул случайное фото.");
    }

    const randomFile = dataUrlToFile(
      payload.imageDataUrl,
      `${payload.themeKey || "attention-random"}.jpg`,
    );
    await applyAttentionFile(
      randomFile,
      payload.imageDataUrl,
      payload.themeLabel ? `Случайное фото: ${payload.themeLabel}` : "Случайное фото",
    );
    attentionFeedbackEl.textContent = "";
    attentionFeedbackEl.className = "feedback";
  } catch (error) {
    attentionFeedbackEl.textContent = toAttentionErrorMessage(error);
    attentionFeedbackEl.className = "feedback bad";
  } finally {
    state.attention.randomLoading = false;
    syncAttentionDescribeAvailability();
  }
}

function applyAttentionFile(file, imageUrl, sourceLabel) {
  clearAttentionMedia();
  state.attention.fileName = file.name || "";
  state.attention.imageUrl = imageUrl;
  state.attention.file = file;
  state.attention.sourceLabel = sourceLabel || "Загруженное фото";
  state.attention.notes = "";
  state.attention.completed = false;
  state.attention.descriptionReady = false;
  state.attention.loadToken += 1;
  const currentLoadToken = state.attention.loadToken;
  return new Promise((resolve, reject) => {
    attentionPreviewEl.onload = () => {
      if (state.attention.loadToken !== currentLoadToken) return;
      state.attention.visible = true;
      showAttentionImage();
      setAttentionStage("prep");
      attentionFeedbackEl.textContent = "";
      attentionFeedbackEl.className = "feedback";
      syncAttentionDescribeAvailability();
      resolve();
    };
    attentionPreviewEl.onerror = () => reject(new Error("Не удалось загрузить фотографию."));
    attentionPreviewEl.src = imageUrl;
    attentionPreviewEl.hidden = false;
    attentionStageEl.hidden = false;
    attentionAnswerEl.value = "";
    attentionFeedbackEl.textContent = "";
    attentionFeedbackEl.className = "feedback";
    attentionCompareResultEl.hidden = true;
    attentionCompareResultEl.innerHTML = "";
    syncAttentionDescribeAvailability();
  });
}

function hideAttentionStage() {
  attentionStageEl.hidden = true;
  attentionPreviewEl.hidden = true;
  attentionPreviewEl.removeAttribute("src");
  attentionStageMessageEl.hidden = true;
  attentionStageMessageEl.textContent = "";
}

function showAttentionImage() {
  attentionStageEl.hidden = false;
  attentionPreviewEl.hidden = false;
  attentionStageMessageEl.hidden = true;
  attentionStageMessageEl.textContent = "";
}

function clearAttentionMedia() {
  stopAttentionTimer();
  clearAttentionHideTimer();
  revokeAttentionImageUrl();
  state.attention.fileName = "";
  state.attention.imageUrl = "";
  state.attention.file = null;
  state.attention.timeLeft = 0;
  state.attention.visible = false;
  state.attention.sourceLabel = "";
  state.attention.completed = false;
  state.attention.descriptionReady = false;
  state.attention.startedAt = null;
  hideAttentionStage();
  attentionAnswerEl.value = "";
  attentionCompareResultEl.hidden = true;
  attentionCompareResultEl.innerHTML = "";
}

async function startAttentionRound() {
  if (state.attention.randomLoading) return;
  if (!state.attention.imageUrl) {
    await loadRandomAttentionImage();
    if (!state.attention.imageUrl) return;
  }

  stopAttentionTimer();
  clearAttentionHideTimer();
  state.attention.timeLeft = getAttentionShowSeconds();
  state.attention.visible = true;
  setAttentionStage("task");
  showAttentionImage();
  startAttentionTimer();
  attentionFeedbackEl.textContent = "";
  attentionFeedbackEl.className = "feedback";
  syncAttentionDescribeAvailability();

  state.attention.hideTimerId = setTimeout(() => {
    hideAttentionImage();
  }, state.attention.timeLeft * 1000);
}

function hideAttentionImage() {
  if (!state.attention.imageUrl) return;
  clearAttentionHideTimer();
  state.attention.visible = false;
  attentionPreviewEl.hidden = true;
  attentionStageMessageEl.textContent = "Показ завершён";
  attentionStageMessageEl.hidden = false;
  attentionStageEl.hidden = false;
  syncAttentionDescribeAvailability();
  attentionAnswerEl.focus();
}

function startAttentionTimer() {
  state.attention.startedAt = Date.now();
}

function stopAttentionTimer() {
  if (state.attention.timerId) {
    clearInterval(state.attention.timerId);
    state.attention.timerId = null;
  }
  if (!state.attention.startedAt) return 0;
  const elapsedSec = (Date.now() - state.attention.startedAt) / 1000;
  state.attention.startedAt = null;
  return elapsedSec;
}

function clearAttentionHideTimer() {
  if (state.attention.hideTimerId) {
    clearTimeout(state.attention.hideTimerId);
    state.attention.hideTimerId = null;
  }
}

async function compareAttentionAnswer() {
  const notes = attentionAnswerEl.value.trim();
  if (!state.attention.file) {
    attentionFeedbackEl.textContent = "Сначала загрузи фотографию.";
    attentionFeedbackEl.className = "feedback bad";
    return;
  }
  if (!notes) {
    attentionFeedbackEl.textContent = "Сначала опиши, что ты заметил.";
    attentionFeedbackEl.className = "feedback bad";
    return;
  }
  if (state.attention.comparing) return;

  const tookSec = stopAttentionTimer();
  clearAttentionHideTimer();
  state.attention.comparing = true;
  state.attention.notes = notes;
  attentionCompareBtn.textContent = "Сравниваю...";
  attentionFeedbackEl.textContent = "";
  attentionCompareResultEl.hidden = true;
  attentionCompareResultEl.innerHTML = "";
  syncAttentionDescribeAvailability();

  try {
    const formData = new FormData();
    formData.append("image", state.attention.file);
    formData.append("notes", notes);
    formData.append("difficulty", attentionDifficultyEl.value);

    const response = await fetch("/api/compare-attention", {
      method: "POST",
      body: formData,
    });

    const payload = await parseJsonSafely(response);
    if (!response.ok) {
      throw new Error(payload?.error || "Не удалось сравнить ответ с фото.");
    }

    renderAttentionComparison(payload);
    state.attention.completed = true;
    const totalDetails = Number(payload?.totalDetails) || 0;
    const rememberedDetails = Number(payload?.rememberedDetails) || 0;
    const success = totalDetails > 0 && rememberedDetails === totalDetails;
    const difficulty = getExerciseDifficulty("attention");
    applyModeResult("attention", success, { count: rememberedDetails, total: totalDetails, timeSec: tookSec, difficulty });
    const attentionRecordTime = state.progress.attention?.[`bestTime_${difficulty}`];
    attentionFeedbackEl.innerHTML = `
      <span class="math-result-title">${success ? "Верно!" : "Неверно"}</span>
      <span class="math-result-answer">Внимательность: ${rememberedDetails} из ${totalDetails} деталей</span>
      ${success ? `<span class="math-result-details">
        <span class="math-result-stat math-result-time">
          <span>Время</span>
          <strong>${formatSeconds(tookSec)}</strong>
        </span>
        <span class="math-result-stat math-result-record">
          <span>Рекорд</span>
          <strong>${formatSeconds(attentionRecordTime)}</strong>
        </span>
      </span>` : ""}`;
    attentionFeedbackEl.className = `feedback ${success ? "ok" : "bad"}`;
    setAttentionStage("result");
  } catch (error) {
    attentionCompareResultEl.hidden = true;
    attentionCompareResultEl.innerHTML = "";
    attentionFeedbackEl.textContent = toAttentionErrorMessage(error);
    attentionFeedbackEl.className = "feedback bad";
  } finally {
    state.attention.comparing = false;
    attentionCompareBtn.textContent = attentionCompareDefaultLabel;
    syncAttentionDescribeAvailability();
  }
}

function renderAttentionComparison(result) {
  const totalDetails = Number(result?.totalDetails) || 0;
  const rememberedDetails = Number(result?.rememberedDetails) || 0;
  const matchedDetails = normalizeAttentionList(result?.matchedDetails);
  const missedDetails = normalizeAttentionList(result?.missedDetails);
  const uncertainDetails = normalizeAttentionList(result?.uncertainDetails);
  const missingCount = Math.max(totalDetails - rememberedDetails, 0);
  const shownMissedDetails = missedDetails.length
    ? missedDetails
    : missingCount ? [formatAttentionMissedFallback(missingCount)] : [];
  const extraDetails = normalizeAttentionList(result?.extraDetails);
  const analyzedImage = state.attention.imageUrl
    ? `<figure class="attention-compare-image"><img src="${escapeHtml(state.attention.imageUrl)}" alt="${escapeHtml(state.attention.sourceLabel || "Фото для упражнения на внимательность")}"></figure>`
    : "";
  attentionCompareResultEl.innerHTML = `
    <div class="attention-compare-head">
      <strong>Разбор упражнения</strong>
    </div>
    ${analyzedImage}
    <div class="attention-compare-grid">
      <section class="attention-compare-col">
        <h4>Ты заметил</h4>
        ${renderAttentionList(matchedDetails, "AI не выделил совпадающих деталей.")}
      </section>
      ${shownMissedDetails.length ? `<section class="attention-compare-col">
        <h4>Ты пропустил</h4>
        ${renderAttentionList(shownMissedDetails, "")}
      </section>` : ""}
      ${uncertainDetails.length ? `<section class="attention-compare-col">
        <h4>Спорные детали</h4>
        ${renderAttentionList(uncertainDetails, "")}
      </section>` : ""}
      <section class="attention-compare-col">
        <h4>Лишнее</h4>
        ${renderAttentionList(extraDetails, "Лишних деталей нет.")}
      </section>
    </div>
  `;
  attentionCompareResultEl.hidden = false;
}

function renderAttentionList(items, emptyText) {
  if (!items.length) return `<p class="attention-compare-empty">${escapeHtml(emptyText)}</p>`;
  return `<ul class="attention-compare-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function normalizeAttentionList(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => String(item || "").trim())
    .filter(Boolean);
}

function formatAttentionMissedFallback(count) {
  const detailWord = count === 1 ? "деталь" : count >= 2 && count <= 4 ? "детали" : "деталей";
  return `Ещё ${count} ${detailWord} на фото.`;
}

function stopAttentionExercise({ record = true } = {}) {
  const hadActive =
    Boolean(state.attention.file)
    || Boolean(state.attention.imageUrl)
    || Boolean(state.attention.startedAt)
    || state.attention.visible
    || state.attention.loadingDescription
    || state.attention.comparing
    || state.attention.randomLoading
    || state.attention.completed;
  stopAttentionTimer();
  clearAttentionHideTimer();
  revokeAttentionImageUrl();
  state.attention.fileName = "";
  state.attention.imageUrl = "";
  state.attention.file = null;
  state.attention.timeLeft = 0;
  state.attention.visible = false;
  state.attention.startedAt = null;
  state.attention.notes = "";
  state.attention.loadingDescription = false;
  state.attention.comparing = false;
  state.attention.randomLoading = false;
  state.attention.sourceLabel = "";
  state.attention.completed = false;
  state.attention.descriptionReady = false;
  setAttentionStage("prep");
  state.attention.loadToken += 1;
  hideAttentionStage();
  attentionFeedbackEl.textContent = "";
  attentionAnswerEl.value = "";
  attentionCompareResultEl.hidden = true;
  attentionCompareResultEl.innerHTML = "";
  attentionCompareBtn.textContent = attentionCompareDefaultLabel;
  if (hadActive && record) {
    recordStoppedExercise("attention");
    attentionFeedbackEl.textContent = "";
    attentionFeedbackEl.className = "feedback";
  }
  syncAttentionDescribeAvailability();
}

function revokeAttentionImageUrl() {
  if (state.attention.imageUrl?.startsWith("blob:")) {
    URL.revokeObjectURL(state.attention.imageUrl);
  }
}

const schulteDifficultyEl = document.getElementById("schulte-difficulty");
const schulteSymbolModeEl = document.getElementById("schulte-symbol-mode");
const schultePreviewSizeEl = document.getElementById("schulte-preview-size");
const schultePreviewElementsEl = document.getElementById("schulte-preview-elements");
const schultePreviewExamplesEl = document.getElementById("schulte-preview-examples");
const schulteStartBtn = document.getElementById("schulte-start");
const schulteNextEl = document.getElementById("schulte-next");
const schulteTimerEl = document.getElementById("schulte-timer");
const schulteBestTimeEl = document.getElementById("schulte-best-time");
const schulteBoardWrapEl = document.getElementById("schulte-board-wrap");
const schulteBoardEl = document.getElementById("schulte-board");
const schulteNextSymbolBtnEl = document.getElementById("schulte-next-symbol");
const schulteFeedbackEl = document.getElementById("schulte-feedback");
const schulteStopBtn = document.getElementById("schulte-stop");
const schulteAgainBtn = document.getElementById("schulte-again");

schulteStartBtn.addEventListener("click", startSchulteRound);
schulteNextSymbolBtnEl.addEventListener("click", skipToNextSchulteSymbol);
schulteStopBtn.addEventListener("click", stopSchulteExercise);
schulteAgainBtn.addEventListener("click", () => {
  if (!returnFromTrainingPlanExercise("schulte")) resetSchulteExercise();
});
schulteDifficultyEl.addEventListener("change", () => { updateSchulteDifficultyPreview(); updateSchulteBestTime(); });
schulteSymbolModeEl.addEventListener("change", updateSchulteDifficultyPreview);

function getSchulteConfig() {
  const presets = {
    easy: { size: 4 },
    medium: { size: 5 },
    hard: { size: 6 },
  };
  const preset = presets[schulteDifficultyEl.value] || presets.easy;
  const isTrainingPlanSchulte = trainingPlanSession.active
    && trainingPlanSession.currentExercise === "schulte";
  const symbolMode = isTrainingPlanSchulte ? "mixed" : schulteSymbolModeEl.value;
  return {
    ...preset,
    useLetters: symbolMode !== "numbers",
    symbolMode,
  };
}

const schulteDifficultyPreviews = {
  easy: {
    size: "4 × 4",
    cells: "16",
    numberExamples: ["1", "8", "16"],
    mixedExamples: ["1", "А", "8"],
    letterExamples: ["А", "З", "П"],
  },
  medium: {
    size: "5 × 5",
    cells: "25",
    numberExamples: ["1", "13", "25"],
    mixedExamples: ["1", "А", "12"],
    letterExamples: ["А", "М", "У"],
  },
  hard: {
    size: "6 × 6",
    cells: "36",
    numberExamples: ["1", "18", "36"],
    mixedExamples: ["1", "А", "18"],
    letterExamples: ["А", "Р", "Я"],
  },
};

function updateSchulteDifficultyPreview() {
  const preview = schulteDifficultyPreviews[schulteDifficultyEl.value] || schulteDifficultyPreviews.easy;
  const symbolMode = schulteSymbolModeEl.value;
  const createPill = (text) => {
    const element = document.createElement("span");
    element.textContent = text;
    return element;
  };
  schultePreviewSizeEl.replaceChildren(createPill(preview.size));
  const modeLabel = symbolMode === "mixed" ? "Числа и буквы" : symbolMode === "letters" ? "Только буквы" : "Только числа";
  schultePreviewElementsEl.replaceChildren(createPill(modeLabel));
  const examples = symbolMode === "mixed"
    ? preview.mixedExamples
    : symbolMode === "letters" ? preview.letterExamples : preview.numberExamples;
  schultePreviewExamplesEl.replaceChildren(...examples.map(createPill));
}

function startSchulteRound() {
  stopSchulteTimer();
  const config = getSchulteConfig();
  state.schulte.size = config.size;
  state.schulte.useLetters = config.useLetters;
  state.schulte.symbolMode = config.symbolMode;
  state.schulte.values = shuffle(
    Array.from({ length: state.schulte.size * state.schulte.size }, (_, index) => index + 1),
  );
  state.schulte.nextValue = 1;
  state.schulte.errors = 0;
  state.schulte.active = true;
  schulteFeedbackEl.textContent = "";
  schulteFeedbackEl.className = "feedback";
  renderSchulteBoard();
  startSchulteTimer();
  setSchulteStage("task");
  syncSchulteControls();
}

function renderSchulteBoard() {
  schulteBoardEl.dataset.size = String(state.schulte.size);
  schulteBoardEl.innerHTML = "";

  if (!state.schulte.values.length) {
    schulteBoardWrapEl.hidden = true;
    schulteBoardEl.hidden = true;
    schulteNextEl.hidden = true;
    schulteNextEl.textContent = `${getSchulteNextLabel()}: --`;
    return;
  }

  schulteBoardWrapEl.hidden = false;
  schulteBoardEl.hidden = false;
  schulteBoardEl.classList.remove("is-empty", "challenge", "challenge-hint");

  state.schulte.values.forEach((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "schulte-cell";
    button.dataset.value = String(value);
    const displayValue = formatSchulteValue(value);
    button.textContent = displayValue;
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-label", state.schulte.useLetters ? `Буква ${displayValue}` : `Число ${value}`);
    button.addEventListener("click", () => handleSchulteCellClick(button));
    schulteBoardEl.appendChild(button);
  });

  updateSchulteProgress();
}

function handleSchulteCellClick(button) {
  if (!state.schulte.active) return;

  const value = Number(button.dataset.value);
  if (value !== state.schulte.nextValue) {
    state.schulte.errors += 1;
    button.classList.remove("is-wrong");
    void button.offsetWidth;
    button.classList.add("is-wrong");
    window.setTimeout(() => {
      button.classList.remove("is-wrong");
    }, 260);
    return;
  }

  button.disabled = true;
  button.classList.add("is-found");
  state.schulte.nextValue += 1;

  const total = state.schulte.size * state.schulte.size;
  if (state.schulte.nextValue > total) {
    finishSchulteRound();
    return;
  }

  updateSchulteProgress();
}

function skipToNextSchulteSymbol() {
  if (!state.schulte.active) return;
  const nextCell = schulteBoardEl.querySelector(`[data-value="${state.schulte.nextValue}"]`);
  if (!nextCell) return;
  state.schulte.errors += 1;
  handleSchulteCellClick(nextCell);
}

function finishSchulteRound(endedEarly = false) {
  const tookSec = stopSchulteTimer();
  const found = Math.max(0, state.schulte.nextValue - 1);
  const total = state.schulte.size * state.schulte.size;
  const success = !endedEarly && state.schulte.errors === 0;
  state.schulte.active = false;
  updateSchulteProgress(true);
  const difficulty = getExerciseDifficulty("schulte");
  applyModeResult("schulte", success, {
    size: state.schulte.size,
    timeSec: tookSec,
    errors: state.schulte.errors,
    difficulty,
  });
  const bestTimeSec = getModeBestTime("schulte", difficulty);
  schulteFeedbackEl.innerHTML = `
    <span class="math-result-title">${endedEarly ? "Упражнение завершено" : success ? "Верно!" : "Неверно"}</span>
    <span class="math-result-answer">${endedEarly
      ? `Найдено ${found} из ${total} ячеек`
      : success
      ? "Таблица пройдена без ошибок"
      : `Таблица пройдена с ${state.schulte.errors} ${formatSchulteErrorWord(state.schulte.errors)}`}</span>
    ${success ? `<span class="math-result-details">
      <span class="math-result-stat math-result-time">
        <span>Время</span>
        <strong>${formatSeconds(tookSec)}</strong>
      </span>
      <span class="math-result-stat math-result-record">
        <span>Рекорд</span>
        <strong>${formatSeconds(bestTimeSec)}</strong>
      </span>
    </span>` : ""}
  `;
  schulteFeedbackEl.className = `feedback ${success ? "ok" : "bad"}`;
  setSchulteStage("result");
  updateTrainingPlanResultAction("schulte", schulteAgainBtn);
  syncSchulteControls();
}

function formatSchulteErrorWord(count) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  return mod10 === 1 && mod100 !== 11 ? "ошибкой" : "ошибками";
}

function startSchulteTimer() {
  state.schulte.startedAt = Date.now();
  schulteTimerEl.textContent = "Таймер: 0.0с";
  if (state.schulte.timerId) clearInterval(state.schulte.timerId);
  state.schulte.timerId = setInterval(() => {
    if (!state.schulte.startedAt) return;
    const elapsedSec = (Date.now() - state.schulte.startedAt) / 1000;
    schulteTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  }, 100);
}

function stopSchulteTimer() {
  if (state.schulte.timerId) {
    clearInterval(state.schulte.timerId);
    state.schulte.timerId = null;
  }
  if (!state.schulte.startedAt) return 0;
  const elapsedSec = (Date.now() - state.schulte.startedAt) / 1000;
  state.schulte.startedAt = null;
  schulteTimerEl.textContent = `Таймер: ${elapsedSec.toFixed(1)}с`;
  return elapsedSec;
}

function updateSchulteProgress(isCompleted = false) {
  const label = getSchulteNextLabel();
  const value = isCompleted || !state.schulte.values.length
    ? "--"
    : formatSchulteValue(state.schulte.nextValue);
  schulteNextEl.hidden = isCompleted || !state.schulte.active || !state.schulte.values.length;
  schulteNextEl.textContent = `${label}: ${value}`;
}

function getSchulteNextLabel() {
  if (state.schulte.symbolMode === "letters") return "Следующая буква";
  return state.schulte.useLetters ? "Следующий символ" : "Следующее число";
}

function formatSchulteValue(value) {
  if (!state.schulte.useLetters) return String(value);
  const russianAlphabet = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ";
  if (state.schulte.symbolMode === "letters") return russianAlphabet[value - 1] || String(value);
  if (value % 2 === 1) return String(Math.ceil(value / 2));
  return russianAlphabet[value / 2 - 1] || String(value);
}

function resetSchulteExercise() {
  stopSchulteTimer();
  const config = getSchulteConfig();
  state.schulte.size = config.size;
  state.schulte.useLetters = config.useLetters;
  state.schulte.symbolMode = config.symbolMode;
  state.schulte.values = [];
  state.schulte.nextValue = 1;
  state.schulte.errors = 0;
  state.schulte.active = false;
  schulteTimerEl.textContent = "Таймер: 0.0с";
  renderSchulteBoard();
  schulteFeedbackEl.textContent = "";
  schulteFeedbackEl.className = "feedback";
  setSchulteStage("prep");
  syncSchulteControls();
  schulteStartBtn.focus();
}

function stopSchulteExercise() {
  const hadActive = state.schulte.active || Boolean(state.schulte.startedAt);
  stopSchulteTimer();
  const config = getSchulteConfig();
  state.schulte.size = config.size;
  state.schulte.useLetters = config.useLetters;
  state.schulte.symbolMode = config.symbolMode;
  state.schulte.values = [];
  state.schulte.nextValue = 1;
  state.schulte.errors = 0;
  state.schulte.active = false;
  schulteFeedbackEl.textContent = "";
  schulteFeedbackEl.className = "feedback";
  schulteTimerEl.textContent = "Таймер: 0.0с";
  renderSchulteBoard();
  if (hadActive) recordStoppedExercise("schulte");
  setSchulteStage("prep");
  syncSchulteControls();
}

function setSchulteStage(stage) {
  const schultePanelEl = document.getElementById("schulte-panel");
  schultePanelEl.classList.remove("schulte-stage-prep", "schulte-stage-task", "schulte-stage-result");
  schultePanelEl.classList.add(`schulte-stage-${stage}`);
  state.schulte.stage = stage;
  setTrainerStage(stage === "prep" ? 1 : stage === "task" ? 2 : 3);
}

function syncSchulteControls() {
  schulteStartBtn.disabled = state.schulte.active;
  schulteDifficultyEl.disabled = state.schulte.active;
  schulteSymbolModeEl.disabled = state.schulte.active;
  schulteStopBtn.disabled = !state.schulte.active && !state.schulte.startedAt;
}

let progressResetMode = "all";
const progressResetDialog = document.getElementById("progress-reset-dialog");
const progressResetMessage = document.getElementById("progress-reset-message");

document.getElementById("reset-progress").addEventListener("click", () => {
  progressResetMode = document.getElementById("progress-mode").value;
  const selectedOption = document.querySelector(`#progress-mode option[value="${progressResetMode}"]`);
  const selectedLabel = selectedOption?.textContent?.trim() || "выбранного упражнения";
  progressResetMessage.textContent = progressResetMode === "all"
    ? "Будет удалена статистика и история попыток всех упражнений."
    : `Будет удалена статистика и история попыток упражнения «${selectedLabel}».`;
  progressResetDialog.showModal();
});

function closeProgressResetDialog() {
  progressResetDialog.close();
}

document.getElementById("progress-reset-cancel").addEventListener("click", closeProgressResetDialog);
document.getElementById("progress-reset-close").addEventListener("click", closeProgressResetDialog);
progressResetDialog.addEventListener("click", (event) => {
  if (event.target === progressResetDialog) closeProgressResetDialog();
});

document.getElementById("progress-reset-confirm").addEventListener("click", async () => {
  closeProgressResetDialog();
  const selectedMode = progressResetMode;

  if (selectedMode !== "all") {
    state.progress[selectedMode] = structuredClone(defaults[selectedMode]);
    state.progress.sessions = state.progress.sessions.filter((entry) => entry.mode !== selectedMode);
    persist();
    await deleteRemoteProgress(selectedMode);
    refreshProgressUi();
    return;
  }

  stopMathTimer();
  stopNumberTimer();
  stopWordTimer();
  stopAttentionExercise();
  stopAssessmentExercise({ returnHome: false });
  resetSchulteExercise();
  mathTimerEl.textContent = "Таймер: 0.0с";
  numTimerEl.textContent = "Таймер: 0.0с";
  state.numbers.totalRounds = getNumberSeriesConfig().totalRounds;
  numSeriesProgressEl.textContent = `Ряд: 0/${state.numbers.totalRounds}`;
  wordTimerEl.textContent = "Таймер: 0.0с";
  state.progress = structuredClone(defaults);
  persist();
  await deleteRemoteProgress();
  refreshProgressUi();
  renderProgress();
});

document.getElementById("progress-mode").addEventListener("change", renderProgress);

function applyModeResult(mode, success, extra = {}) {
  const activeTask = trainingPlanSession.active && extra.source !== "assessment"
    ? dailyTrainingPlan?.tasks.find((task) => task.exercise === trainingPlanSession.currentExercise)
    : null;
  const isPlanAttempt = activeTask?.progressMode === mode && !activeTask.done;
  const score = isPlanAttempt ? { ...extra, trainingPlan: true } : extra;
  const completedAt = new Date().toISOString();
  addResultToProgress(state.progress, mode, success, score, completedAt);

  persist();
  void saveRemoteAttempt(mode, success, score, completedAt);
  if (isPlanAttempt) markTrainingPlanTaskComplete(mode, success);
  updateMathBestTime();
  updateNumberBestTime();
  updateWordBestTime();
  updateSchulteBestTime();
  renderProgress();
  renderCognitiveProfile();
}

function recordStoppedExercise(mode) {
  const bucket = state.progress[mode];
  if (!bucket) return;
  bucket.stopped = (bucket.stopped || 0) + 1;
  getStandaloneProgressBucket(bucket).stopped += 1;
  persist();
  renderProgress();
  saveRemoteAttempt(mode, false, { difficulty: getExerciseDifficulty(mode), status: "stopped" });
}

function getStandaloneProgressBucket(bucket) {
  if (!bucket) return null;
  bucket.training ||= {
    attempts: 0,
    correct: 0,
    stopped: 0,
    streak: 0,
    bestStreak: 0,
    bestTimeSec: null,
    bestTimeByDifficulty: {},
  };
  bucket.training.bestTimeByDifficulty ||= {};
  return bucket.training;
}

function addResultToProgress(progress, mode, success, extra = {}, at = new Date().toISOString()) {
  const bucket = progress[mode];
  const training = getStandaloneProgressBucket(bucket);
  bucket.attempts += 1;
  if (success) {
    bucket.correct += 1;
    bucket.streak += 1;
    bucket.bestStreak = Math.max(bucket.bestStreak || 0, bucket.streak);
  } else {
    bucket.streak = 0;
  }

  if (extra.source !== "assessment") {
    training.attempts += 1;
    if (success) {
      training.correct += 1;
      training.streak += 1;
      training.bestStreak = Math.max(training.bestStreak || 0, training.streak);
    } else {
      training.streak = 0;
    }
    if (success && Number.isFinite(extra.timeSec) && extra.timeSec > 0) {
      const difficulty = extra.difficulty || "unknown";
      const previousBest = training.bestTimeByDifficulty[difficulty] ?? Number.POSITIVE_INFINITY;
      training.bestTimeByDifficulty[difficulty] = Math.min(previousBest, extra.timeSec);
      training.bestTimeSec = Math.min(training.bestTimeSec ?? Number.POSITIVE_INFINITY, extra.timeSec);
    }
  }

  if (success && extra.timeSec) {
    const difficulty = extra.difficulty || "unknown";
    bucket.bestTimeByDifficulty ||= {};
    const previousDifficultyBest = bucket.bestTimeByDifficulty[difficulty] ?? Number.POSITIVE_INFINITY;
    bucket.bestTimeByDifficulty[difficulty] = Math.min(previousDifficultyBest, extra.timeSec);
  }

  if (mode === "numbers") {
    bucket.bestLength = Math.max(bucket.bestLength || 0, extra.span || 0);
    if (success && extra.timeSec) {
      const prev = bucket.bestTimeSec ?? Number.POSITIVE_INFINITY;
      bucket.bestTimeSec = Math.min(prev, extra.timeSec);
      updateNumberBestTime();
    }
  }
  if (mode === "math" && success) {
    if (extra.timeSec) {
      const prev = bucket.bestTimeSec ?? Number.POSITIVE_INFINITY;
      bucket.bestTimeSec = Math.min(prev, extra.timeSec);
      updateMathBestTime();
    }
  }
  if (mode === "words" && success) {
    bucket.bestCount = Math.max(bucket.bestCount || 0, extra.count || 0);
    if (extra.timeSec) {
      const prev = bucket.bestTimeSec ?? Number.POSITIVE_INFINITY;
      bucket.bestTimeSec = Math.min(prev, extra.timeSec);
      updateWordBestTime();
    }
  }
  if (mode === "guess-word" && success && extra.timeSec) {
    const prev = bucket.bestTimeSec ?? Number.POSITIVE_INFINITY;
    bucket.bestTimeSec = Math.min(prev, extra.timeSec);
  }
  if (mode === "what-word" && success && extra.timeSec) {
    const prev = bucket.bestTimeSec ?? Number.POSITIVE_INFINITY;
    bucket.bestTimeSec = Math.min(prev, extra.timeSec);
  }
  if (mode === "balda" && success && extra.timeSec) {
    const prev = bucket.bestTimeSec ?? Number.POSITIVE_INFINITY;
    bucket.bestTimeSec = Math.min(prev, extra.timeSec);
  }
  if (mode === "attention" && success && extra.timeSec) {
    const count = extra.count || 0;
    const total = extra.total || 0;
    const difficulty = extra.difficulty || "unknown";
    const levelCountKey = `bestCount_${difficulty}`;
    const levelTotalKey = `bestTotal_${difficulty}`;
    const levelTimeKey = `bestTime_${difficulty}`;
    const isBetterScore = count > (bucket[levelCountKey] || 0);
    const isSameScoreFaster = count === (bucket[levelCountKey] || 0)
      && (bucket[levelTimeKey] == null || extra.timeSec < bucket[levelTimeKey]);
    if (isBetterScore || isSameScoreFaster) {
      bucket[levelCountKey] = count;
      bucket[levelTotalKey] = total;
      bucket[levelTimeKey] = extra.timeSec;
    }
  }
  if (mode === "schulte" && success) {
    bucket.bestSize = Math.max(bucket.bestSize || 0, extra.size || 0);
    if (extra.timeSec) {
      const prev = bucket.bestTimeSec ?? Number.POSITIVE_INFINITY;
      bucket.bestTimeSec = Math.min(prev, extra.timeSec);
      updateSchulteBestTime();
    }
  }

  const source = extra.source || "trainer";
  progress.sessions.unshift({
    mode,
    success,
    at,
    timeSec: Number.isFinite(extra.timeSec) ? extra.timeSec : null,
    score: extra.span || extra.count || extra.size || null,
    difficulty: extra.difficulty || null,
    source,
    ...(extra.trainingPlan === true ? { trainingPlan: true } : {}),
  });
  let sameSourceCount = 0;
  progress.sessions = progress.sessions.filter((entry) => {
    if ((entry.source || "trainer") !== source) return true;
    sameSourceCount += 1;
    return sameSourceCount <= 20;
  });
}

function mergeCachedBestRecords(remoteProgress, cachedProgress) {
  Object.entries(defaults).forEach(([mode, template]) => {
    if (!template || typeof template !== "object" || mode === "sessions" || mode === "exam") return;
    const target = remoteProgress[mode];
    const cached = cachedProgress?.[mode];
    if (!target || !cached) return;

    target.bestTimeByDifficulty ||= {};
    Object.entries(cached.bestTimeByDifficulty || {}).forEach(([difficulty, time]) => {
      if (!Number.isFinite(Number(time))) return;
      target.bestTimeByDifficulty[difficulty] = Math.min(
        Number(target.bestTimeByDifficulty[difficulty]) || Number.POSITIVE_INFINITY,
        Number(time),
      );
    });

    Object.entries(cached).forEach(([key, value]) => {
      if (!/^bestTime_/.test(key) || !Number.isFinite(Number(value))) return;
      const current = Number(target[key]);
      target[key] = Number.isFinite(current) ? Math.min(current, Number(value)) : Number(value);
    });

    if (Number.isFinite(Number(cached.bestTimeSec))) {
      const current = Number(target.bestTimeSec);
      target.bestTimeSec = Number.isFinite(current)
        ? Math.min(current, Number(cached.bestTimeSec))
        : Number(cached.bestTimeSec);
    }

    if (mode === "attention") {
      ["easy", "medium", "hard"].forEach((difficulty) => {
        const countKey = `bestCount_${difficulty}`;
        const totalKey = `bestTotal_${difficulty}`;
        const timeKey = `bestTime_${difficulty}`;
        if ((cached[countKey] || 0) > (target[countKey] || 0)) {
          target[countKey] = cached[countKey];
          target[totalKey] = cached[totalKey];
          target[timeKey] = cached[timeKey];
        }
      });
    }
  });
}

async function saveRemoteAttempt(mode, success, score, createdAt = new Date().toISOString()) {
  const auth = window.mnemonicAuth;
  const user = auth?.getUser();
  const attempt = {
    id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    userId: user?.id || null,
    exercise: mode,
    success,
    score: { ...(score && typeof score === "object" ? score : {}), difficulty: score?.difficulty || getExerciseDifficulty(mode) },
    createdAt,
  };
  const queue = loadPendingAttempts(attempt.userId);
  queue.push(attempt);
  storePendingAttempts(attempt.userId, queue);
  if (user) {
    await flushPendingAttempts(user, auth.client);
    // A concurrent flush may have started before this attempt was queued.
    // Drain once more after it settles so late assessment records are sent too.
    if (loadPendingAttempts(user.id).length || loadPendingAttempts(null).length) {
      await flushPendingAttempts(user, auth.client);
    }
  }
}

function pendingAttemptsStorageKey(userId = null) {
  return userId ? `${PENDING_ATTEMPTS_KEY}_${userId}` : PENDING_ATTEMPTS_KEY;
}

function loadPendingAttempts(userId = null) {
  try {
    const pending = JSON.parse(localStorage.getItem(pendingAttemptsStorageKey(userId)) || "[]");
    return Array.isArray(pending) ? pending : [];
  } catch {
    return [];
  }
}

function storePendingAttempts(userId, attempts) {
  const key = pendingAttemptsStorageKey(userId);
  if (attempts.length) localStorage.setItem(key, JSON.stringify(attempts));
  else localStorage.removeItem(key);
}

const pendingAttemptFlushes = new Map();

function flushPendingAttempts(user, client) {
  if (!user) return Promise.resolve();
  if (pendingAttemptFlushes.has(user.id)) return pendingAttemptFlushes.get(user.id);

  const flush = (async () => {
    const queued = [
      ...loadPendingAttempts(user.id),
      ...loadPendingAttempts(null).map((attempt) => ({ ...attempt, userId: user.id })),
    ];
    if (!queued.length) return;

    const pendingIds = new Set(queued.map((attempt) => attempt.id));
    storePendingAttempts(user.id, queued);
    storePendingAttempts(null, []);

    for (const attempt of queued) {
      const { data: existing, error: lookupError } = await client
        .from("attempts")
        .select("score")
        .eq("user_id", user.id)
        .eq("exercise", attempt.exercise)
        .contains("score", { clientAttemptId: attempt.id })
        .maybeSingle();

      if (lookupError) {
        console.error("Не удалось проверить сохранение попытки:", lookupError.message);
        continue;
      }
      if (existing) {
        pendingIds.delete(attempt.id);
        continue;
      }

      const { error } = await client.from("attempts").insert({
        user_id: user.id,
        exercise: attempt.exercise,
        success: attempt.success,
        score: { ...attempt.score, clientAttemptId: attempt.id },
        created_at: attempt.createdAt,
      });
      if (error) console.error("Не удалось сохранить попытку:", error.message);
      else pendingIds.delete(attempt.id);
    }

    const newlyQueued = loadPendingAttempts(user.id).filter((attempt) => !queued.some((processed) => processed.id === attempt.id));
    storePendingAttempts(user.id, [
      ...queued.filter((attempt) => pendingIds.has(attempt.id)),
      ...newlyQueued,
    ]);
  })().finally(() => pendingAttemptFlushes.delete(user.id));

  pendingAttemptFlushes.set(user.id, flush);
  return flush;
}

function getExerciseDifficulty(mode) {
  const ids = { math: "math-difficulty", numbers: "num-difficulty", words: "word-level", "guess-word": "guess-word-percent", "what-word": "what-word-difficulty", balda: "balda-difficulty", attention: "attention-difficulty", schulte: "schulte-difficulty" };
  const value = document.getElementById(ids[mode])?.value;
  if (!value) return "unknown";
  if (mode === "numbers") return getNumberRecordDifficulty();
  if (mode === "guess-word") return ({ 60: "easy", 65: "medium", 70: "hard" })[Number(value)] || "unknown";
  if (mode === "math") return ({ easy: "easy", hard: "medium", medium: "hard", expert: "expert" })[value] || "unknown";
  return value;
}

async function deleteRemoteProgress(mode = null) {
  const auth = window.mnemonicAuth;
  const user = auth?.getUser();
  if (!user) return;

  let query = auth.client.from("attempts").delete().eq("user_id", user.id);
  if (mode) query = query.eq("exercise", mode);
  const { error } = await query;
  if (error) console.error("Не удалось сбросить прогресс аккаунта:", error.message);
}

let progressSyncGeneration = 0;

async function syncProgressForUser(user) {
  const generation = ++progressSyncGeneration;
  if (!user || !window.mnemonicAuth) {
    state.progress = loadProgress();
    refreshProgressUi();
    return;
  }

  const auth = window.mnemonicAuth;
  await flushPendingAttempts(user, auth.client);
  const cachedUserProgress = loadProgress(`${STORAGE_KEY}_${user.id}`);
  const migrationKey = `mnemonic_lab_migrated_${user.id}`;
  let { data: rows, error } = await auth.client
    .from("attempts")
    .select("exercise, success, score, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Не удалось загрузить прогресс:", error.message);
    return;
  }
  if (generation !== progressSyncGeneration || auth.getUser()?.id !== user.id) return;

  const assessmentEvents = [
    ...rows
      .filter((row) => ["assessment-completed", "assessment-cooldown-reset"].includes(row.exercise))
      .map((row) => ({ type: row.exercise, time: Date.parse(row.created_at), score: row.score })),
    ...loadPendingAttempts(user.id)
      .filter((attempt) => ["assessment-completed", "assessment-cooldown-reset"].includes(attempt.exercise))
      .map((attempt) => ({ type: attempt.exercise, time: Date.parse(attempt.createdAt), score: attempt.score })),
  ].filter((event) => Number.isFinite(event.time)).sort((a, b) => a.time - b.time);
  const latestAssessmentEvent = assessmentEvents.at(-1);
  hasPreviousAssessment = assessmentEvents.some((event) => event.type === "assessment-completed");
  const latestAssessmentWithScores = [...assessmentEvents].reverse().find((event) =>
    event.type === "assessment-completed" && event.score?.assessmentScores && typeof event.score.assessmentScores === "object",
  );
  let localDemoScores = null;
  if (isAssessmentTestUser(user)) {
    try {
      localDemoScores = JSON.parse(localStorage.getItem(assessmentDemoScoresKey(user.id)) || "null");
    } catch {
      localDemoScores = null;
    }
  }
  let localAssessmentScores = null;
  try {
    localAssessmentScores = JSON.parse(localStorage.getItem(assessmentScoresKey(user.id)) || "null");
  } catch {
    localAssessmentScores = null;
  }
  previousAssessmentScores = latestAssessmentWithScores?.score.assessmentScores || localDemoScores || localAssessmentScores;
  const localCompletionTime = getAssessmentCompletionTime(user) || 0;
  assessmentLastCompletedAt = latestAssessmentEvent
    ? latestAssessmentEvent.type === "assessment-cooldown-reset"
      ? latestAssessmentEvent.time - ASSESSMENT_COOLDOWN_MS
      : latestAssessmentEvent.time
    : localCompletionTime || null;
  assessmentCompletionUserId = user.id;
  if (assessmentLastCompletedAt) {
    try {
      localStorage.setItem(`mnemonic_lab_assessment_completed_${user.id}`, String(assessmentLastCompletedAt));
    } catch (storageError) {
      console.warn("Не удалось сохранить локальное время оценки:", storageError);
    }
  }
  syncAssessmentAccess(user);
  rows = rows.filter((row) => !["assessment-completed", "assessment-cooldown-reset"].includes(row.exercise));

  const localProgress = loadProgress(STORAGE_KEY);
  if (!rows.length && localProgress.sessions.length && !localStorage.getItem(migrationKey)) {
    const legacyRows = localProgress.sessions.map((entry) => ({
      user_id: user.id,
      exercise: entry.mode,
      success: Boolean(entry.success),
      score: {
        ...(entry.score == null ? {} : { value: entry.score }),
        ...(entry.trainingPlan === true ? { trainingPlan: true } : {}),
      },
      created_at: entry.at,
    }));
    const migration = await auth.client.from("attempts").insert(legacyRows);
    if (!migration.error) {
      localStorage.setItem(migrationKey, "1");
      rows = legacyRows;
    } else {
      console.error("Не удалось перенести локальный прогресс:", migration.error.message);
    }
  }

  const remoteProgress = structuredClone(defaults);
  rows.forEach((row) => {
    const score = row.score && typeof row.score === "object" ? row.score : {};
    if (score.status === "stopped") {
      if (remoteProgress[row.exercise]) {
        remoteProgress[row.exercise].stopped += 1;
        if (score.source !== "assessment") getStandaloneProgressBucket(remoteProgress[row.exercise]).stopped += 1;
      }
      return;
    }
    addResultToProgress(remoteProgress, row.exercise, Boolean(row.success), score, row.created_at);
  });
  loadPendingAttempts(user.id).forEach((attempt) => {
    if (["assessment-completed", "assessment-cooldown-reset"].includes(attempt.exercise)) return;
    if (attempt.score?.status === "stopped") {
      if (remoteProgress[attempt.exercise]) {
        remoteProgress[attempt.exercise].stopped += 1;
        if (attempt.score?.source !== "assessment") getStandaloneProgressBucket(remoteProgress[attempt.exercise]).stopped += 1;
      }
      return;
    }
    if (remoteProgress[attempt.exercise]) {
      addResultToProgress(remoteProgress, attempt.exercise, Boolean(attempt.success), attempt.score, attempt.createdAt);
    }
  });
  mergeCachedBestRecords(remoteProgress, cachedUserProgress);
  if (generation !== progressSyncGeneration || auth.getUser()?.id !== user.id) return;
  state.progress = remoteProgress;
  claimGuestAssessment(user);
  persist();
  refreshProgressUi();
  renderCognitiveProfile();
  const guestSignupCopy = document.getElementById("assessment-signup-copy");
  if (guestSignupCopy) {
    guestSignupCopy.remove();
    document.getElementById("assessment-back").textContent = "Перейти к плану";
  }
}

function refreshProgressUi() {
  updateMathBestTime();
  updateNumberBestTime();
  updateWordBestTime();
  updateSchulteBestTime();
  renderProgress();
  renderCognitiveProfile();
}

async function loadLeaderboard() {
  const statusEl = document.getElementById("leaderboard-status");
  const listEl = document.getElementById("leaderboard-list");
  statusEl.textContent = "Загружаю рейтинг…";
  listEl.replaceChildren();
  const auth = window.mnemonicAuth;
  if (!auth || !auth.getUser()) {
    statusEl.textContent = "Рейтинг будет доступен после подключения аккаунтов.";
    return;
  }
  let [profilesResult, attemptsResult] = await Promise.all([
    auth.client.from("profiles").select("id, display_name, email"),
    auth.client.from("attempts").select("user_id, exercise, success, score, created_at"),
  ]);
  if (!attemptsResult.error && !(attemptsResult.data || []).length) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    [profilesResult, attemptsResult] = await Promise.all([
      auth.client.from("profiles").select("id, display_name, email"),
      auth.client.from("attempts").select("user_id, exercise, success, score, created_at"),
    ]);
  }
  if (profilesResult.error || attemptsResult.error) {
    statusEl.textContent = "Не удалось загрузить рейтинг. Войди в аккаунт и попробуй ещё раз.";
    return;
  }
  const names = new Map((profilesResult.data || []).map((profile) => [profile.id, profile.display_name || profile.email?.split("@")[0] || "Участник"]));
  const exerciseFilter = document.getElementById("leaderboard-exercise")?.value || "all";
  const difficultyFilter = document.getElementById("leaderboard-difficulty")?.value || "all";
  const ranking = new Map();
  (attemptsResult.data || []).forEach((attempt) => {
    const score = normalizeAttemptScore(attempt.score);
    if (score.status === "stopped") return;
    const difficulty = score.difficulty || attempt.difficulty || "unknown";
    if (exerciseFilter !== "all" && attempt.exercise !== exerciseFilter) return;
    if (difficultyFilter !== "all" && difficulty !== difficultyFilter) return;
    if (!attempt.success) return;
    const timeSec = Number(score.timeSec);
    if (!Number.isFinite(timeSec) || timeSec <= 0) return;
    const row = ranking.get(attempt.user_id) || { bestTime: Infinity };
    row.bestTime = Math.min(row.bestTime, timeSec);
    ranking.set(attempt.user_id, row);
  });
  const rows = [...ranking.entries()].sort((a, b) => a[1].bestTime - b[1].bestTime).slice(0, 20);
  statusEl.textContent = rows.length ? "" : "Пока нет завершённых тренировок с результатом по времени.";
  rows.forEach(([userId, row], index) => {
    const item = document.createElement("tr");
    item.className = index < 3 ? `leaderboard-place leaderboard-place-${index + 1}` : "leaderboard-place";
    const rankCell = document.createElement("td");
    rankCell.className = "leaderboard-rank-cell";
    if (index < 3) {
      const cup = document.createElement("span");
      cup.className = `leaderboard-cup leaderboard-cup-${index + 1}`;
      cup.setAttribute("role", "img");
      cup.setAttribute("aria-label", `${index + 1}-е место`);
      cup.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v3h4v3a5 5 0 0 1-5 5 6 6 0 0 1-3 2.7V20h4v2H7v-2h4v-3.3A6 6 0 0 1 8 14a5 5 0 0 1-5-5V6h4V3zm0 5H5v1a3 3 0 0 0 2.8 3A8 8 0 0 1 7 8zm12 0a8 8 0 0 1-.8 4A3 3 0 0 0 21 9V8h-2z"/></svg>';
      rankCell.appendChild(cup);
    } else {
      rankCell.textContent = String(index + 1);
    }
    const nameCell = document.createElement("td");
    nameCell.className = "leaderboard-name";
    nameCell.textContent = names.get(userId) || "Участник";
    const timeCell = document.createElement("td");
    timeCell.className = "leaderboard-time";
    timeCell.textContent = `${row.bestTime.toFixed(1)}с`;
    item.append(rankCell, nameCell, timeCell);
    listEl.appendChild(item);
  });
}

function normalizeAttemptScore(rawScore) {
  if (rawScore && typeof rawScore === "object") return rawScore;
  if (typeof rawScore === "string") {
    try { return JSON.parse(rawScore) || {}; } catch { return {}; }
  }
  return {};
}

function handleLeaderboardExerciseChange() {
  const exerciseFilter = document.getElementById("leaderboard-exercise");
  const difficultyFilter = document.getElementById("leaderboard-difficulty");
  const expertOption = [...difficultyFilter.options].find((option) => option.value === "expert");
  const expertUnavailable = exerciseFilter.value === "guess-word";
  expertOption.hidden = expertUnavailable;
  expertOption.disabled = expertUnavailable;
  if (expertUnavailable && difficultyFilter.value === "expert") difficultyFilter.value = "all";
  loadLeaderboard();
}

document.getElementById("leaderboard-exercise")?.addEventListener("change", handleLeaderboardExerciseChange);
document.getElementById("leaderboard-difficulty")?.addEventListener("change", loadLeaderboard);

window.addEventListener("mnemonic-auth-changed", (event) => {
  syncAssessmentAccess(event.detail?.user || null);
  dailyTrainingPlan = loadDailyTrainingPlan();
  renderDailyTrainingPlan();
  syncProgressForUser(event.detail?.user || null);
  if (window.location.hash === "#leaderboard") loadLeaderboard();
});

window.addEventListener("online", () => {
  const auth = window.mnemonicAuth;
  const user = auth?.getUser();
  if (user) flushPendingAttempts(user, auth.client);
});

function renderProgress() {
  const math = state.progress.math;
  const numbers = state.progress.numbers;
  const words = state.progress.words;
  const guessWord = state.progress["guess-word"];
  const whatWord = state.progress["what-word"];
  const balda = state.progress.balda;
  const attention = state.progress.attention;
  const schulte = state.progress.schulte;

  const modeMap = {
    math: {
      label: "Счет в уме",
      shortLabel: "Счет",
      correct: math.correct,
      attempts: math.attempts,
      best: formatSeconds(math.bestTimeSec),
      recordLabel: "Рекорд",
      recordValue: formatSeconds(math.bestTimeSec),
      metrics: [
        ["Серия", math.streak || 0],
        ["Текущая серия", math.streak || 0],
        ["Попытки", math.attempts],
      ],
    },
    numbers: {
      label: "Числовой ряд",
      shortLabel: "Ряд",
      correct: numbers.correct,
      attempts: numbers.attempts,
      best: formatSeconds(numbers.bestTimeSec),
      recordLabel: "Рекорд",
      recordValue: formatSeconds(numbers.bestTimeSec),
      metrics: [
        ["Серия", numbers.streak || 0],
        ["Лучший ряд", numbers.bestLength || 0],
        ["Попытки", numbers.attempts],
      ],
    },
    words: {
      label: "Запоминание слов",
      shortLabel: "Слова",
      correct: words.correct,
      attempts: words.attempts,
      best: formatSeconds(words.bestTimeSec),
      recordLabel: "Рекорд",
      recordValue: formatSeconds(words.bestTimeSec),
      metrics: [
        ["Серия", words.streak || 0],
        ["Лучший объем", words.bestCount || 0],
        ["Попытки", words.attempts],
      ],
    },
    "guess-word": {
      label: "Угадай слово",
      shortLabel: "Слово",
      correct: guessWord.correct,
      attempts: guessWord.attempts,
      best: formatSeconds(guessWord.bestTimeSec),
      recordLabel: "Рекорд",
      recordValue: formatSeconds(guessWord.bestTimeSec),
      metrics: [
        ["Текущая серия", guessWord.streak || 0],
      ],
    },
    "what-word": {
      label: "Что за слово?",
      shortLabel: "Слово",
      correct: whatWord.correct,
      attempts: whatWord.attempts,
      best: formatSeconds(whatWord.bestTimeSec),
      recordLabel: "Рекорд",
      recordValue: formatSeconds(whatWord.bestTimeSec),
      metrics: [
        ["Серия", whatWord.streak || 0],
        ["Текущая серия", whatWord.streak || 0],
        ["Попытки", whatWord.attempts],
      ],
    },
    balda: {
      label: "Балда",
      correct: balda.correct,
      attempts: balda.attempts,
      recordLabel: "Рекорд",
      recordValue: formatSeconds(balda.bestTimeSec),
      metrics: [
        ["Текущая серия", balda.streak || 0],
      ],
    },
    attention: {
      label: "Детали на фото",
      correct: attention.correct,
      attempts: attention.attempts,
      metrics: [
        ["Текущая серия", attention.streak || 0],
      ],
    },
    schulte: {
      label: "Таблицы Шульте",
      shortLabel: "Шульте",
      correct: schulte.correct,
      attempts: schulte.attempts,
      best: formatSeconds(schulte.bestTimeSec),
      recordLabel: "Рекорд",
      recordValue: formatSeconds(schulte.bestTimeSec),
      metrics: [
        ["Пройдено", schulte.correct || 0],
        ["Текущая серия", schulte.streak || 0],
        ["Размер", schulte.bestSize ? `${schulte.bestSize}x${schulte.bestSize}` : "--"],
      ],
    },
  };
  const selectedMode = document.getElementById("progress-mode").value;
  Object.entries(modeMap).forEach(([mode, item]) => {
    const bucket = state.progress[mode];
    const training = bucket.training;
    item.attempts = training?.attempts ?? bucket.attempts;
    item.correct = training?.correct ?? bucket.correct;
    item.stopped = training?.stopped ?? bucket.stopped ?? 0;
    item.bestStreak = training?.bestStreak ?? bucket.bestStreak ?? 0;
  });
  const modeOrder = ["numbers", "words", "guess-word", "what-word", "math", "balda", "attention", "schulte"];
  const allAttempts = modeOrder.reduce((sum, mode) => sum + modeMap[mode].attempts, 0);
  const allCorrect = modeOrder.reduce((sum, mode) => sum + modeMap[mode].correct, 0);
  const allStopped = modeOrder.reduce((sum, mode) => sum + modeMap[mode].stopped, 0);
  const bestMode = modeOrder.reduce((best, mode) => {
    const item = modeMap[mode];
    if (!item.attempts) return best;
    if (!best) return mode;
    const bestItem = modeMap[best];
    return item.correct / item.attempts > bestItem.correct / bestItem.attempts
      ? mode
      : best;
  }, null);
  const resetProgressBtn = document.getElementById("reset-progress");
  resetProgressBtn.textContent = selectedMode === "all"
    ? "Сбросить весь прогресс"
    : "Сбросить прогресс упражнения";
  const recentEntries = state.progress.sessions
    .filter((entry) => modeOrder.includes(entry.mode))
    .filter((entry) => entry.source !== "assessment")
    .filter((entry) => selectedMode === "all" || entry.mode === selectedMode)
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  const lastAttempt = recentEntries[0];
  const selected = selectedMode === "all"
    ? {
        label: "Все упражнения",
        shortLabel: "Все",
        correct: allCorrect,
        attempts: allAttempts,
        metrics: [
          ["Неверно законченных упражнений", allAttempts - allCorrect],
          ["Кол-во остановленных упражнений", allStopped],
        ],
      }
    : modeMap[selectedMode];
  if (selectedMode !== "all") {
    selected.metrics = [
      ["Неверно законченных упражнений", selected.attempts - selected.correct],
      ["Кол-во остановленных упражнений", selected.stopped],
    ];
  }
  const selectedAcc = percentage(selected.correct, selected.attempts);
  if (selectedMode !== "all") selected.bestStreak = modeMap[selectedMode].bestStreak || 0;

  document.getElementById("progress-main-value").textContent = `${selectedAcc}%`;
  document.getElementById("progress-main-label").textContent =
    selectedMode === "all" ? "общая точность" : "точность упражнения";
  const summaryNoteEl = document.getElementById("progress-summary-note");
  const exerciseHighlightsEl = document.getElementById("progress-exercise-highlights");
  summaryNoteEl.hidden = selectedMode !== "all";
  summaryNoteEl.textContent = bestMode
    ? `Лучшее упражнение — ${modeMap[bestMode].label}`
    : "Пока нет верных решений";
  exerciseHighlightsEl.hidden = selectedMode === "all";
  if (selectedMode !== "all") {
    const bucket = state.progress[selectedMode];
    const bestTime = bucket?.training
      ? bucket.training.bestTimeSec
      : bucket?.bestTimeSec;
    document.getElementById("progress-exercise-best-time").textContent = formatSeconds(bestTime);
    const maxDifficulty = getProgressMaxDifficulty(selectedMode);
    document.getElementById("progress-exercise-max-difficulty").textContent = maxDifficulty
      ? trainingPlanDifficultyLabels[maxDifficulty] || maxDifficulty
      : "--";
  }
  document.getElementById("progress-bar-label").textContent = "Верно законченных упражнений";
  document.getElementById("progress-bar-value").textContent = `${selected.correct} из ${selected.attempts}`;
  const progressFill = document.getElementById("progress-bar-fill");
  progressFill.style.width = `${selectedAcc}%`;
  progressFill.style.background = "linear-gradient(90deg, #e85d3f 0%, #ef9b48 48%, #36a487 100%)";

  const metricsEl = document.getElementById("progress-metrics");
  metricsEl.innerHTML = "";
  selected.metrics.forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "progress-metric";
    const labelEl = document.createElement("span");
    labelEl.textContent = label;
    const valueEl = document.createElement("strong");
    valueEl.textContent = value;
    item.append(labelEl, valueEl);
    metricsEl.appendChild(item);
  });

  const assessmentLevelEl = document.getElementById("progress-assessment-level");
  const assessmentLevelListEl = document.getElementById("progress-assessment-level-list");
  assessmentLevelListEl.replaceChildren();
  const repeatAssessment = isRepeatAssessment();
  const assessmentTasks = trainingPlanTemplateSets.flat().filter((task) => (
    repeatAssessment || trainingPlanTemplateSets[0].includes(task)
  ));
  const visibleAssessmentTasks = selectedMode === "all"
    ? assessmentTasks
    : assessmentTasks.filter((task) => task.progressMode === selectedMode);
  assessmentLevelEl.hidden = visibleAssessmentTasks.length === 0;
  visibleAssessmentTasks.forEach((task) => {
    const row = document.createElement("div");
    row.className = "progress-assessment-level-row";
    const exercise = document.createElement("span");
    exercise.textContent = task.details;
    const difficulty = document.createElement("strong");
    difficulty.textContent = trainingPlanDifficultyLabels[getAssessmentDifficulty(task.assessmentKind, repeatAssessment)]
      || trainingPlanDifficultyLabels.medium;
    row.append(exercise, difficulty);
    assessmentLevelListEl.appendChild(row);
  });

  const recordsEl = document.getElementById("progress-records");
  const recordsPanelEl = document.getElementById("progress-records-panel");
  recordsEl.replaceChildren();
  recordsPanelEl.hidden = selectedMode === "all";
  if (selectedMode !== "all") {
    const recordDifficulties = ["what-word", "guess-word", "balda", "attention", "schulte"].includes(selectedMode)
      ? [["Лёгкий", "easy"], ["Средний", "medium"], ["Сложный", "hard"]]
      : [
      ["Лёгкий", "easy"],
      ["Средний", "medium"],
      ["Сложный", "hard"],
      ["Эксперт", "expert"],
    ];
    recordDifficulties.forEach(([label, difficulty]) => {
      const row = document.createElement("div");
      row.className = "progress-record-row";
      const labelEl = document.createElement("span");
      labelEl.textContent = label;
      const valueEl = document.createElement("strong");
      const recordValue = selectedMode === "attention"
        ? formatAttentionRecord(state.progress.attention, difficulty)
        : getProgressBestTime(selectedMode, difficulty);
      valueEl.textContent = selectedMode === "attention" ? recordValue : formatSeconds(recordValue);
      row.append(labelEl, valueEl);
      recordsEl.appendChild(row);
    });
  }

  const compareEl = document.getElementById("exercise-compare");
  compareEl.innerHTML = "";
  compareEl.hidden = selectedMode !== "all";
  if (selectedMode === "all") {
    const compareTitle = document.createElement("h3");
    compareTitle.className = "exercise-compare-title";
    compareTitle.textContent = "Точность по упражнениям";
    compareEl.appendChild(compareTitle);
    modeOrder.forEach((mode) => {
      const item = modeMap[mode];
      const acc = percentage(item.correct, item.attempts);
      const row = document.createElement("div");
      row.className = "exercise-row";
      const title = document.createElement("strong");
      title.textContent = item.label;
      const stats = document.createElement("span");
      stats.className = "exercise-row-stats";
      const difficulty = document.createElement("span");
      difficulty.className = "exercise-row-streak";
      const maxDifficulty = getProgressMaxDifficulty(mode);
      difficulty.textContent = `Сложность: ${maxDifficulty ? trainingPlanDifficultyLabels[maxDifficulty] : "--"}`;
      const accuracy = document.createElement("span");
      accuracy.className = "exercise-row-streak";
      accuracy.textContent = `Точность: ${acc}%`;
      stats.append(difficulty, accuracy);
      const bar = document.createElement("div");
      bar.className = "exercise-row-bar";
      const fill = document.createElement("span");
      fill.style.width = `${acc}%`;
      bar.appendChild(fill);
      row.append(title, stats, bar);
      compareEl.appendChild(row);
    });
  }

  const recentList = document.getElementById("recent-list");
  recentList.innerHTML = "";
  const visibleRecentEntries = recentEntries.slice(0, 5);
  document.getElementById("recent-count").textContent = visibleRecentEntries.length;
  if (!recentEntries.length) {
    const li = document.createElement("li");
    li.textContent = "Пока нет попыток.";
    recentList.appendChild(li);
    return;
  }

  visibleRecentEntries.forEach((entry) => {
    const li = document.createElement("li");
    const dot = document.createElement("span");
    dot.className = `attempt-dot${entry.success ? " ok" : ""}`;
    const name = document.createElement("span");
    name.className = "attempt-name";
    name.textContent = `${modeMap[entry.mode]?.label || "Упражнение"}: `;
    const status = document.createElement("span");
    status.className = `attempt-status ${entry.success ? "ok" : "bad"}`;
    status.textContent = entry.success ? "верно" : "неверно";
    name.appendChild(status);
    const time = document.createElement("span");
    time.className = "attempt-time";
    time.textContent = formatShortDate(entry.at);
    li.append(dot, name, time);
    recentList.appendChild(li);
  });
}

function countSuccessStreak(entries) {
  let streak = 0;
  for (const entry of entries) {
    if (!entry.success) break;
    streak += 1;
  }
  return streak;
}

function formatSeconds(value) {
  return Number.isFinite(value) ? `${value.toFixed(1)}с` : "--";
}

function formatAttentionRecord(record, difficulty) {
  const bestCount = record?.[`bestCount_${difficulty}`];
  const bestTotal = record?.[`bestTotal_${difficulty}`];
  const bestTimeSec = record?.[`bestTime_${difficulty}`];
  if (!bestCount || !bestTotal || !Number.isFinite(bestTimeSec)) return "--";
  return `${bestCount}/${bestTotal} · ${formatSeconds(bestTimeSec)}`;
}

function formatShortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function progressStorageKey() {
  const userId = window.mnemonicAuth?.getUser()?.id;
  return userId ? `${STORAGE_KEY}_${userId}` : STORAGE_KEY;
}

function loadProgress(storageKey = progressStorageKey()) {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (!parsed) return structuredClone(defaults);
    return {
      ...structuredClone(defaults),
      ...parsed,
      math: { ...defaults.math, ...(parsed.math || {}), bestTimeByDifficulty: { ...defaults.math.bestTimeByDifficulty, ...(parsed.math?.bestTimeByDifficulty || {}) } },
      numbers: {
        ...defaults.numbers,
        ...(parsed.numbers || {}),
        bestTimeByDifficulty: {
          ...defaults.numbers.bestTimeByDifficulty,
          ...(parsed.numbers?.bestTimeByDifficulty || {}),
        },
      },
      words: { ...defaults.words, ...(parsed.words || {}), bestTimeByDifficulty: { ...defaults.words.bestTimeByDifficulty, ...(parsed.words?.bestTimeByDifficulty || {}) } },
      "guess-word": { ...defaults["guess-word"], ...(parsed["guess-word"] || {}), bestTimeByDifficulty: { ...defaults["guess-word"].bestTimeByDifficulty, ...(parsed["guess-word"]?.bestTimeByDifficulty || {}) } },
      "what-word": { ...defaults["what-word"], ...(parsed["what-word"] || {}), bestTimeByDifficulty: { ...defaults["what-word"].bestTimeByDifficulty, ...(parsed["what-word"]?.bestTimeByDifficulty || {}) } },
      memory: { ...defaults.memory, ...(parsed.memory || {}) },
      balda: { ...defaults.balda, ...(parsed.balda || {}), bestTimeByDifficulty: { ...defaults.balda.bestTimeByDifficulty, ...(parsed.balda?.bestTimeByDifficulty || {}) } },
      attention: { ...defaults.attention, ...(parsed.attention || {}), bestTimeByDifficulty: { ...defaults.attention.bestTimeByDifficulty, ...(parsed.attention?.bestTimeByDifficulty || {}) } },
      schulte: { ...defaults.schulte, ...(parsed.schulte || {}), bestTimeByDifficulty: { ...defaults.schulte.bestTimeByDifficulty, ...(parsed.schulte?.bestTimeByDifficulty || {}) } },
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return structuredClone(defaults);
  }
}

function updateWordBestTime() {
  const best = getModeBestTime("words", getExerciseDifficulty("words"));
  wordBestTimeEl.textContent = Number.isFinite(best)
    ? `Рекорд: ${best.toFixed(1)}с`
    : "Рекорд: --";
}

function updateMathBestTime() {
  const best = getModeBestTime("math", getExerciseDifficulty("math"));
  mathBestTimeEl.textContent = Number.isFinite(best)
    ? `Рекорд: ${best.toFixed(1)}с`
    : "Рекорд: --";
}

function updateNumberBestTime() {
  const best = getNumberBestTime(getNumberRecordDifficulty());
  numBestTimeEl.textContent = Number.isFinite(best)
    ? `Рекорд: ${best.toFixed(1)}с`
    : "Рекорд: --";
}

function getModeBestTime(mode, difficulty) {
  return state.progress[mode]?.bestTimeByDifficulty?.[difficulty] ?? null;
}

function getProgressBestTime(mode, difficulty) {
  const bucket = state.progress[mode];
  if (bucket?.training) return bucket.training.bestTimeByDifficulty?.[difficulty] ?? null;
  return bucket?.bestTimeByDifficulty?.[difficulty] ?? null;
}

function getProgressMaxDifficulty(mode) {
  const difficultyOrder = ["guess-word", "what-word", "balda", "attention", "schulte"].includes(mode)
    ? ["hard", "medium", "easy"]
    : ["expert", "hard", "medium", "easy"];
  return difficultyOrder.find((level) => {
    const time = getProgressBestTime(mode, level);
    return Number.isFinite(time) && time > 0;
  }) || null;
}

function getNumberBestTime(difficulty) {
  return state.progress.numbers.bestTimeByDifficulty?.[difficulty] ?? null;
}

function updateSchulteBestTime() {
  const best = getModeBestTime("schulte", getExerciseDifficulty("schulte"));
  schulteBestTimeEl.textContent = Number.isFinite(best)
    ? `Рекорд: ${best.toFixed(1)}с`
    : "Рекорд: --";
}

function persist() {
  localStorage.setItem(progressStorageKey(), JSON.stringify(state.progress));
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDigits(length, digitsPool) {
  let value = "";
  const pool = Array.isArray(digitsPool) && digitsPool.length ? digitsPool : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = 0; i < length; i += 1) {
    value += pool[randomInt(0, pool.length - 1)];
  }
  return value;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function normalizeWords(raw) {
  return raw
    .split(/[,\s;]+/)
    .map(normalizeWordToken)
    .filter(Boolean);
}

function normalizeWordToken(raw) {
  return raw
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9-]/gi, "")
    .trim();
}

function percentage(a, b) {
  if (!b) return 0;
  return Math.round((a / b) * 100);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Не удалось прочитать файл."));
    reader.readAsDataURL(file);
  });
}

function syncAttentionDescribeAvailability() {
  const attentionLocked = state.attention.completed;
  const attentionSourceLocked = Boolean(state.attention.file) || attentionLocked;
  const attentionHasStarted = Boolean(state.attention.startedAt) || Boolean(state.attention.notes);
  attentionStartBtn.disabled =
    state.attention.randomLoading || attentionHasStarted || attentionLocked || state.attention.comparing;
  attentionStartBtn.textContent = state.attention.randomLoading && !state.attention.file
    ? "Загрузка фото…"
    : "Решать";
  attentionAnswerEl.disabled =
    !attentionHasStarted || state.attention.visible || attentionLocked || state.attention.comparing;
  attentionCompareBtn.disabled =
    state.attention.visible || attentionLocked || !state.attention.file || !attentionAnswerEl.value.trim() || state.attention.comparing || state.attention.randomLoading;
  attentionStopBtn.disabled =
    !state.attention.file
    && !state.attention.imageUrl
    && !state.attention.loadingDescription
    && !state.attention.randomLoading
    && !state.attention.completed;
}

function toAttentionErrorMessage(error) {
  const message = error?.message || "";
  if (message.includes("Failed to fetch")) {
    return "Не удалось связаться с backend. Запусти сервер и открой сайт через http://localhost:3000.";
  }
  if (message.includes("quota")) {
    return "У API-ключа закончилась квота или не настроен биллинг.";
  }
  return message || "Ошибка при анализе изображения.";
}

async function parseJsonSafely(response) {
  const raw = await response.text();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Сервер вернул некорректный ответ.");
  }
}

function dataUrlToFile(dataUrl, fileName) {
  const [header, body] = dataUrl.split(",", 2);
  const mimeMatch = header?.match(/data:(.*?);base64/);
  if (!mimeMatch || !body) {
    throw new Error("Некорректный data URL для изображения.");
  }

  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new File([bytes], fileName, { type: mimeMatch[1] });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

loadWordPoolsFromCsv();
loadGuessWordPoolFromCsv();
loadBaldaChainsFromCsv();
setMathTaskPlaceholder("Нажми «Решать»");
state.numbers.totalRounds = getNumberSeriesConfig().totalRounds;
numSeriesProgressEl.textContent = `Ряд: 0/${state.numbers.totalRounds}`;
updateNumberDifficultyPreview();
setNumberTaskPlaceholder("Нажми «Новый пример»");
setAssessmentTaskPlaceholder("Нажми «Начать оценку»");
updateMathBestTime();
updateMathDifficultyPreview();
updateNumberBestTime();
updateWordBestTime();
updateWordDifficultyPreview();
updateSchulteDifficultyPreview();
updateSchulteBestTime();
syncMathControls();
syncNumberControls();
syncAssessmentControls();
syncWordControls();
syncGuessWordSubmitState();
syncAttentionDescribeAvailability();
resetSchulteExercise();
memoryRender();
memoryResetTrainerState();
renderProgress();
