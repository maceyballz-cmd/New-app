export type SessionPerformance = 'Good' | 'Average' | 'Poor';
export type PhysicalFatigue = 'Low' | 'Medium' | 'High';
export type NeuromuscularControl = 'Normal' | 'Reduced' | 'Severely Impaired';
export type SkillPerformance = 'Normal' | 'Reduced' | 'Unable';

export interface TrackingOption<T extends string> {
  value: T;
  label: string;
  description: string;
  tone: 'green' | 'amber' | 'red';
}

export const SESSION_PERFORMANCE_OPTIONS: TrackingOption<SessionPerformance>[] = [
  {
    value: 'Good',
    label: 'Good',
    description: 'Strong session, performed as expected or better.',
    tone: 'green',
  },
  {
    value: 'Average',
    label: 'Average',
    description: 'Mixed performance, some difficulties.',
    tone: 'amber',
  },
  {
    value: 'Poor',
    label: 'Poor',
    description: 'Struggled considerably during the session.',
    tone: 'red',
  },
];

export const PHYSICAL_FATIGUE_OPTIONS: TrackingOption<PhysicalFatigue>[] = [
  {
    value: 'Low',
    label: 'Low',
    description: 'Good energy and physical capacity.',
    tone: 'green',
  },
  {
    value: 'Medium',
    label: 'Medium',
    description: 'Tired, heavy limbs or reduced capacity.',
    tone: 'amber',
  },
  {
    value: 'High',
    label: 'High',
    description: 'Severe fatigue and significantly reduced capacity.',
    tone: 'red',
  },
];

export const NEUROMUSCULAR_CONTROL_OPTIONS: TrackingOption<NeuromuscularControl>[] = [
  {
    value: 'Normal',
    label: 'Normal',
    description: 'Normal coordination and balance.',
    tone: 'green',
  },
  {
    value: 'Reduced',
    label: 'Reduced',
    description: 'Coordination, balance or movement affected.',
    tone: 'amber',
  },
  {
    value: 'Severely Impaired',
    label: 'Severely Impaired',
    description: 'Significant difficulty controlling movements.',
    tone: 'red',
  },
];

export const SKILL_PERFORMANCE_OPTIONS: TrackingOption<SkillPerformance>[] = [
  {
    value: 'Normal',
    label: 'Normal',
    description: 'Skills performed as expected.',
    tone: 'green',
  },
  {
    value: 'Reduced',
    label: 'Reduced',
    description: 'Skills harder than usual.',
    tone: 'amber',
  },
  {
    value: 'Unable',
    label: 'Unable',
    description: 'Unable to safely perform certain skills, such as handstands.',
    tone: 'red',
  },
];

export const NO_UNUSUAL_SYMPTOMS_TAG = 'No unusual symptoms';

export const SYMPTOM_TAGS: string[] = [
  'Muscle soreness',
  'Joint pain',
  'Heavy limbs',
  'Low energy',
  'Dizziness',
  'Poor balance',
  'Muscle weakness',
  'Tics / involuntary movements',
  NO_UNUSUAL_SYMPTOMS_TAG,
];

export function toggleSymptomSelection(current: string[], tag: string): string[] {
  if (tag === NO_UNUSUAL_SYMPTOMS_TAG) {
    return current.includes(NO_UNUSUAL_SYMPTOMS_TAG) ? [] : [NO_UNUSUAL_SYMPTOMS_TAG];
  }
  const withoutNone = current.filter((item) => item !== NO_UNUSUAL_SYMPTOMS_TAG);
  if (withoutNone.includes(tag)) {
    return withoutNone.filter((item) => item !== tag);
  }
  return [...withoutNone, tag];
}

export function getToneBadgeClasses(tone: 'green' | 'amber' | 'red'): string {
  switch (tone) {
    case 'green':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'amber':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'red':
      return 'bg-rose-50 text-rose-700 border-rose-200';
  }
}

export function getToneDotClasses(tone: 'green' | 'amber' | 'red'): string {
  switch (tone) {
    case 'green':
      return 'bg-emerald-500';
    case 'amber':
      return 'bg-amber-500';
    case 'red':
      return 'bg-rose-500';
  }
}

export function getPerformanceTone(val?: string): 'green' | 'amber' | 'red' | null {
  if (val === 'Good') return 'green';
  if (val === 'Average') return 'amber';
  if (val === 'Poor') return 'red';
  return null;
}

export function getFatigueTone(val?: string): 'green' | 'amber' | 'red' | null {
  if (val === 'Low') return 'green';
  if (val === 'Medium') return 'amber';
  if (val === 'High') return 'red';
  return null;
}

