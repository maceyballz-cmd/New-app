import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Search,
  Timer,
  Repeat,
  TrendingUp,
  Calendar,
  ChevronDown,
  Award,
  Dumbbell,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import {
  LogEntry,
  normalizeExerciseKey,
  parsePerformanceValue,
  formatPerformanceLabel,
  formatPerformanceNumber,
} from '../data/workoutTrackingTypes';
import { CalendarDayLog, getDayWorkouts } from './WorkoutCalendarView';

const STORAGE_WORKOUT_HISTORY_KEY = 'planche_workout_history';
const STORAGE_CALENDAR_KEY = 'planche_calendar_logs';

interface ProgressionPoint {
  date: string;
  timestamp: number;
  value: number;
  unit: 's' | 'reps';
  label: string;
  workoutName: string;
  isPR: boolean;
  previousBest: number | null;
}

interface ExercisePRRecord {
  key: string;
  exerciseName: string;
  unit: 's' | 'reps';
  bestValue: number;
  bestLabel: string;
  bestDate: string;
  bestTimestamp: number;
  bestWorkoutName: string;
  bestWorkoutIntensity?: string;
  previousBest: number | null;
  previousLabel?: string;
  delta: number | null;
  prCount: number;
  sessionsCount: number;
  firstDate: string;
  timeline: ProgressionPoint[];
}

interface PRMilestoneItem {
  id: string;
  exerciseName: string;
  unit: 's' | 'reps';
  value: number;
  label: string;
  previousBest: number | null;
  previousLabel?: string;
  date: string;
  timestamp: number;
  workoutName: string;
}

interface PersonalRecordsViewProps {
  onGoToDashboard?: () => void;
  embedded?: boolean;
}

type PRFilterType = 'all' | 'hold' | 'reps' | 'improved';
type PRSortType = 'recent' | 'value' | 'improved' | 'alpha';

