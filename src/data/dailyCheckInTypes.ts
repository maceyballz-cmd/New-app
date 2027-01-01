export type CheckInMood = 'Great' | 'Good' | 'Okay' | 'Bad';

export const MOOD_OPTIONS: CheckInMood[] = ['Great', 'Good', 'Okay', 'Bad'];

export type PainLocation =
  | 'Shoulders'
  | 'Wrists'
  | 'Elbows'
  | 'Back'
  | 'Hips'
  | 'Knees'
  | 'Other';

export const PAIN_LOCATIONS: PainLocation[] = [
  'Shoulders',
  'Wrists',
  'Elbows',
  'Back',
  'Hips',
  'Knees',
  'Other',
];

export type GoalMetricKey =
  | 'steps'
  | 'calories'
  | 'protein'
  | 'water'
  | 'sleep'
  | 'workout'
  | 'custom';

export interface DailyGoal {
  id: string;
  title: string;
  target: number;
  unit: string;
  metric: GoalMetricKey;
  kind: 'number' | 'boolean';
  order: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DailyCheckInEntry {
  date: string; // YYYY-MM-DD
  mood: CheckInMood | null;
  energy: number | null; // 1-10
  sleepQuality: number | null; // 1-10
  hoursSlept: number | null;
  muscleSoreness: number | null; // 0-10
  jointPain: number | null; // 0-10
  painLocations: PainLocation[];
  motivation: number | null; // 1-10
  notes: string;
  // Daily intake & activity (null means not logged, distinct from 0)
  steps: number | null;
  calories: number | null;
  protein: number | null;
  waterLiters: number | null;
  // Optional overrides / custom goal progress keyed by goalId
  goalProgress: Record<string, number>;
  completedAt: string | null;
  updatedAt: string;
}

export const STORAGE_DAILY_CHECKINS_KEY = 'planche_daily_checkins_v1';
export const STORAGE_DAILY_GOALS_KEY = 'planche_daily_goals_v1';

export const DEFAULT_DAILY_GOALS: DailyGoal[] = [
  {
    id: 'goal_steps',
    title: '6,000 steps',
    target: 6000,
    unit: 'steps',
    metric: 'steps',
    kind: 'number',
    order: 0,
  },
  {
    id: 'goal_calories',
    title: '1,600 calories',
    target: 1600,
    unit: 'kcal',
    metric: 'calories',
    kind: 'number',
    order: 1,
  },
  {
    id: 'goal_protein',
    title: '130g protein',
    target: 130,
    unit: 'g',
    metric: 'protein',
    kind: 'number',
    order: 2,
  },
  {
    id: 'goal_water',
    title: '2 litres water',
    target: 2,
    unit: 'L',
    metric: 'water',
    kind: 'number',
    order: 3,
  },
  {
    id: 'goal_sleep',
    title: '7.5 hours sleep',
    target: 7.5,
    unit: 'hrs',
    metric: 'sleep',
    kind: 'number',
    order: 4,
  },
  {
    id: 'goal_workout',
    title: 'Complete scheduled workout',
    target: 1,
    unit: 'session',
    metric: 'workout',
    kind: 'boolean',
    order: 5,
  },
];

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidDateKey(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function formatDisplayDate(dateKey: string): string {
  if (!isValidDateKey(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function createEmptyCheckIn(date: string): DailyCheckInEntry {
  return {
    date,
    mood: null,
    energy: null,
    sleepQuality: null,
    hoursSlept: null,
    muscleSoreness: null,
    jointPain: null,
    painLocations: [],
    motivation: null,
    notes: '',
    steps: null,
    calories: null,
    protein: null,
    waterLiters: null,
    goalProgress: {},
    completedAt: null,
    updatedAt: new Date().toISOString(),
  };
}

export function toNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export function clampNumberOrNull(
  val: unknown,
  min: number,
  max: number
): number | null {
  const num = toNullableNumber(val);
  if (num === null) return null;
  return Math.min(max, Math.max(min, num));
}

export function sanitizeCheckInEntry(
  raw: Partial<DailyCheckInEntry>,
  dateKey: string
): DailyCheckInEntry {
  const mood =
    raw.mood && MOOD_OPTIONS.includes(raw.mood) ? raw.mood : null;

  const painLocations = Array.isArray(raw.painLocations)
    ? Array.from(
        new Set(
          raw.painLocations.filter((loc): loc is PainLocation =>
            PAIN_LOCATIONS.includes(loc as PainLocation)
          )
        )
      ).slice(0, 7)
    : [];

  const goalProgress: Record<string, number> = {};
  if (raw.goalProgress && typeof raw.goalProgress === 'object') {
    const entries = Object.entries(raw.goalProgress).slice(0, 40);
    for (const [k, v] of entries) {
      if (/^[a-zA-Z0-9_-]{1,64}$/.test(k)) {
        const n = toNullableNumber(v);
        if (n !== null && n >= 0 && n <= 1000000) {
          goalProgress[k] = n;
        }
      }
    }
  }

  return {
    date: dateKey,
    mood,
    energy: clampNumberOrNull(raw.energy, 1, 10),
    sleepQuality: clampNumberOrNull(raw.sleepQuality, 1, 10),
    hoursSlept: clampNumberOrNull(raw.hoursSlept, 0, 24),
    muscleSoreness: clampNumberOrNull(raw.muscleSoreness, 0, 10),
    jointPain: clampNumberOrNull(raw.jointPain, 0, 10),
    painLocations,
    motivation: clampNumberOrNull(raw.motivation, 1, 10),
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, 2000) : '',
    steps: clampNumberOrNull(raw.steps, 0, 250000),
    calories: clampNumberOrNull(raw.calories, 0, 25000),
    protein: clampNumberOrNull(raw.protein, 0, 1000),
    waterLiters: clampNumberOrNull(raw.waterLiters, 0, 30),
    goalProgress,
    completedAt:
      typeof raw.completedAt === 'string' ? raw.completedAt.slice(0, 64) : null,
    updatedAt:
      typeof raw.updatedAt === 'string'
        ? raw.updatedAt.slice(0, 64)
        : new Date().toISOString(),
  };
}

export function getStoredDailyCheckIns(): Record<string, DailyCheckInEntry> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_DAILY_CHECKINS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<DailyCheckInEntry>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, DailyCheckInEntry> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (isValidDateKey(k) && v && typeof v === 'object') {
        result[k] = sanitizeCheckInEntry(v, k);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveStoredDailyCheckIns(
  map: Record<string, DailyCheckInEntry>,
  dispatchEvent = true
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_DAILY_CHECKINS_KEY, JSON.stringify(map));
    if (dispatchEvent) {
      window.dispatchEvent(new Event('planche_daily_checkin_updated'));
    }
  } catch {
    // ignore storage errors
  }
}

export function getStoredDailyGoals(): DailyGoal[] {
  if (typeof window === 'undefined') return DEFAULT_DAILY_GOALS;
  try {
    const raw = localStorage.getItem(STORAGE_DAILY_GOALS_KEY);
    if (!raw) return DEFAULT_DAILY_GOALS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_DAILY_GOALS;
    const valid = parsed
      .filter((g): g is DailyGoal => Boolean(g && typeof g.id === 'string' && typeof g.title === 'string'))
      .map((g, idx) => sanitizeDailyGoal(g, idx));
    return valid.length > 0 ? valid.sort((a, b) => a.order - b.order) : DEFAULT_DAILY_GOALS;
  } catch {
    return DEFAULT_DAILY_GOALS;
  }
}

export function sanitizeDailyGoal(raw: Partial<DailyGoal>, fallbackOrder = 0): DailyGoal {
  const validMetrics: GoalMetricKey[] = [
    'steps',
    'calories',
    'protein',
    'water',
    'sleep',
    'workout',
    'custom',
  ];
  const cleanId = String(raw.id || `goal_${Date.now()}_${fallbackOrder}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  const metric = raw.metric && validMetrics.includes(raw.metric) ? raw.metric : 'custom';
  const kind = raw.kind === 'boolean' ? 'boolean' : 'number';
  const numTarget = toNullableNumber(raw.target);
  const target =
    kind === 'boolean'
      ? 1
      : numTarget !== null && numTarget > 0
      ? Math.min(numTarget, 1000000)
      : 1;

  return {
    id: cleanId,
    title: String(raw.title || 'Daily goal').trim().slice(0, 120) || 'Daily goal',
    target,
    unit: String(raw.unit || (kind === 'boolean' ? 'done' : '')).trim().slice(0, 24),
    metric,
    kind,
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : fallbackOrder,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 64) : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt.slice(0, 64) : new Date().toISOString(),
  };
}

export function saveStoredDailyGoals(goals: DailyGoal[], dispatchEvent = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_DAILY_GOALS_KEY, JSON.stringify(goals));
    if (dispatchEvent) {
      window.dispatchEvent(new Event('planche_daily_goals_updated'));
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Checks existing Statics Lab workout history and calendar logs to see if a workout
 * was logged on `dateKey`. Read-only integration — never mutates existing logs.
 */
export function hasWorkoutLoggedOnDate(dateKey: string): boolean {
  if (typeof window === 'undefined' || !isValidDateKey(dateKey)) return false;

  try {
    const rawCal = localStorage.getItem('planche_calendar_logs');
    if (rawCal) {
      const cal = JSON.parse(rawCal) as Record<string, any>;
      const dayLog = cal?.[dateKey];
      if (dayLog) {
        if (dayLog.hasWorkout || dayLog.type === 'workout') return true;
        if (Array.isArray(dayLog.workoutList) && dayLog.workoutList.length > 0) return true;
      }
    }
  } catch {
    // ignore
  }

  try {
    const rawHist = localStorage.getItem('planche_workout_history');
    if (rawHist) {
      const hist = JSON.parse(rawHist) as Array<{ date?: string }>;
      if (Array.isArray(hist)) {
        return hist.some((entry) => {
          if (!entry?.date) return false;
          const d = new Date(entry.date);
          if (Number.isNaN(d.getTime())) return entry.date.slice(0, 10) === dateKey;
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          return `${y}-${m}-${day}` === dateKey || entry.date.slice(0, 10) === dateKey;
        });
      }
    }
  } catch {
    // ignore
  }

  return false;
}

export interface EffectiveMetricValue {
  value: number | null;
  source: 'manual' | 'workout' | 'none';
}

export function getEffectiveSteps(entry: DailyCheckInEntry): EffectiveMetricValue {
  if (entry.steps !== null) {
    return { value: entry.steps, source: 'manual' };
  }
  return { value: null, source: 'none' };
}

export function getEffectiveSleepHours(entry: DailyCheckInEntry): EffectiveMetricValue {
  if (entry.hoursSlept !== null) {
    return { value: entry.hoursSlept, source: 'manual' };
  }
  return { value: null, source: 'none' };
}

export interface GoalEvaluation {
  goal: DailyGoal;
  current: number | null;
  target: number;
  percent: number; // 0-100
  completed: boolean;
  source: 'manual' | 'workout' | 'none';
}

export function evaluateGoal(
  goal: DailyGoal,
  entry: DailyCheckInEntry,
  workoutLoggedForDate: boolean
): GoalEvaluation {
  const manualOverride =
    Object.prototype.hasOwnProperty.call(entry.goalProgress, goal.id)
      ? entry.goalProgress[goal.id]
      : null;

  let current: number | null = null;
  let source: GoalEvaluation['source'] = 'none';

  switch (goal.metric) {
    case 'steps': {
      const eff = getEffectiveSteps(entry);
      current = eff.value;
      source = eff.source;
      break;
    }
    case 'calories': {
      if (entry.calories !== null) {
        current = entry.calories;
        source = 'manual';
      }
      break;
    }
    case 'protein': {
      if (entry.protein !== null) {
        current = entry.protein;
        source = 'manual';
      }
      break;
    }
    case 'water': {
      if (entry.waterLiters !== null) {
        current = entry.waterLiters;
        source = 'manual';
      }
      break;
    }
    case 'sleep': {
      const eff = getEffectiveSleepHours(entry);
      current = eff.value;
      source = eff.source;
      break;
    }
    case 'workout': {
      if (manualOverride !== null) {
        current = manualOverride > 0 ? 1 : 0;
        source = 'manual';
      } else if (workoutLoggedForDate) {
        current = 1;
        source = 'workout';
      } else {
        current = null;
        source = 'none';
      }
      break;
    }
    case 'custom':
    default: {
      if (manualOverride !== null) {
        current = manualOverride;
        source = 'manual';
      }
      break;
    }
  }

  const target = goal.kind === 'boolean' ? 1 : Math.max(goal.target, 0.01);
  const completed = current !== null && current >= target;
  const percent =
    current === null
      ? 0
      : Math.min(100, Math.max(0, Math.round((current / target) * 100)));

  return {
    goal,
    current,
    target,
    percent,
    completed,
    source,
  };
}

export function evaluateAllGoals(
  goals: DailyGoal[],
  entry: DailyCheckInEntry,
  workoutLoggedForDate: boolean
): {
  items: GoalEvaluation[];
  completedCount: number;
  outstandingCount: number;
  overallPercent: number;
} {
  const sorted = [...goals].sort((a, b) => a.order - b.order);
  const items = sorted.map((g) => evaluateGoal(g, entry, workoutLoggedForDate));
  const completedCount = items.filter((i) => i.completed).length;
  const outstandingCount = items.length - completedCount;
  const overallPercent =
    items.length === 0 ? 0 : Math.round((completedCount / items.length) * 100);

  return { items, completedCount, outstandingCount, overallPercent };
}

export interface WindowAverages {
  daysInWindow: number;
  entriesCount: number;
  sleepAvg: number | null;
  sleepCount: number;
  energyAvg: number | null;
  energyCount: number;
  painAvg: number | null;
  painCount: number;
  stepsAvg: number | null;
  stepsCount: number;
  goalCompletionAvg: number | null;
  goalCompletionCount: number;
}

export function computeWindowAverages(
  checkIns: Record<string, DailyCheckInEntry>,
  goals: DailyGoal[],
  endDateKey: string,
  days: number
): WindowAverages {
  let sleepSum = 0;
  let sleepCount = 0;
  let energySum = 0;
  let energyCount = 0;
  let painSum = 0;
  let painCount = 0;
  let stepsSum = 0;
  let stepsCount = 0;
  let goalSum = 0;
  let goalCount = 0;
  let entriesCount = 0;

  for (let i = 0; i < days; i++) {
    const dk = shiftDateKey(endDateKey, -i);
    const entry = checkIns[dk];
    if (!entry) continue;
    entriesCount++;

    const sleepEff = getEffectiveSleepHours(entry);
    if (sleepEff.value !== null) {
      sleepSum += sleepEff.value;
      sleepCount++;
    }
    if (entry.energy !== null) {
      energySum += entry.energy;
      energyCount++;
    }
    if (entry.jointPain !== null) {
      painSum += entry.jointPain;
      painCount++;
    }
    const stepsEff = getEffectiveSteps(entry);
    if (stepsEff.value !== null) {
      stepsSum += stepsEff.value;
      stepsCount++;
    }
    if (goals.length > 0) {
      const ev = evaluateAllGoals(goals, entry, hasWorkoutLoggedOnDate(dk));
      goalSum += ev.overallPercent;
      goalCount++;
    }
  }

  return {
    daysInWindow: days,
    entriesCount,
    sleepAvg: sleepCount > 0 ? Math.round((sleepSum / sleepCount) * 10) / 10 : null,
    sleepCount,
    energyAvg: energyCount > 0 ? Math.round((energySum / energyCount) * 10) / 10 : null,
    energyCount,
    painAvg: painCount > 0 ? Math.round((painSum / painCount) * 10) / 10 : null,
    painCount,
    stepsAvg: stepsCount > 0 ? Math.round(stepsSum / stepsCount) : null,
    stepsCount,
    goalCompletionAvg: goalCount > 0 ? Math.round(goalSum / goalCount) : null,
    goalCompletionCount: goalCount,
  };
}