export function getControlTone(val?: string): 'green' | 'amber' | 'red' | null {
  if (val === 'Normal') return 'green';
  if (val === 'Reduced') return 'amber';
  if (val === 'Severely Impaired') return 'red';
  return null;
}

export function getSkillTone(val?: string): 'green' | 'amber' | 'red' | null {
  if (val === 'Normal') return 'green';
  if (val === 'Reduced') return 'amber';
  if (val === 'Unable') return 'red';
  return null;
}

export interface SetEntry {
  completed: boolean;
  value: string;
}

export interface ExerciseSetLog {
  exerciseId: string;
  exerciseName: string;
  phaseId?: number;
  phaseTitle?: string;
  badge?: string;
  target?: string;
  isHold: boolean;
  unit: 's' | 'reps';
  sets: SetEntry[];
  bestValue?: number;
  bestLabel?: string;
  isNewPR?: boolean;
  previousBest?: number | null;
}

export interface PersonalRecordEntry {
  exerciseName: string;
  exerciseId?: string;
  value: number;
  unit: 's' | 'reps';
  label: string;
  previousBest?: number | null;
  previousLabel?: string;
  date: string;
}

export interface LogEntry {
  id?: string;
  date: string;
  completedSets: number;
  totalSets: number;
  progressPercent: number;
  targetRpe: string;
  notes?: string;
  workoutName?: string;
  workoutIntensity?: string;
  durationMinutes?: number;
  exercises?: string;
  sessionPerformance?: SessionPerformance;
  physicalFatigue?: PhysicalFatigue;
  neuromuscularControl?: NeuromuscularControl;
  skillPerformance?: SkillPerformance;
  symptoms?: string[];
  exerciseLogs?: ExerciseSetLog[];
  prsAchieved?: PersonalRecordEntry[];
}