const safeTimestamp = (dateStr?: string): number => {
  if (!dateStr) return 0;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00` : dateStr;
  const t = new Date(normalized).getTime();
  return Number.isNaN(t) ? 0 : t;
};

const formatDateShort = (dateStr?: string): string => {
  if (!dateStr) return '—';
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00` : dateStr;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const loadCombinedWorkoutLogs = (): LogEntry[] => {
  const byId = new Map<string, LogEntry>();
  const extra: LogEntry[] = [];

  try {
    const rawHistory = localStorage.getItem(STORAGE_WORKOUT_HISTORY_KEY);
    if (rawHistory) {
      const parsed = JSON.parse(rawHistory);
      if (Array.isArray(parsed)) {
        parsed.forEach((entry: LogEntry) => {
          if (!entry) return;
          if (entry.id) {
            byId.set(entry.id, entry);
          } else {
            extra.push(entry);
          }
        });
      }
    }
  } catch {
    // ignore corrupt localStorage
  }

  // Merge any calendar entries that carry exerciseLogs/prsAchieved not yet indexed in history
  try {
    const rawCal = localStorage.getItem(STORAGE_CALENDAR_KEY);
    if (rawCal) {
      const calMap: Record<string, CalendarDayLog> = JSON.parse(rawCal);
      Object.entries(calMap).forEach(([dateKey, dayLog]) => {
        const workouts = getDayWorkouts(dayLog);
        workouts.forEach((w, idx) => {
          const id = w.historyId || `cal_${dateKey}_${idx}`;
          const hasData =
            (Array.isArray(w.exerciseLogs) && w.exerciseLogs.length > 0) ||
            (Array.isArray(w.prsAchieved) && w.prsAchieved.length > 0);
          if (!hasData) return;
          if (!byId.has(id)) {
            byId.set(id, {
              id,
              date: dateKey,
              completedSets: w.completedSets,
              totalSets: w.totalSets,
              progressPercent:
                w.totalSets > 0 ? Math.round((w.completedSets / w.totalSets) * 100) : 0,
              targetRpe: w.targetRpe,
              notes: w.notes,
              workoutName: w.workoutName,
              workoutIntensity: w.workoutIntensity,
              durationMinutes: w.durationMinutes,
              exercises: w.exercises,
              exerciseLogs: w.exerciseLogs,
              prsAchieved: w.prsAchieved,
            });
          }
        });
      });
    }
  } catch {
    // ignore corrupt localStorage
  }

  return [...byId.values(), ...extra];
};

export const PersonalRecordsView: React.FC<PersonalRecordsViewProps> = ({
  onGoToDashboard,
  embedded = false,
}) => {
  const [logs, setLogs] = useState<LogEntry[]>(() => loadCombinedWorkoutLogs());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<PRFilterType>('all');
  const [sortBy, setSortBy] = useState<PRSortType>('recent');
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const refresh = () => setLogs(loadCombinedWorkoutLogs());
    refresh();
    window.addEventListener('planche_history_updated', refresh);
    window.addEventListener('planche_calendar_updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('planche_history_updated', refresh);
      window.removeEventListener('planche_calendar_updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const { records, milestones, bestHoldRecord, latestMilestone } = useMemo(() => {
    // Sort logs chronologically (oldest first) to reconstruct true PR progression
    const sortedLogs = [...logs].sort(
      (a, b) => safeTimestamp(a.date) - safeTimestamp(b.date)
    );

    const recordMap = new Map<
      string,
      {
        exerciseName: string;
        unit: 's' | 'reps';
        runningBest: number;
        bestDate: string;
        bestTimestamp: number;
        bestWorkoutName: string;
        bestWorkoutIntensity?: string;
        previousBest: number | null;
        prCount: number;
        firstDate: string;
        timeline: ProgressionPoint[];
      }
    >();

    const allMilestones: PRMilestoneItem[] = [];

    sortedLogs.forEach((log, logIdx) => {
      const logDate = log.date || '';
      const logTs = safeTimestamp(logDate);
      const workoutName = log.workoutName || 'Calisthenics Session';
      const workoutIntensity = log.workoutIntensity;

      // Per-session highest value per exercise (combines exerciseLogs and prsAchieved)
      const sessionBest = new Map<
        string,
        { exerciseName: string; value: number; unit: 's' | 'reps' }
      >();

      if (Array.isArray(log.exerciseLogs)) {
        log.exerciseLogs.forEach((exLog) => {
          if (!exLog?.exerciseName) return;
          const key = normalizeExerciseKey(exLog.exerciseName);
          if (!key) return;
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
            const current = sessionBest.get(key);
            if (!current || best > current.value) {
              sessionBest.set(key, { exerciseName: exLog.exerciseName, value: best, unit });
            }
          }
        });
      }

      if (Array.isArray(log.prsAchieved)) {
        log.prsAchieved.forEach((pr) => {
          if (!pr?.exerciseName || typeof pr.value !== 'number' || pr.value <= 0) return;
          const key = normalizeExerciseKey(pr.exerciseName);
          if (!key) return;
          const unit: 's' | 'reps' = pr.unit || 'reps';
          const current = sessionBest.get(key);
          if (!current || pr.value > current.value) {
            sessionBest.set(key, { exerciseName: pr.exerciseName, value: pr.value, unit });
          }
        });
      }

      sessionBest.forEach((item, key) => {
        const existing = recordMap.get(key);
        const label = formatPerformanceLabel(item.value, item.unit);

        if (!existing) {
          recordMap.set(key, {
            exerciseName: item.exerciseName,
            unit: item.unit,
            runningBest: item.value,
            bestDate: logDate,
            bestTimestamp: logTs,
            bestWorkoutName: workoutName,
            bestWorkoutIntensity: workoutIntensity,
            previousBest: null,
            prCount: 1,
            firstDate: logDate,
            timeline: [
              {
                date: logDate,
                timestamp: logTs,
                value: item.value,
                unit: item.unit,
                label,
                workoutName,
                isPR: true,
                previousBest: null,
              },
            ],
          });
          allMilestones.push({
            id: `${log.id || logIdx}-${key}`,
            exerciseName: item.exerciseName,
            unit: item.unit,
            value: item.value,
            label,
            previousBest: null,
            date: logDate,
            timestamp: logTs,
            workoutName,
          });
        } else {
          const isNewPR = item.value > existing.runningBest;
          const prev = existing.runningBest;
          existing.timeline.push({
            date: logDate,
            timestamp: logTs,
            value: item.value,
            unit: existing.unit,
            label: formatPerformanceLabel(item.value, existing.unit),
            workoutName,
            isPR: isNewPR,
            previousBest: isNewPR ? prev : null,
          });

          if (isNewPR) {
            existing.previousBest = prev;
            existing.runningBest = item.value;
            existing.bestDate = logDate;
            existing.bestTimestamp = logTs;
            existing.bestWorkoutName = workoutName;
            existing.bestWorkoutIntensity = workoutIntensity;
            existing.prCount += 1;

            allMilestones.push({
              id: `${log.id || logIdx}-${key}`,
              exerciseName: existing.exerciseName,
              unit: existing.unit,
              value: item.value,
              label: formatPerformanceLabel(item.value, existing.unit),
              previousBest: prev,
              previousLabel: formatPerformanceLabel(prev, existing.unit),
              date: logDate,
              timestamp: logTs,
              workoutName,
            });
          }
        }
      });
    });

    const builtRecords: ExercisePRRecord[] = Array.from(recordMap.entries()).map(([key, r]) => ({
      key,
      exerciseName: r.exerciseName,
      unit: r.unit,
      bestValue: r.runningBest,
      bestLabel: formatPerformanceLabel(r.runningBest, r.unit),
      bestDate: r.bestDate,
      bestTimestamp: r.bestTimestamp,
      bestWorkoutName: r.bestWorkoutName,
      bestWorkoutIntensity: r.bestWorkoutIntensity,
      previousBest: r.previousBest,
      previousLabel:
        r.previousBest !== null ? formatPerformanceLabel(r.previousBest, r.unit) : undefined,
      delta: r.previousBest !== null ? Math.round((r.runningBest - r.previousBest) * 10) / 10 : null,
      prCount: r.prCount,
      sessionsCount: r.timeline.length,
      firstDate: r.firstDate,
      timeline: [...r.timeline].reverse(), // newest first for display
    }));

    allMilestones.sort((a, b) => b.timestamp - a.timestamp);

    const holdOnly = builtRecords.filter((r) => r.unit === 's');
    const longestHold =
      holdOnly.length > 0
        ? holdOnly.reduce((best, cur) => (cur.bestValue > best.bestValue ? cur : best))
        : null;

    return {
      records: builtRecords,
      milestones: allMilestones,
      bestHoldRecord: longestHold,
      latestMilestone: allMilestones[0] || null,
    };
  }, [logs]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = records.filter((r) => {
      if (filterType === 'hold' && r.unit !== 's') return false;
      if (filterType === 'reps' && r.unit !== 'reps') return false;
      if (filterType === 'improved' && r.prCount < 2) return false;
      if (q) {
        return (
          r.exerciseName.toLowerCase().includes(q) ||
          r.bestWorkoutName.toLowerCase().includes(q)
        );
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case 'value':
          return b.bestValue - a.bestValue;
        case 'improved':
          return b.prCount - a.prCount || b.bestTimestamp - a.bestTimestamp;
        case 'alpha':
          return a.exerciseName.localeCompare(b.exerciseName);
        case 'recent':
        default:
          return b.bestTimestamp - a.bestTimestamp;
      }
    });

    return list;
  }, [records, searchQuery, filterType, sortBy]);

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className={embedded ? 'space-y-4' : 'space-y-6'}>
      {/* Hero Header & KPI Strip */}
      <div
        className={
          embedded
            ? 'space-y-3'
            : 'bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6'
        }
      >
        {!embedded && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Personal Records
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  All-time best holds, max reps, and PR progression pulled automatically from your logged workouts.
                </p>
              </div>
            </div>

            {onGoToDashboard && (
              <button
                type="button"
                onClick={onGoToDashboard}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                <span>Log Workout on Calendar</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className={`grid grid-cols-2 ${embedded ? 'gap-2.5' : 'lg:grid-cols-4 gap-3'}`}>
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Exercises with PRs</span>
              <Award className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {records.length}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {records.filter((r) => r.unit === 's').length} holds ·{' '}
              {records.filter((r) => r.unit === 'reps').length} rep lifts
            </div>
          </div>

          <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-800">
              <span>PR Milestones</span>
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-950 tabular-nums mt-1">
              {milestones.length}
            </div>
            <div className="text-[11px] text-amber-800/80 mt-0.5">
              {records.filter((r) => r.prCount >= 2).length} exercises improved
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Longest Hold</span>
              <Timer className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {bestHoldRecord ? bestHoldRecord.bestLabel : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate" title={bestHoldRecord?.exerciseName}>
              {bestHoldRecord ? bestHoldRecord.exerciseName : 'Log a hold to track'}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Latest PR</span>
              <TrendingUp className="w-3.5 h-3.5 text-violet-600" />
            </div>
            <div className="text-lg font-bold text-slate-900 tabular-nums mt-1 truncate">
              {latestMilestone ? latestMilestone.label : '—'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate" title={latestMilestone?.exerciseName}>
              {latestMilestone
                ? `${latestMilestone.exerciseName} · ${formatDateShort(latestMilestone.date)}`
                : 'No PRs logged yet'}
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {records.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 sm:p-14 border border-slate-200 shadow-xs text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7 text-amber-500" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900">No Personal Records Logged Yet</h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Click <strong>Log Workout</strong> on the Dashboard calendar, check off completed sets with your reps or hold seconds, and your personal records will automatically appear and update right here.
            </p>
          </div>
          {onGoToDashboard && (
            <button
              type="button"
              onClick={onGoToDashboard}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Dumbbell className="w-4 h-4" />
              <span>Go to Dashboard Calendar</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Filter & Search Toolbar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search exercise or protocol..."
                  className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Filter & Sort Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/80">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'hold', label: 'Holds' },
                      { id: 'reps', label: 'Reps' },
                      { id: 'improved', label: 'Improved' },
                    ] as { id: PRFilterType; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterType(f.id)}
                      className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                        filterType === f.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as PRSortType)}
                  aria-label="Sort personal records"
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="recent">Sort: Most Recent</option>
                  <option value="value">Sort: Highest Value</option>
                  <option value="improved">Sort: Most Improved</option>
                  <option value="alpha">Sort: A–Z</option>
                </select>
              </div>
            </div>

            {filteredRecords.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                No personal records match your current search or filter.
              </div>
            )}

            {/* PR Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
              {filteredRecords.map((rec) => {
                const isExpanded = Boolean(expandedKeys[rec.key]);
                const maxTimelineVal = rec.bestValue || 1;
                const sparkPoints = [...rec.timeline].reverse().slice(-8);

                return (
                  <div
                    key={rec.key}
                    className={`rounded-2xl border bg-white overflow-hidden flex flex-col transition-all ${
                      rec.prCount >= 2
                        ? 'border-amber-300/90 hover:border-amber-400'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="p-4 space-y-3 flex-1">
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-slate-900 leading-snug">
                            {rec.exerciseName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                rec.unit === 's'
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {rec.unit === 's' ? (
                                <Timer className="w-2.5 h-2.5" />
                              ) : (
                                <Repeat className="w-2.5 h-2.5" />
                              )}
                              {rec.unit === 's' ? 'Hold (sec)' : 'Reps'}
                            </span>
                            {rec.prCount >= 2 && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                                <Sparkles className="w-2.5 h-2.5 text-amber-600" />
                                {rec.prCount} PRs
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                          <Trophy className="w-4 h-4 text-amber-500" />
                        </div>
                      </div>

                      {/* Best Value Showcase */}
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70 flex items-end justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            All-Time Best
                          </div>
                          <div className="text-2xl font-black text-slate-900 tabular-nums leading-tight mt-0.5">
                            {rec.bestLabel}
                          </div>
                        </div>

                        <div className="text-right">
                          {rec.delta !== null && rec.previousLabel ? (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                              +{formatPerformanceNumber(rec.delta)}
                              {rec.unit === 's' ? 's' : ''} vs {rec.previousLabel}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-lg">
                              First PR
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Mini Progression Bars */}
                      {sparkPoints.length > 1 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium">
                            <span>Progression ({sparkPoints.length} logs)</span>
                            <span>{rec.sessionsCount} total sessions</span>
                          </div>
                          <div className="flex items-end gap-1 h-8">
                            {sparkPoints.map((pt, i) => {
                              const pct = Math.max(20, Math.round((pt.value / maxTimelineVal) * 100));
                              return (
                                <div
                                  key={`${pt.date}-${i}`}
                                  title={`${formatDateShort(pt.date)}: ${pt.label}${pt.isPR ? ' (PR)' : ''}`}
                                  className={`flex-1 rounded-t transition-all ${
                                    pt.isPR ? 'bg-amber-400' : 'bg-blue-200'
                                  }`}
                                  style={{ height: `${pct}%` }}
                                />
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Metadata */}
                      <div className="text-[11px] text-slate-500 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Set on {formatDateShort(rec.bestDate)}</span>
                        </div>
                        <div className="truncate text-slate-600 font-medium" title={rec.bestWorkoutName}>
                          {rec.bestWorkoutName}
                        </div>
                      </div>
                    </div>

                    {/* Expandable Progression History */}
                    <div className="border-t border-slate-100 bg-slate-50/70">
                      <button
                        type="button"
                        onClick={() => toggleExpand(rec.key)}
                        className="w-full px-4 py-2 text-[11px] font-bold text-slate-600 hover:text-slate-900 flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <span>
                          {isExpanded
                            ? 'Hide History'
                            : `View History (${rec.timeline.length} ${rec.timeline.length === 1 ? 'entry' : 'entries'})`}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            isExpanded ? 'rotate-180 text-blue-600' : 'text-slate-400'
                          }`}
                        />
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-3 space-y-1.5 max-h-52 overflow-y-auto">
                          {rec.timeline.map((pt, idx) => (
                            <div
                              key={`${pt.date}-${idx}`}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] ${
                                pt.isPR
                                  ? 'bg-amber-50/80 border-amber-200'
                                  : 'bg-white border-slate-200/80'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-800 truncate">
                                  {formatDateShort(pt.date)}
                                </div>
                                <div className="text-[10px] text-slate-500 truncate">
                                  {pt.workoutName}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {pt.isPR && (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-400 text-amber-950">
                                    PR
                                  </span>
                                )}
                                <span className="font-mono font-bold text-slate-900">
                                  {pt.label}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent PR Milestones Feed */}
          {milestones.length > 0 && (
            <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-600" />
                  <h2 className="text-sm font-bold text-slate-900">Recent PR Milestones</h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  Latest {Math.min(milestones.length, 12)} achievements
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {milestones.slice(0, 12).map((m) => (
                  <div
                    key={m.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                        <Trophy className="w-3.5 h-3.5 text-amber-500" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{m.exerciseName}</div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {formatDateShort(m.date)} · {m.workoutName}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-9 sm:pl-0 shrink-0">
                      <span className="font-mono font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg">
                        {m.label}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {m.previousLabel ? `prev ${m.previousLabel}` : 'First PR'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
