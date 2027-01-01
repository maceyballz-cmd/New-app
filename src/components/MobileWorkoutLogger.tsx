import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Play,
  Check,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Clock,
  Dumbbell,
  Scale,
  Eraser,
  ArrowRight,
  Compass,
  Trophy,
  ClipboardCheck,
} from 'lucide-react';
import {
  WorkoutType,
  WorkoutProgram,
  WORKOUT_TYPES,
  getWorkoutProgram,
} from '../data/programData';
import {
  WeeklyProgressEntry,
  calculateDateForWeekDay,
  calculateSevenDayAverage,
  findWeekAndDayForDate,
  normalizeDailyWeighIns,
  getStoredTransformationData,
  saveStoredTransformationData,
} from '../data/transformationData';
import { useSync } from '../context/SyncContext';
import { WorkoutSessionCompanion } from './WorkoutSessionCompanion';
import { TacticalActionPlanModal } from './TacticalActionPlanModal';
import { PersonalRecordsModal } from './PersonalRecordsModal';
import { DailyCheckInModal } from './DailyCheckInModal';
import { UserAuthButton } from './UserAuthButton';
import { CloudSyncButton } from './CloudSyncButton';
import { sound } from '../utils/sound';

const MOBILE_SELECTED_PROTOCOL_KEY = 'planche_mobile_selected_protocol';
const MOBILE_IN_SESSION_KEY = 'planche_mobile_in_session';
const WEIGHIN_UNIT_KEY = 'planche_daily_weighin_unit';
const KG_PER_LB = 0.45359237;

const PROTOCOL_DISPLAY: Record<
  WorkoutType,
  {
    title: string;
    activeCard: string;
    activeDot: string;
    activeBadge: string;
  }