export function normalizeExerciseKey(name: string): string {
  return (name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isHoldExercise(ex: {
  isHold?: boolean;
  holdSeconds?: number;
  defaultRepsOrSec?: string;
}): boolean {
  if (ex.isHold === true) return true;
  if (typeof ex.holdSeconds === 'number' && ex.holdSeconds > 0) return true;
  const raw = (ex.defaultRepsOrSec || '').toLowerCase();
  if (!raw) return false;
  if (/\b(rep|reps|each|per side)\b/.test(raw) && !/\b(sec|secs|second|seconds|hold)\b/.test(raw)) {
    return false;
  }
  return /\b(sec|secs|second|seconds|hold|min|mins|minute|minutes)\b/.test(raw) || /\d+\s*s\b/.test(raw);
}

export function formatPerformanceNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

export function formatPerformanceLabel(value: number, unit: 's' | 'reps'): string {
  const num = formatPerformanceNumber(value);
  return unit === 's' ? `${num}s` : `${num} ${value === 1 ? 'rep' : 'reps'}`;
}

export function parsePerformanceValue(
  raw: string,
  preferHold: boolean
): { value: number; unit: 's' | 'reps' } | null {
  if (!raw) return null;
  const str = raw.trim().toLowerCase();
  if (!str) return null;

  // Match compound minute/second format like "1m 15s" or "1 min 20 sec"
  const minSecMatch = str.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\s*(\d+(?:\.\d+)?)?\s*(?:s|sec|secs|second|seconds)?/);
  if (minSecMatch && (preferHold || /m|min/.test(str))) {
    const mins = parseFloat(minSecMatch[1]);
    const secs = minSecMatch[2] ? parseFloat(minSecMatch[2]) : 0;
    const total = mins * 60 + secs;
    if (Number.isFinite(total) && total > 0) {
      return { value: Math.round(total * 10) / 10, unit: 's' };
    }
  }

  // Extract first positive numeric token (conservative on ranges like "4-5s")
  const numMatch = str.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  const value = parseFloat(numMatch[1]);
  if (!Number.isFinite(value) || value <= 0) return null;

  const explicitlySeconds = /\b(sec|secs|second|seconds)\b/.test(str) || /\d\s*s\b/.test(str);
  const explicitlyReps = /\b(rep|reps)\b/.test(str);
  const unit: 's' | 'reps' = explicitlySeconds
    ? 's'
    : explicitlyReps
    ? 'reps'
    : preferHold
    ? 's'
    : 'reps';

  return { value: Math.round(value * 10) / 10, unit };
}

export function getExerciseDefaultInputValue(
  defaultRepsOrSec?: string,
  holdSeconds?: number
): string {
  if (typeof holdSeconds === 'number' && holdSeconds > 0) {
    return formatPerformanceNumber(holdSeconds);
  }
  const raw = (defaultRepsOrSec || '').trim();
  if (!raw) return '';
  const match = raw.match(/(\d+(?:\.\d+)?)/);
  return match ? match[1] : '';
}

export function computeHistoricalPRs(
  historyLogs: LogEntry[],
  excludeLogId?: string | null
): Record<string, PersonalRecordEntry> {
  const prs: Record<string, PersonalRecordEntry> = {};

  historyLogs.forEach((log) => {
    if (excludeLogId && log.id && log.id === excludeLogId) return;
    const logDate = log.date || '';

    if (Array.isArray(log.exerciseLogs)) {
      log.exerciseLogs.forEach((exLog) => {
        if (!exLog?.exerciseName) return;
        const key = normalizeExerciseKey(exLog.exerciseName);
        const unit: 's' | 'reps' = exLog.unit || (exLog.isHold ? 's' : 'reps');
        let best = 0;

        if (Array.isArray(exLog.sets)) {
          exLog.sets.forEach((s) => {
            if (!s?.completed) return;
            const parsed = parsePerformanceValue(s.value, unit === 's');
            if (parsed && parsed.value > best) {
              best = parsed.value;
            }
          });
        }
        if (best <= 0 && typeof exLog.bestValue === 'number' && exLog.bestValue > 0) {
          best = exLog.bestValue;
        }

        if (best > 0) {
          const existing = prs[key];
          if (!existing || best > existing.value) {
            prs[key] = {
              exerciseName: exLog.exerciseName,
              exerciseId: exLog.exerciseId,
              value: best,
              unit,
              label: formatPerformanceLabel(best, unit),
              date: logDate,
            };
          }
        }
      });
    }

    if (Array.isArray(log.prsAchieved)) {
      log.prsAchieved.forEach((pr) => {
        if (!pr?.exerciseName || typeof pr.value !== 'number' || pr.value <= 0) return;
        const key = normalizeExerciseKey(pr.exerciseName);
        const unit: 's' | 'reps' = pr.unit || 'reps';
        const existing = prs[key];
        if (!existing || pr.value > existing.value) {
          prs[key] = {
            exerciseName: pr.exerciseName,
            exerciseId: pr.exerciseId,
            value: pr.value,
            unit,
            label: pr.label || formatPerformanceLabel(pr.value, unit),
            date: pr.date || logDate,
          };
        }
      });
    }
  });

  return prs;
}

export function evaluateSessionPRs(
  exerciseLogs: ExerciseSetLog[],
  historicalPRs: Record<string, PersonalRecordEntry>,
  dateStr: string
): { evaluatedLogs: ExerciseSetLog[]; prsAchieved: PersonalRecordEntry[] } {
  const prsAchieved: PersonalRecordEntry[] = [];
  const sessionBestByKey: Record<string, number> = {};

  // First pass: find highest completed value per exercise across this session
  exerciseLogs.forEach((exLog) => {
    const key = normalizeExerciseKey(exLog.exerciseName);
    if (!key) return;
    exLog.sets.forEach((s) => {
      if (!s.completed) return;
      const parsed = parsePerformanceValue(s.value, exLog.isHold);
      if (parsed && parsed.value > (sessionBestByKey[key] || 0)) {
        sessionBestByKey[key] = parsed.value;
      }
    });
  });

  const recordedPRKeys = new Set<string>();

  const evaluatedLogs = exerciseLogs.map((exLog) => {
    const key = normalizeExerciseKey(exLog.exerciseName);
    const unit: 's' | 'reps' = exLog.unit || (exLog.isHold ? 's' : 'reps');
    let bestValue = 0;

    exLog.sets.forEach((s) => {
      if (!s.completed) return;
      const parsed = parsePerformanceValue(s.value, exLog.isHold);
      if (parsed && parsed.value > bestValue) {
        bestValue = parsed.value;
      }
    });

    const prev = key ? historicalPRs[key] : undefined;
    const previousBest = prev ? prev.value : null;
    const isTopForExercise = bestValue > 0 && bestValue >= (sessionBestByKey[key] || 0);
    const isNewPR =
      bestValue > 0 && isTopForExercise && (previousBest === null || bestValue > previousBest);

    if (isNewPR && key && !recordedPRKeys.has(key)) {
      recordedPRKeys.add(key);
      prsAchieved.push({
        exerciseName: exLog.exerciseName,
        exerciseId: exLog.exerciseId,
        value: bestValue,
        unit,
        label: formatPerformanceLabel(bestValue, unit),
        previousBest,
        previousLabel: previousBest !== null ? formatPerformanceLabel(previousBest, unit) : undefined,
        date: dateStr,
      });
    }

    return {
      ...exLog,
      unit,
      bestValue: bestValue > 0 ? bestValue : undefined,
      bestLabel: bestValue > 0 ? formatPerformanceLabel(bestValue, unit) : undefined,
      isNewPR,
      previousBest,
    };
  });

  return { evaluatedLogs, prsAchieved };
}

