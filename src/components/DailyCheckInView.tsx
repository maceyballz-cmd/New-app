import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
} from 'lucide-react';
import {
  DEFAULT_DAILY_GOALS,
  DailyCheckInEntry,
  DailyGoal,
  createEmptyCheckIn,
  evaluateAllGoals,
  formatDisplayDate,
  getEffectiveSleepHours,
  getEffectiveSteps,
  getStoredDailyCheckIns,
  getStoredDailyGoals,
  getTodayDateKey,
  hasWorkoutLoggedOnDate,
  saveStoredDailyCheckIns,
  saveStoredDailyGoals,
  shiftDateKey,
} from '../data/dailyCheckInTypes';
import { useSync } from '../context/SyncContext';
import { DailyCheckInForm } from './dailyCheckIn/DailyCheckInForm';
import { DailyGoalsManager } from './dailyCheckIn/DailyGoalsManager';
import { DailyCheckInHistory } from './dailyCheckIn/DailyCheckInHistory';

type SubTab = 'today' | 'goals' | 'history';

interface DailyCheckInViewProps {
  embedded?: boolean;
}

export const DailyCheckInView: React.FC<DailyCheckInViewProps> = ({ embedded = false }) => {
  const {
    user,
    saveDailyCheckInToCloud,
    saveDailyGoalToCloud,
    deleteDailyGoalFromCloud,
    saveAllDailyGoalsToCloud,
  } = useSync();

  const todayKey = getTodayDateKey();
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [subTab, setSubTab] = useState<SubTab>('today');
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [savedFlash, setSavedFlash] = useState<boolean>(false);

  const [checkIns, setCheckIns] = useState<Record<string, DailyCheckInEntry>>(() =>
    getStoredDailyCheckIns()
  );
  const [goals, setGoals] = useState<DailyGoal[]>(() => getStoredDailyGoals());
  const [workoutRevision, setWorkoutRevision] = useState<number>(0);

  // Sync with cloud/local events from other tabs or mobile/desktop
  useEffect(() => {
    const onCheckIns = () => setCheckIns(getStoredDailyCheckIns());
    const onGoals = () => setGoals(getStoredDailyGoals());
    const onWorkout = () => setWorkoutRevision((r) => r + 1);

    window.addEventListener('planche_daily_checkin_updated', onCheckIns);
    window.addEventListener('planche_daily_goals_updated', onGoals);
    window.addEventListener('planche_history_updated', onWorkout);
    window.addEventListener('planche_calendar_updated', onWorkout);
    return () => {
      window.removeEventListener('planche_daily_checkin_updated', onCheckIns);
      window.removeEventListener('planche_daily_goals_updated', onGoals);
      window.removeEventListener('planche_history_updated', onWorkout);
      window.removeEventListener('planche_calendar_updated', onWorkout);
    };
  }, []);

  const currentEntry: DailyCheckInEntry = useMemo(
    () => checkIns[selectedDate] || createEmptyCheckIn(selectedDate),
    [checkIns, selectedDate]
  );

  const workoutLogged = useMemo(
    () => hasWorkoutLoggedOnDate(selectedDate),
    [selectedDate, workoutRevision]
  );

  const goalSummary = useMemo(
    () => evaluateAllGoals(goals, currentEntry, workoutLogged),
    [goals, currentEntry, workoutLogged]
  );

  const persistEntry = useCallback(
    (updated: DailyCheckInEntry, flash = false) => {
      const next = {
        ...getStoredDailyCheckIns(),
        [updated.date]: updated,
      };
      setCheckIns(next);
      saveStoredDailyCheckIns(next, false);
      saveDailyCheckInToCloud(updated);
      if (flash) {
        setSavedFlash(true);
        window.setTimeout(() => setSavedFlash(false), 1800);
      }
    },
    [saveDailyCheckInToCloud]
  );

  const handleSaveForm = (updated: DailyCheckInEntry) => {
    persistEntry(updated, true);
    setIsFormOpen(false);
  };

  const handleToggleBooleanGoal = (goalId: string, currentCompleted: boolean) => {
    const nextProgress = {
      ...currentEntry.goalProgress,
      [goalId]: currentCompleted ? 0 : 1,
    };
    persistEntry({
      ...currentEntry,
      goalProgress: nextProgress,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateNumericGoalProgress = (
    goal: DailyGoal,
    nextVal: number | null
  ) => {
    const now = new Date().toISOString();
    if (goal.metric === 'steps') {
      persistEntry({ ...currentEntry, steps: nextVal, updatedAt: now });
    } else if (goal.metric === 'calories') {
      persistEntry({ ...currentEntry, calories: nextVal, updatedAt: now });
    } else if (goal.metric === 'protein') {
      persistEntry({ ...currentEntry, protein: nextVal, updatedAt: now });
    } else if (goal.metric === 'water') {
      persistEntry({ ...currentEntry, waterLiters: nextVal, updatedAt: now });
    } else if (goal.metric === 'sleep') {
      persistEntry({ ...currentEntry, hoursSlept: nextVal, updatedAt: now });
    } else {
      const nextProgress = { ...currentEntry.goalProgress };
      if (nextVal === null) {
        delete nextProgress[goal.id];
      } else {
        nextProgress[goal.id] = Math.max(0, nextVal);
      }
      persistEntry({ ...currentEntry, goalProgress: nextProgress, updatedAt: now });
    }
  };

  const handleSaveGoal = (goal: DailyGoal) => {
    const exists = goals.some((g) => g.id === goal.id);
    const updated = exists
      ? goals.map((g) => (g.id === goal.id ? goal : g))
      : [...goals, goal];
    setGoals(updated);
    saveStoredDailyGoals(updated, false);
    saveDailyGoalToCloud(goal);
  };

  const handleDeleteGoal = (goalId: string) => {
    const updated = goals.filter((g) => g.id !== goalId);
    setGoals(updated);
    saveStoredDailyGoals(updated, false);
    deleteDailyGoalFromCloud(goalId);
  };

  const handleResetDefaultGoals = () => {
    const now = new Date().toISOString();
    const defaults = DEFAULT_DAILY_GOALS.map((g, idx) => ({
      ...g,
      order: idx,
      updatedAt: now,
    }));
    setGoals(defaults);
    saveStoredDailyGoals(defaults, false);
    saveAllDailyGoalsToCloud(defaults);
  };

  const stepsEff = getEffectiveSteps(currentEntry);
  const sleepEff = getEffectiveSleepHours(currentEntry);

  const stepTarget = goals.find((g) => g.metric === 'steps')?.target ?? null;
  const calTarget = goals.find((g) => g.metric === 'calories')?.target ?? null;
  const proteinTarget = goals.find((g) => g.metric === 'protein')?.target ?? null;
  const waterTarget = goals.find((g) => g.metric === 'water')?.target ?? null;
  const sleepTarget = goals.find((g) => g.metric === 'sleep')?.target ?? null;

  const isSelectedToday = selectedDate === todayKey;

  return (
    <div
      className={`bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 ${
        embedded ? 'p-3.5 sm:p-4' : 'p-4 sm:p-6'
      } space-y-5`}
    >
      {/* Top Bar: Title + Date Navigation + Check-In CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            Daily Check-In
          </h2>
          <p className="text-xs text-slate-400">
            {user ? 'Synced across mobile & desktop' : 'Saved locally — sign in to sync across devices'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              aria-label="Select check-in date"
              className="bg-transparent text-xs font-semibold text-slate-100 px-2 py-1 focus:outline-none [color-scheme:dark] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {!isSelectedToday && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="px-2.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              Today
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setSubTab('today');
              setIsFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {currentEntry.completedAt ? 'Edit Check-In' : 'Complete Daily Check-In'}
            </span>
          </button>
        </div>
      </div>

      {/* Minimal 3-Tab Switcher */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'today', label: 'Today' },
              { id: 'goals', label: 'Goals' },
              { id: 'history', label: 'History' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSubTab(tab.id);
                if (tab.id !== 'today') setIsFormOpen(false);
              }}
              className={`px-3.5 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
                subTab === tab.id
                  ? 'border-blue-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-[11px] text-slate-400 hidden sm:inline">
          {savedFlash ? (
            <span className="text-emerald-400 font-semibold">Saved</span>
          ) : (
            formatDisplayDate(selectedDate)
          )}
        </span>
      </div>

      {/* Inline Check-In Form when active */}
      {subTab === 'today' && isFormOpen && (
        <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 sm:p-5">
          <DailyCheckInForm
            entry={currentEntry}
            onSave={handleSaveForm}
            onCancel={() => setIsFormOpen(false)}
            compact={embedded}
          />
        </div>
      )}

      {/* TAB 1: DAILY DASHBOARD */}
      {subTab === 'today' && !isFormOpen && (
        <div className="space-y-4">
          {/* Section 1: TODAY */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Today
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                {
                  label: 'Steps',
                  value: stepsEff.value !== null ? stepsEff.value.toLocaleString() : '—',
                  target: stepTarget ? `/ ${stepTarget.toLocaleString()}` : null,
                  missing: stepsEff.value === null,
                },
                {
                  label: 'Calories',
                  value: currentEntry.calories !== null ? currentEntry.calories.toLocaleString() : '—',
                  target: calTarget ? `/ ${calTarget.toLocaleString()} kcal` : 'kcal',
                  missing: currentEntry.calories === null,
                },
                {
                  label: 'Protein',
                  value: currentEntry.protein !== null ? `${currentEntry.protein}g` : '—',
                  target: proteinTarget ? `/ ${proteinTarget}g` : null,
                  missing: currentEntry.protein === null,
                },
                {
                  label: 'Water',
                  value: currentEntry.waterLiters !== null ? `${currentEntry.waterLiters}L` : '—',
                  target: waterTarget ? `/ ${waterTarget}L` : null,
                  missing: currentEntry.waterLiters === null,
                },
                {
                  label: 'Sleep',
                  value: sleepEff.value !== null ? `${sleepEff.value}h` : '—',
                  target: sleepTarget ? `/ ${sleepTarget}h` : null,
                  missing: sleepEff.value === null,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1"
                >
                  <span className="text-[11px] font-medium text-slate-400 block">
                    {card.label}
                  </span>
                  <div className="flex items-baseline gap-1 tabular-nums">
                    <span
                      className={`text-lg font-bold ${
                        card.missing ? 'text-slate-600' : 'text-white'
                      }`}
                    >
                      {card.value}
                    </span>
                    {card.target && (
                      <span className="text-[11px] text-slate-500 truncate">
                        {card.target}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Section 2: HOW I FEEL */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                How I Feel
              </h3>
              {currentEntry.completedAt && (
                <span className="text-[11px] text-emerald-400 font-medium">
                  Check-in saved
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: 'Energy', value: currentEntry.energy !== null ? `${currentEntry.energy}/10` : '—' },
                { label: 'Mood', value: currentEntry.mood ?? '—' },
                { label: 'Motivation', value: currentEntry.motivation !== null ? `${currentEntry.motivation}/10` : '—' },
                { label: 'Soreness', value: currentEntry.muscleSoreness !== null ? `${currentEntry.muscleSoreness}/10` : '—' },
                { label: 'Joint Pain', value: currentEntry.jointPain !== null ? `${currentEntry.jointPain}/10` : '—' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-3"
                >
                  <span className="text-[11px] font-medium text-slate-400 block">
                    {item.label}
                  </span>
                  <span
                    className={`text-base font-bold tabular-nums mt-0.5 block ${
                      item.value === '—' ? 'text-slate-600' : 'text-white'
                    }`}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
            {(currentEntry.painLocations.length > 0 || currentEntry.notes) && (
              <div className="bg-slate-900/60 border border-slate-800/80 rounded-lg px-3 py-2 text-xs text-slate-300 space-y-1">
                {currentEntry.painLocations.length > 0 && (
                  <p>
                    <span className="text-slate-500">Pain areas: </span>
                    <span className="text-rose-300 font-medium">
                      {currentEntry.painLocations.join(', ')}
                    </span>
                  </p>
                )}
                {currentEntry.notes && (
                  <p className="text-slate-400">{currentEntry.notes}</p>
                )}
              </div>
            )}
          </section>

          {/* Section 3: DAILY GOALS */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Daily Goals
              </h3>
              <div className="flex items-center gap-3 text-xs tabular-nums">
                <span className="text-emerald-400 font-semibold">
                  {goalSummary.completedCount} done
                </span>
                <span className="text-slate-400">
                  {goalSummary.outstandingCount} left
                </span>
                <span className="text-white font-bold">
                  {goalSummary.overallPercent}%
                </span>
              </div>
            </div>

            {/* Overall Goal Progress Bar */}
            <div className="h-2 bg-slate-900 border border-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${goalSummary.overallPercent}%` }}
              />
            </div>

            <div className="space-y-2">
              {goalSummary.items.map((ev) => {
                const { goal } = ev;
                return (
                  <div
                    key={goal.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-2.5">
                        {goal.kind === 'boolean' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleBooleanGoal(goal.id, ev.completed)}
                            aria-label={`Toggle ${goal.title}`}
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              ev.completed
                                ? 'bg-emerald-600 border-emerald-500 text-white'
                                : 'bg-slate-950 border-slate-700 text-transparent hover:border-slate-500'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              ev.completed
                                ? 'bg-emerald-500'
                                : ev.current !== null && ev.current > 0
                                ? 'bg-blue-500'
                                : 'bg-slate-700'
                            }`}
                          />
                        )}
                        <div className="min-w-0">
                          <span
                            className={`text-sm font-medium block truncate ${
                              ev.completed ? 'text-slate-300' : 'text-slate-100'
                            }`}
                          >
                            {goal.title}
                          </span>
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {goal.kind === 'boolean'
                              ? ev.completed
                                ? ev.source === 'workout'
                                  ? 'Done (logged workout)'
                                  : 'Done'
                                : 'Pending'
                              : `${ev.current !== null ? ev.current.toLocaleString() : '—'} / ${ev.target.toLocaleString()} ${goal.unit}`}
                          </span>
                        </div>
                      </div>

                      {goal.kind === 'number' ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const step =
                                goal.metric === 'water' || goal.metric === 'sleep'
                                  ? 0.5
                                  : goal.metric === 'steps'
                                  ? 500
                                  : goal.metric === 'calories'
                                  ? 100
                                  : goal.metric === 'protein'
                                  ? 10
                                  : 1;
                              const base = ev.current ?? 0;
                              const next = Math.max(0, Math.round((base - step) * 10) / 10);
                              handleUpdateNumericGoalProgress(goal, next);
                            }}
                            className="w-7 h-7 rounded-md bg-slate-950 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                            aria-label={`Decrease ${goal.title}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const step =
                                goal.metric === 'water' || goal.metric === 'sleep'
                                  ? 0.5
                                  : goal.metric === 'steps'
                                  ? 500
                                  : goal.metric === 'calories'
                                  ? 100
                                  : goal.metric === 'protein'
                                  ? 10
                                  : 1;
                              const base = ev.current ?? 0;
                              const next = Math.round((base + step) * 10) / 10;
                              handleUpdateNumericGoalProgress(goal, next);
                            }}
                            className="w-7 h-7 rounded-md bg-slate-950 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                            aria-label={`Increase ${goal.title}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`text-[11px] font-semibold shrink-0 ${
                            ev.completed ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          {ev.completed ? 'Done' : 'To do'}
                        </span>
                      )}
                    </div>

                    <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          ev.completed ? 'bg-emerald-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${ev.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setSubTab('goals')}
                className="text-xs font-medium text-slate-400 hover:text-white cursor-pointer"
              >
                Manage goals
              </button>
              <button
                type="button"
                onClick={() => setIsFormOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {currentEntry.completedAt ? 'Update Daily Check-In' : 'Complete Daily Check-In'}
                </span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: MANAGE GOALS */}
      {subTab === 'goals' && (
        <DailyGoalsManager
          goals={goals}
          evaluations={goalSummary.items}
          onSaveGoal={handleSaveGoal}
          onDeleteGoal={handleDeleteGoal}
          onResetDefaults={handleResetDefaultGoals}
        />
      )}

      {/* TAB 3: HISTORY & AVERAGES */}
      {subTab === 'history' && (
        <DailyCheckInHistory
          checkIns={checkIns}
          goals={goals}
          selectedDate={selectedDate}
          onSelectDate={(dk) => {
            setSelectedDate(dk);
            setSubTab('today');
            setIsFormOpen(true);
          }}
        />
      )}
    </div>
  );
};
