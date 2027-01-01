import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  DailyCheckInEntry,
  DailyGoal,
  WindowAverages,
  computeWindowAverages,
  evaluateAllGoals,
  formatDisplayDate,
  getEffectiveSleepHours,
  getEffectiveSteps,
  getTodayDateKey,
  hasWorkoutLoggedOnDate,
} from '../../data/dailyCheckInTypes';

interface DailyCheckInHistoryProps {
  checkIns: Record<string, DailyCheckInEntry>;
  goals: DailyGoal[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function fmtAvg(val: number | null, suffix: string, isInteger = false): string {
  if (val === null) return '—';
  return isInteger ? `${Math.round(val).toLocaleString()}${suffix}` : `${val}${suffix}`;
}

const AverageRow: React.FC<{ label: string; avg7: WindowAverages; avg30: WindowAverages }> = ({
  label,
  avg7,
  avg30,
}) => {
  let v7 = '—';
  let c7 = 0;
  let v30 = '—';
  let c30 = 0;

  if (label === 'Sleep') {
    v7 = fmtAvg(avg7.sleepAvg, 'h');
    c7 = avg7.sleepCount;
    v30 = fmtAvg(avg30.sleepAvg, 'h');
    c30 = avg30.sleepCount;
  } else if (label === 'Energy') {
    v7 = fmtAvg(avg7.energyAvg, '/10');
    c7 = avg7.energyCount;
    v30 = fmtAvg(avg30.energyAvg, '/10');
    c30 = avg30.energyCount;
  } else if (label === 'Pain') {
    v7 = fmtAvg(avg7.painAvg, '/10');
    c7 = avg7.painCount;
    v30 = fmtAvg(avg30.painAvg, '/10');
    c30 = avg30.painCount;
  } else if (label === 'Steps') {
    v7 = fmtAvg(avg7.stepsAvg, '', true);
    c7 = avg7.stepsCount;
    v30 = fmtAvg(avg30.stepsAvg, '', true);
    c30 = avg30.stepsCount;
  } else if (label === 'Goal completion') {
    v7 = fmtAvg(avg7.goalCompletionAvg, '%', true);
    c7 = avg7.goalCompletionCount;
    v30 = fmtAvg(avg30.goalCompletionAvg, '%', true);
    c30 = avg30.goalCompletionCount;
  }

  return (
    <tr className="border-b border-slate-800/80 last:border-b-0">
      <td className="py-2.5 pr-3 text-xs font-medium text-slate-300">{label}</td>
      <td className="py-2.5 px-3 text-right tabular-nums">
        <span className="text-sm font-semibold text-slate-100">{v7}</span>
        {c7 > 0 && <span className="ml-1.5 text-[10px] text-slate-500">({c7}d)</span>}
      </td>
      <td className="py-2.5 pl-3 text-right tabular-nums">
        <span className="text-sm font-semibold text-slate-100">{v30}</span>
        {c30 > 0 && <span className="ml-1.5 text-[10px] text-slate-500">({c30}d)</span>}
      </td>
    </tr>
  );
};

export const DailyCheckInHistory: React.FC<DailyCheckInHistoryProps> = ({
  checkIns,
  goals,
  selectedDate,
  onSelectDate,
}) => {
  const todayKey = getTodayDateKey();
  const [monthCursor, setMonthCursor] = useState<Date>(() => {
    const [y, m] = todayKey.split('-').map(Number);
    return new Date(y, (m || 1) - 1, 1);
  });

  const avg7 = useMemo(
    () => computeWindowAverages(checkIns, goals, todayKey, 7),
    [checkIns, goals, todayKey]
  );
  const avg30 = useMemo(
    () => computeWindowAverages(checkIns, goals, todayKey, 30),
    [checkIns, goals, todayKey]
  );

  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const monthLabel = monthCursor.toLocaleString(undefined, { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const recentEntries = useMemo(() => {
    return Object.values(checkIns)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 30);
  }, [checkIns]);

  const getMoodDotClass = (mood: DailyCheckInEntry['mood']): string => {
    if (mood === 'Great') return 'bg-emerald-400';
    if (mood === 'Good') return 'bg-blue-400';
    if (mood === 'Okay') return 'bg-amber-400';
    if (mood === 'Bad') return 'bg-rose-400';
    return 'bg-slate-400';
  };

  return (
    <div className="space-y-4">
      {/* 7-Day & 30-Day Averages */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Averages
          </h3>
          <span className="text-[11px] text-slate-500">Logged days only</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] text-slate-500">
                <th className="py-1.5 pr-3 font-medium">Metric</th>
                <th className="py-1.5 px-3 font-medium text-right">7-Day Avg</th>
                <th className="py-1.5 pl-3 font-medium text-right">30-Day Avg</th>
              </tr>
            </thead>
            <tbody>
              <AverageRow label="Sleep" avg7={avg7} avg30={avg30} />
              <AverageRow label="Energy" avg7={avg7} avg30={avg30} />
              <AverageRow label="Pain" avg7={avg7} avg30={avg30} />
              <AverageRow label="Steps" avg7={avg7} avg30={avg30} />
              <AverageRow label="Goal completion" avg7={avg7} avg30={avg30} />
            </tbody>
          </table>
        </div>
      </div>

      {/* Compact Monthly Calendar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-100">{monthLabel}</h3>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMonthCursor(new Date(year, month - 1, 1))}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMonthCursor(new Date(year, month + 1, 1))}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-slate-500">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1">
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
            <div key={`empty-${idx}`} className="h-10" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const day = idx + 1;
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const entry = checkIns[dateKey];
            const isSelected = dateKey === selectedDate;
            const isToday = dateKey === todayKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => onSelectDate(dateKey)}
                className={`h-10 rounded-lg border flex flex-col items-center justify-center gap-0.5 text-xs tabular-nums transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600/20 border-blue-500 text-white font-bold'
                    : entry
                    ? 'bg-slate-950 border-slate-700 text-slate-100 hover:border-slate-500'
                    : 'bg-slate-950/50 border-slate-800/60 text-slate-500 hover:text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className={isToday ? 'underline decoration-blue-400 underline-offset-2' : ''}>
                  {day}
                </span>
                {entry ? (
                  <span className={`w-1.5 h-1.5 rounded-full ${getMoodDotClass(entry.mood)}`} />
                ) : (
                  <span className="w-1.5 h-1.5" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 text-[10px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Great
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" /> Good
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Okay
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" /> Bad
          </span>
          <span className="ml-auto">Tap any day to view or edit</span>
        </div>
      </div>

      {/* Recent Check-Ins List */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Recent Check-Ins
        </h3>
        {recentEntries.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No check-ins recorded yet. Complete today&apos;s check-in to start tracking.
          </p>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {recentEntries.map((entry) => {
              const stepsEff = getEffectiveSteps(entry);
              const sleepEff = getEffectiveSleepHours(entry);
              const goalEval = evaluateAllGoals(
                goals,
                entry,
                hasWorkoutLoggedOnDate(entry.date)
              );

              return (
                <button
                  key={entry.date}
                  type="button"
                  onClick={() => onSelectDate(entry.date)}
                  className="w-full py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-slate-800/40 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${getMoodDotClass(entry.mood)}`} />
                      <span className="text-xs font-semibold text-slate-100">
                        {formatDisplayDate(entry.date)}
                      </span>
                      {entry.mood && (
                        <span className="text-[11px] text-slate-400">{entry.mood}</span>
                      )}
                    </div>
                    {entry.notes && (
                      <p className="text-[11px] text-slate-500 truncate mt-0.5 pl-4">
                        {entry.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400 tabular-nums shrink-0">
                    <span>E: {entry.energy ?? '—'}</span>
                    <span>S: {sleepEff.value !== null ? `${sleepEff.value}h` : '—'}</span>
                    <span>P: {entry.jointPain ?? '—'}</span>
                    <span className="hidden sm:inline">
                      {stepsEff.value !== null ? `${stepsEff.value.toLocaleString()} steps` : '—'}
                    </span>
                    <span className="text-slate-200 font-semibold">
                      {goalEval.overallPercent}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