> = {
  max: {
    title: '100% Max Intensity',
    activeCard: 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-500/20',
    activeDot: 'bg-amber-500',
    activeBadge: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  submax: {
    title: '50–60% Submax Intensity',
    activeCard: 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20',
    activeDot: 'bg-blue-600',
    activeBadge: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  gtg: {
    title: 'GTG 20–30%',
    activeCard: 'border-violet-600 bg-violet-50/70 ring-2 ring-violet-600/20',
    activeDot: 'bg-violet-600',
    activeBadge: 'bg-violet-100 text-violet-900 border-violet-300',
  },
  recovery: {
    title: '0–10% Nothing/Active Recovery',
    activeCard: 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/20',
    activeDot: 'bg-emerald-600',
    activeBadge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
};

function getSavedSetCounts(program: WorkoutProgram): { completed: number; total: number } {
  let total = 0;
  let completed = 0;
  let parsed: Record<string, boolean[]> | null = null;
  try {
    const raw = localStorage.getItem(`planche_active_progress_${program.id}`);
    if (raw) parsed = JSON.parse(raw) as Record<string, boolean[]>;
  } catch {
    parsed = null;
  }

  program.phases.forEach((phase) => {
    const isCircuit = phase.id === 1 && Boolean(phase.isSupersetCircuit) && phase.exercises.length > 1;
    if (isCircuit) {
      total += 1;
      if (parsed) {
        const allDone = phase.exercises.every((ex) => {
          const arr = parsed?.[ex.id];
          const needed = ex.defaultSets || 1;
          return Array.isArray(arr) && arr.slice(0, needed).length === needed && arr.slice(0, needed).every(Boolean);
        });
        if (allDone) completed += 1;
      }
      return;
    }
    phase.exercises.forEach((ex) => {
      const needed = ex.defaultSets || 1;
      total += needed;
      if (parsed) {
        const arr = parsed[ex.id];
        if (Array.isArray(arr)) {
          completed += arr.slice(0, needed).filter(Boolean).length;
        }
      }
    });
  });

  return { completed, total };
}

function formatLbsForUnit(lbsStr: string, targetUnit: 'lbs' | 'kg'): string {
  const trimmed = String(lbsStr ?? '').trim();
  if (!trimmed) return '';
  const num = parseFloat(trimmed);
  if (Number.isNaN(num) || num <= 0) return '';
  if (targetUnit === 'lbs') return trimmed;
  return (num * KG_PER_LB).toFixed(1);
}

function sanitizeDecimalInput(rawInput: string): string {
  const cleaned = rawInput.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  return parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
}

export const MobileWorkoutLogger: React.FC = () => {
  const { saveTransformationToCloud } = useSync();

  const [selectedType, setSelectedType] = useState<WorkoutType>(() => {
    try {
      const saved = localStorage.getItem(MOBILE_SELECTED_PROTOCOL_KEY) as WorkoutType | null;
      if (saved && WORKOUT_TYPES.some((w) => w.id === saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'submax';
  });

  const [inSession, setInSession] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MOBILE_IN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [currentWorkout, setCurrentWorkout] = useState<WorkoutProgram>(() =>
    getWorkoutProgram(selectedType)
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(sound.isEnabled());
  const [showTacticalPlanModal, setShowTacticalPlanModal] = useState<boolean>(false);
  const [showPersonalRecordsModal, setShowPersonalRecordsModal] = useState<boolean>(false);
  const [showDailyCheckInModal, setShowDailyCheckInModal] = useState<boolean>(false);

  // Morning Weight (AM Weigh-In) State synced with Transformation / Nutrition data
  const [transData, setTransData] = useState<{
    startDate: string;
    entries: WeeklyProgressEntry[];
  }>(() => getStoredTransformationData());

  const [weighInUnit, setWeighInUnit] = useState<'lbs' | 'kg'>(() => {
    try {
      return localStorage.getItem(WEIGHIN_UNIT_KEY) === 'kg' ? 'kg' : 'lbs';
    } catch {
      return 'lbs';
    }
  });

  const [selectedSlot, setSelectedSlot] = useState<{ weekNumber: number; dayIdx: number }>(() => {
    const initial = getStoredTransformationData();
    const matched = findWeekAndDayForDate(initial.startDate);
    return { weekNumber: matched.weekNumber, dayIdx: matched.dayIdx };
  });

  const hasManuallyNavigatedSlotRef = useRef(false);
  const isWeightInputFocusedRef = useRef(false);

  const [weightDraft, setWeightDraft] = useState<string>(() => {
    const initial = getStoredTransformationData();
    const matched = findWeekAndDayForDate(initial.startDate);
    const entry = initial.entries.find((e) => e.weekNumber === matched.weekNumber);
    const weighIns = normalizeDailyWeighIns(entry?.dailyWeighIns);
    return formatLbsForUnit(weighIns[matched.dayIdx] || '', weighInUnit);
  });

  const [justSavedFlash, setJustSavedFlash] = useState<boolean>(false);
  const [appliedAvgFlash, setAppliedAvgFlash] = useState<boolean>(false);

  // Keep workout program synced with selectedType & any cloud-synced custom workouts
  useEffect(() => {
    setCurrentWorkout(getWorkoutProgram(selectedType));
    try {
      localStorage.setItem(MOBILE_SELECTED_PROTOCOL_KEY, selectedType);
    } catch {
      // ignore
    }
  }, [selectedType]);

  useEffect(() => {
    try {
      localStorage.setItem(MOBILE_IN_SESSION_KEY, String(inSession));
    } catch {
      // ignore
    }
  }, [inSession]);

  useEffect(() => {
    try {
      localStorage.setItem(WEIGHIN_UNIT_KEY, weighInUnit);
    } catch {
      // ignore
    }
  }, [weighInUnit]);

  useEffect(() => {
    const handleWorkoutUpdated = () => {
      setCurrentWorkout(getWorkoutProgram(selectedType));
    };
    window.addEventListener('planche_workout_updated', handleWorkoutUpdated);
    return () => window.removeEventListener('planche_workout_updated', handleWorkoutUpdated);
  }, [selectedType]);

  // Listen for cloud or desktop updates to transformation weigh-in data
  useEffect(() => {
    const handleTransformationUpdated = () => {
      const latest = getStoredTransformationData();
      setTransData((prev) => {
        if (prev.startDate !== latest.startDate && !hasManuallyNavigatedSlotRef.current) {
          const matched = findWeekAndDayForDate(latest.startDate);
          setSelectedSlot({ weekNumber: matched.weekNumber, dayIdx: matched.dayIdx });
        }
        return latest;
      });
    };

    window.addEventListener('planche_transformation_updated', handleTransformationUpdated);
    return () =>
      window.removeEventListener('planche_transformation_updated', handleTransformationUpdated);
  }, []);

  const currentEntry = useMemo(
    () =>
      transData.entries.find((e) => e.weekNumber === selectedSlot.weekNumber) ||
      transData.entries[0],
    [transData.entries, selectedSlot.weekNumber]
  );

  const storedLbsArray = useMemo(
    () => normalizeDailyWeighIns(currentEntry?.dailyWeighIns),
    [currentEntry]
  );

  const storedSlotValueLbs = storedLbsArray[selectedSlot.dayIdx] || '';

  // Keep draft synced with selected date/unit/remote updates when user isn't actively typing
  useEffect(() => {
    if (!isWeightInputFocusedRef.current) {
      setWeightDraft(formatLbsForUnit(storedSlotValueLbs, weighInUnit));
    }
  }, [storedSlotValueLbs, weighInUnit, selectedSlot.weekNumber, selectedSlot.dayIdx]);

  const statsLbs = useMemo(() => calculateSevenDayAverage(storedLbsArray), [storedLbsArray]);

  const todaySlot = useMemo(
    () => findWeekAndDayForDate(transData.startDate),
    [transData.startDate]
  );

  const isViewingToday =
    todaySlot.inSchedule &&
    selectedSlot.weekNumber === todaySlot.weekNumber &&
    selectedSlot.dayIdx === todaySlot.dayIdx;

  const selectedDateInfo = useMemo(
    () =>
      calculateDateForWeekDay(transData.startDate, selectedSlot.weekNumber, selectedSlot.dayIdx),
    [transData.startDate, selectedSlot.weekNumber, selectedSlot.dayIdx]
  );

  const dayMetaList = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        dayIdx: i,
        ...calculateDateForWeekDay(transData.startDate, selectedSlot.weekNumber, i),
      })),
    [transData.startDate, selectedSlot.weekNumber]
  );

  // Previous logged day weigh-in before the selected slot (for quick morning delta hint)
  const previousLoggedLbs = useMemo(() => {
    for (let d = selectedSlot.dayIdx - 1; d >= 0; d--) {
      const val = parseFloat(storedLbsArray[d] || '');
      if (!Number.isNaN(val) && val > 0) return val;
    }
    if (selectedSlot.weekNumber > 0) {
      const prevWeekEntry = transData.entries.find(
        (e) => e.weekNumber === selectedSlot.weekNumber - 1
      );
      const prevArr = normalizeDailyWeighIns(prevWeekEntry?.dailyWeighIns);
      for (let d = 6; d >= 0; d--) {
        const val = parseFloat(prevArr[d] || '');
        if (!Number.isNaN(val) && val > 0) return val;
      }
    }
    return null;
  }, [storedLbsArray, transData.entries, selectedSlot.weekNumber, selectedSlot.dayIdx]);

  const prevWeekAvgLbs = useMemo(() => {
    if (selectedSlot.weekNumber <= 0) return null;
    const prevEntry = transData.entries.find(
      (e) => e.weekNumber === selectedSlot.weekNumber - 1
    );
    if (!prevEntry) return null;
    const prevStats = calculateSevenDayAverage(prevEntry.dailyWeighIns);
    if (prevStats.avg !== null) return prevStats.avg;
    const manual = parseFloat(prevEntry.weight);
    return !Number.isNaN(manual) && manual > 0 ? manual : null;
  }, [transData.entries, selectedSlot.weekNumber]);

  const persistTransformationEntries = (nextEntries: WeeklyProgressEntry[]) => {
    const nextData = { startDate: transData.startDate, entries: nextEntries };
    setTransData(nextData);
    saveStoredTransformationData(transData.startDate, nextEntries);
    window.dispatchEvent(new Event('planche_transformation_updated'));
    void saveTransformationToCloud(transData.startDate, nextEntries);
  };

  const handleSelectDay = (weekNumber: number, dayIdx: number) => {
    hasManuallyNavigatedSlotRef.current = true;
    isWeightInputFocusedRef.current = false;
    setSelectedSlot({ weekNumber, dayIdx });
  };

  const handleStepDay = (delta: number) => {
    const absoluteDay = selectedSlot.weekNumber * 7 + selectedSlot.dayIdx + delta;
    const clamped = Math.max(0, Math.min(13 * 7 - 1, absoluteDay));
    handleSelectDay(Math.floor(clamped / 7), clamped % 7);
  };

  const handleJumpToday = () => {
    hasManuallyNavigatedSlotRef.current = false;
    isWeightInputFocusedRef.current = false;
    setSelectedSlot({ weekNumber: todaySlot.weekNumber, dayIdx: todaySlot.dayIdx });
  };

  const handleSaveMorningWeight = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = weightDraft.trim();
    let lbsToStore = '';

    if (trimmed !== '') {
      const parsed = parseFloat(trimmed);
      if (Number.isNaN(parsed) || parsed <= 0) {
        return;
      }
      lbsToStore = weighInUnit === 'lbs' ? trimmed : (parsed / KG_PER_LB).toFixed(2);
    }

    const nextEntries = transData.entries.map((entry) => {
      if (entry.weekNumber !== selectedSlot.weekNumber) return entry;
      const nextWeighIns = normalizeDailyWeighIns(entry.dailyWeighIns);
      nextWeighIns[selectedSlot.dayIdx] = lbsToStore;
      return { ...entry, dailyWeighIns: nextWeighIns };
    });

    isWeightInputFocusedRef.current = false;
    persistTransformationEntries(nextEntries);
    setJustSavedFlash(true);
    setTimeout(() => setJustSavedFlash(false), 1800);
  };

  const handleClearDayWeight = () => {
    setWeightDraft('');
    const nextEntries = transData.entries.map((entry) => {
      if (entry.weekNumber !== selectedSlot.weekNumber) return entry;
      const nextWeighIns = normalizeDailyWeighIns(entry.dailyWeighIns);
      nextWeighIns[selectedSlot.dayIdx] = '';
      return { ...entry, dailyWeighIns: nextWeighIns };
    });
    isWeightInputFocusedRef.current = false;
    persistTransformationEntries(nextEntries);
  };

  const handleApplyAvgToWeekWeight = () => {
    if (statsLbs.avg === null) return;
    const avgLbsStr = statsLbs.avg.toFixed(1);
    const nextEntries = transData.entries.map((entry) =>
      entry.weekNumber === selectedSlot.weekNumber ? { ...entry, weight: avgLbsStr } : entry
    );
    persistTransformationEntries(nextEntries);
    setAppliedAvgFlash(true);
    setTimeout(() => setAppliedAvgFlash(false), 1800);
  };

  const handleSelectProtocol = (type: WorkoutType) => {
    setSelectedType(type);
    setCurrentWorkout(getWorkoutProgram(type));
  };

  const handleStartSession = () => {
    setCurrentWorkout(getWorkoutProgram(selectedType));
    setInSession(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    sound.setEnabled(next);
    setSoundEnabled(next);
  };

  const selectedMeta = WORKOUT_TYPES.find((w) => w.id === selectedType) || WORKOUT_TYPES[1];
  const selectedSavedCounts = useMemo(
    () => getSavedSetCounts(currentWorkout),
    [currentWorkout, inSession]
  );

  const avgDisplay =
    statsLbs.avg !== null
      ? weighInUnit === 'kg'
        ? statsLbs.avg * KG_PER_LB
        : statsLbs.avg
      : null;

  const weeklyAvgDeltaDisplay =
    statsLbs.avg !== null && prevWeekAvgLbs !== null
      ? (weighInUnit === 'kg' ? KG_PER_LB : 1) * (statsLbs.avg - prevWeekAvgLbs)
      : null;

  const storedSlotNumLbs = parseFloat(storedSlotValueLbs);
  const dayDeltaDisplay =
    !Number.isNaN(storedSlotNumLbs) && storedSlotNumLbs > 0 && previousLoggedLbs !== null
      ? (weighInUnit === 'kg' ? KG_PER_LB : 1) * (storedSlotNumLbs - previousLoggedLbs)
      : null;

  const isAtFirstDay = selectedSlot.weekNumber === 0 && selectedSlot.dayIdx === 0;
  const isAtLastDay = selectedSlot.weekNumber === 12 && selectedSlot.dayIdx === 6;
  const formattedStoredDraft = formatLbsForUnit(storedSlotValueLbs, weighInUnit);
  const hasUnsavedChanges = weightDraft.trim() !== formattedStoredDraft.trim();
  const weekWeightMatchesAvg =
    statsLbs.avg !== null &&
    currentEntry?.weight?.trim() === statsLbs.avg.toFixed(1);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans pb-6">
      {/* Compact Mobile Header: Statics Lab branding + Firebase Account/Sync + Sound */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center min-w-0">
            <img
              src="/assets/aistudio/Futuristic_Statics_Lab_Logo_b6b02811.png"
              alt="Statics Lab"
              className="h-9 sm:h-10 w-auto object-contain shrink-0"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <UserAuthButton />
            <CloudSyncButton />
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable audio cues'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-slate-700" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/90">
          <div className="max-w-2xl mx-auto px-4 py-1.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowTacticalPlanModal(true)}
              className="w-full py-2 px-2.5 text-xs font-bold rounded-xl text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 shadow-2xs active:scale-[0.99]"
            >
              <Compass className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">Tactical Action Plan</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPersonalRecordsModal(true)}
              className="w-full py-2 px-2.5 text-xs font-bold rounded-xl text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 shadow-2xs active:scale-[0.99]"
            >
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="truncate">Personal Records</span>
            </button>
          </div>
          <div className="max-w-2xl mx-auto px-4 pb-1.5">
            <button
              type="button"
              onClick={() => setShowDailyCheckInModal(true)}
              className="w-full py-2 px-3 text-xs font-bold rounded-xl text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 text-slate-100 bg-slate-900 hover:bg-slate-800 border border-slate-800 shadow-2xs active:scale-[0.99]"
            >
              <ClipboardCheck className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Daily Check-In</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 pt-4">
        {!inSession ? (
          <div className="space-y-5">
            {/* Morning Weight Quick-Log Card */}
            <section
              aria-label="Morning Weight Logger"
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3.5"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                    <Scale className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-900 leading-tight">
                      Morning Weight
                    </h2>
                    <p className="text-[11px] text-slate-500 truncate">
                      AM weigh-in · syncs with 7-day average
                    </p>
                  </div>
                </div>

                {/* Unit Toggle */}
                <div
                  className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 shrink-0"
                  role="group"
                  aria-label="Weight unit"
                >
                  {(['lbs', 'kg'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        if (u === weighInUnit) return;
                        isWeightInputFocusedRef.current = false;
                        setWeighInUnit(u);
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        weighInUnit === u
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              {/* 7-Day Average Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    7-Day Avg
                  </span>
                  <span className="text-base font-black text-slate-900">
                    {avgDisplay !== null ? `${avgDisplay.toFixed(1)} ${weighInUnit}` : '—'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    ({statsLbs.count}/7d)
                  </span>
                  {weeklyAvgDeltaDisplay !== null && (
                    <span
                      className={`text-[11px] font-semibold ${
                        weeklyAvgDeltaDisplay < 0
                          ? 'text-emerald-700'
                          : weeklyAvgDeltaDisplay > 0
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {weeklyAvgDeltaDisplay > 0 ? '+' : ''}
                      {weeklyAvgDeltaDisplay.toFixed(1)} vs W{selectedSlot.weekNumber - 1}
                    </span>
                  )}
                </div>

                {avgDisplay !== null && (
                  <button
                    type="button"
                    onClick={handleApplyAvgToWeekWeight}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      appliedAvgFlash || weekWeightMatchesAvg
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700'
                    }`}
                  >
                    {appliedAvgFlash || weekWeightMatchesAvg ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Wk {selectedSlot.weekNumber} Synced</span>
                      </>
                    ) : (
                      <>
                        <span>Use Avg</span>
                        <ArrowRight className="w-3 h-3" />
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Date Stepper */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleStepDay(-1)}
                  disabled={isAtFirstDay}
                  aria-label="Previous day"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-center gap-2 min-w-0 flex-1">
                  <span className="text-xs font-bold text-slate-800 truncate">
                    {currentEntry?.weekLabel || `Week ${selectedSlot.weekNumber}`} ·{' '}
                    {selectedDateInfo.weekday
                      ? `${selectedDateInfo.weekday}, ${selectedDateInfo.shortLabel}`
                      : selectedDateInfo.shortLabel}
                  </span>
                  {selectedDateInfo.isToday && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wide shrink-0">
                      Today
                    </span>
                  )}
                  {!isViewingToday && todaySlot.inSchedule && (
                    <button
                      type="button"
                      onClick={handleJumpToday}
                      className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold hover:bg-blue-100 transition-colors cursor-pointer shrink-0"
                    >
                      Today
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleStepDay(1)}
                  disabled={isAtLastDay}
                  aria-label="Next day"
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* 7-Day Selector Pills for Active Week */}
              <div className="grid grid-cols-7 gap-1.5">
                {dayMetaList.map((day) => {
                  const isDaySelected = day.dayIdx === selectedSlot.dayIdx;
                  const formattedVal = formatLbsForUnit(
                    storedLbsArray[day.dayIdx] || '',
                    weighInUnit
                  );
                  const hasVal = formattedVal !== '';
                  return (
                    <button
                      key={day.dayIdx}
                      type="button"
                      onClick={() => handleSelectDay(selectedSlot.weekNumber, day.dayIdx)}
                      className={`py-1.5 px-1 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[46px] ${
                        isDaySelected
                          ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                          : hasVal
                          ? 'bg-emerald-50/70 border-emerald-200 text-slate-800 hover:border-emerald-300'
                          : 'bg-slate-50/80 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold leading-none ${
                          isDaySelected
                            ? 'text-blue-100'
                            : day.isToday
                            ? 'text-blue-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {day.weekday ? day.weekday.slice(0, 2) : `D${day.dayIdx + 1}`}
                      </span>
                      <span
                        className={`text-[11px] font-bold tabular-nums mt-1 leading-none ${
                          isDaySelected
                            ? 'text-white'
                            : hasVal
                            ? 'text-slate-900'
                            : 'text-slate-400'
                        }`}
                      >
                        {hasVal ? formattedVal : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Touch-Friendly Weight Input + Save Row */}
              <form onSubmit={handleSaveMorningWeight} className="flex items-stretch gap-2">
                <div className="relative flex-1 min-w-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Morning weight in ${weighInUnit}`}
                    placeholder={weighInUnit === 'lbs' ? 'e.g. 164.2' : 'e.g. 74.5'}
                    value={weightDraft}
                    onFocus={() => {
                      isWeightInputFocusedRef.current = true;
                    }}
                    onBlur={() => {
                      isWeightInputFocusedRef.current = false;
                    }}
                    onChange={(e) => setWeightDraft(sanitizeDecimalInput(e.target.value))}
                    className="w-full min-h-[48px] pl-3.5 pr-16 rounded-xl border border-slate-300 bg-white text-base font-bold text-slate-900 tabular-nums placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                  <div className="absolute inset-y-0 right-2 flex items-center gap-1">
                    {(weightDraft !== '' || storedSlotValueLbs !== '') && (
                      <button
                        type="button"
                        onClick={handleClearDayWeight}
                        aria-label="Clear day's weight"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Eraser className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span className="text-xs font-bold text-slate-400 pr-1 select-none">
                      {weighInUnit}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className={`min-h-[48px] px-5 rounded-xl font-bold text-sm transition-all cursor-pointer shrink-0 flex items-center justify-center gap-1.5 active:scale-[0.98] ${
                    justSavedFlash
                      ? 'bg-emerald-600 text-white'
                      : hasUnsavedChanges
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {justSavedFlash ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <span>Save</span>
                  )}
                </button>
              </form>

              {/* Contextual Feedback Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  {justSavedFlash ? (
                    <span className="text-emerald-700 font-semibold">
                      Saved to {currentEntry?.weekLabel} · Day {selectedSlot.dayIdx + 1}
                    </span>
                  ) : dayDeltaDisplay !== null ? (
                    <span className="tabular-nums">
                      <strong
                        className={
                          dayDeltaDisplay < 0
                            ? 'text-emerald-700'
                            : dayDeltaDisplay > 0
                            ? 'text-amber-700'
                            : 'text-slate-700'
                        }
                      >
                        {dayDeltaDisplay > 0 ? '+' : ''}
                        {dayDeltaDisplay.toFixed(1)} {weighInUnit}
                      </strong>{' '}
                      vs previous logged day
                    </span>
                  ) : storedSlotValueLbs ? (
                    <span>
                      Logged: {formatLbsForUnit(storedSlotValueLbs, weighInUnit)} {weighInUnit}
                    </span>
                  ) : (
                    <span>Enter morning weight before food or water.</span>
                  )}
                </span>
                {!todaySlot.inSchedule && (
                  <span className="text-amber-700 font-medium">
                    Today is outside the 13-week block
                  </span>
                )}
              </div>
            </section>

            {/* Protocol Selector Heading */}
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                Select Workout Protocol
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Choose today&apos;s training intensity and launch your live workout session.
              </p>
            </div>

            {/* Four Workout Protocol Selection Buttons */}
            <div className="space-y-3" role="radiogroup" aria-label="Workout Protocol">
              {WORKOUT_TYPES.map((protocol) => {
                const isSelected = selectedType === protocol.id;
                const display = PROTOCOL_DISPLAY[protocol.id];
                const program = getWorkoutProgram(protocol.id);
                const counts = getSavedSetCounts(program);
                const exerciseCount = program.phases.reduce(
                  (acc, p) => acc + p.exercises.length,
                  0
                );

                return (
                  <button
                    key={protocol.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectProtocol(protocol.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer min-h-[76px] flex items-center justify-between gap-3 active:scale-[0.99] ${
                      isSelected
                        ? display.activeCard
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            isSelected ? display.activeDot : 'bg-slate-300'
                          }`}
                        />
                        <span className="text-base font-bold text-slate-900 tracking-tight">
                          {display.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 pl-4.5">
                        {protocol.sublabel}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pl-4.5 pt-0.5 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Dumbbell className="w-3 h-3 text-slate-400" />
                          {exerciseCount} exercises · {counts.total} sets
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {program.meta.sessionDuration}
                        </span>
                        {counts.completed > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-blue-700">
                              {counts.completed}/{counts.total} logged
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                        isSelected
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-slate-50 border-slate-200 text-transparent'
                      }`}
                    >
                      <Check className="w-4 h-4" />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Start Session CTA */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleStartSession}
                className="w-full min-h-[54px] px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white font-bold text-base shadow-md transition-all cursor-pointer flex items-center justify-center gap-2.5"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>
                  {selectedSavedCounts.completed > 0
                    ? `Start Session (Resume ${selectedSavedCounts.completed}/${selectedSavedCounts.total} Sets)`
                    : 'Start Session'}
                </span>
              </button>
              <p className="text-center text-[11px] text-slate-500 mt-2.5">
                Selected: <strong className="text-slate-800">{PROTOCOL_DISPLAY[selectedMeta.id].title}</strong> · {currentWorkout.meta.targetRPE}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Minimal Return-to-Protocol Bar */}
            <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-2xs">
              <button
                type="button"
                onClick={() => setInSession(false)}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Protocols</span>
              </button>

              <span className="text-xs font-bold text-slate-800 truncate">
                {PROTOCOL_DISPLAY[selectedType].title}
              </span>
            </div>

            {/* Reused Live Session Component */}
            <WorkoutSessionCompanion workout={currentWorkout} />
          </div>
        )}
      </main>

      {/* View-Only Tactical Action Plan Popup */}
      <TacticalActionPlanModal
        isOpen={showTacticalPlanModal}
        onClose={() => setShowTacticalPlanModal(false)}
      />

      {/* Personal Records Popup */}
      <PersonalRecordsModal
        isOpen={showPersonalRecordsModal}
        onClose={() => setShowPersonalRecordsModal(false)}
      />

      {/* Daily Check-In Popup */}
      <DailyCheckInModal
        isOpen={showDailyCheckInModal}
        onClose={() => setShowDailyCheckInModal(false)}
      />
    </div>
  );
};
