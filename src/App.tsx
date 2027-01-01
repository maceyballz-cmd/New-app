/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { HeaderNav, AppTab } from './components/HeaderNav';
import { HeroOverview } from './components/HeroOverview';
import { WorkoutSessionCompanion } from './components/WorkoutSessionCompanion';
import { PersonalRecordsView } from './components/PersonalRecordsView';
import { DailyCheckInView } from './components/DailyCheckInView';
import { DailyCheckInModal } from './components/DailyCheckInModal';
import { CheatSheetTable } from './components/CheatSheetTable';
import { ExerciseDatabaseView } from './components/ExerciseDatabaseView';
import { ProgressionRoadmap, RoadmapSubTab } from './components/ProgressionRoadmap';
import { DashboardTacticalPlan } from './components/DashboardTacticalPlan';
import { TacticalActionPlanModal } from './components/TacticalActionPlanModal';
import { RpeCalculator } from './components/RpeCalculator';
import { TransformationView } from './components/TransformationView';
import { WorkoutLogHistory } from './components/WorkoutLogHistory';
import { WorkoutCalendarView } from './components/WorkoutCalendarView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrintDocument, PrintScope } from './components/PrintDocument';
import { MobileWorkoutLogger } from './components/MobileWorkoutLogger';
import { useAppMode } from './hooks/useAppMode';
import { SyncProvider, useSync } from './context/SyncContext';
import { sound } from './utils/sound';
import {
  WorkoutType,
  WorkoutProgram,
  getWorkoutProgram,
  saveWorkoutProgram,
  resetWorkoutProgram,
} from './data/programData';
import {
  DatabaseExercise,
  getStoredExerciseDatabase,
  saveStoredExerciseDatabase,
} from './data/exerciseDatabase';
import { Printer, X, CheckCircle2, Layers, BookOpen, Sparkles, FileText, Trophy, Dumbbell, ClipboardCheck } from 'lucide-react';

const TAB_INFO: Record<string, { title: string; desc: string }> = {
  overview: {
    title: 'Dashboard Overview & Guidelines',
    desc: 'Prescribed rules, weekly frequency, and detailed 4-phase exercise breakdown.',
  },
  checkin: {
    title: 'Daily Check-In',
    desc: 'Quick daily wellness check-in, daily goals, and 7/30-day averages.',
  },
  workout: {
    title: 'Workout Session & History',
    desc: 'Live session companion details and logged workout history entries.',
  },
  cheatsheet: {
    title: 'Master Workout Cheat Sheet',
    desc: 'High-contrast summary table with sets, reps, rest periods, and cues.',
  },
  exercises: {
    title: 'Exercise Database',
    desc: 'All 6 movement categories with difficulty levels, volume, and biomechanical cues.',
  },
  roadmap: {
    title: 'Roadmap Plan: Progression to Straddle Planche',
    desc: '6-step progression ladder with prerequisites, hold times, and form checkpoints.',
  },
  calculator: {
    title: 'RPE Formulas & Scale Reference',
    desc: 'Isometric duration formula, dynamic rep prescriptions, and 10-point scale.',
  },
  transformation: {
    title: 'Nutrition & 12-Week Transformation',
    desc: 'Weekly body circumferences, weight changes, macro targets, and progress audit.',
  },
};

function MainApp() {
  const { saveCustomWorkoutToCloud } = useSync();
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [dashboardSubTab, setDashboardSubTab] = useState<'program' | 'records' | 'checkin'>('program');

  const [activeWorkoutType, setActiveWorkoutType] = useState<WorkoutType>('submax');
  const [currentWorkout, setCurrentWorkout] = useState<WorkoutProgram>(() =>
    getWorkoutProgram('submax')
  );

  const [exerciseDatabase, setExerciseDatabase] = useState<DatabaseExercise[]>(() =>
    getStoredExerciseDatabase()
  );

  const handleUpdateExerciseDatabase = (updated: DatabaseExercise[]) => {
    saveStoredExerciseDatabase(updated);
    setExerciseDatabase(updated);
  };

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | undefined>(undefined);
  const [requestedRoadmapSubTab, setRequestedRoadmapSubTab] = useState<{
    tab: RoadmapSubTab;
    key: number;
  } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(sound.isEnabled());

  // Print Dialog & Scope State
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showTacticalPlanModal, setShowTacticalPlanModal] = useState<boolean>(false);
  const [showDailyCheckInModal, setShowDailyCheckInModal] = useState<boolean>(false);
  const [printScope, setPrintScope] = useState<PrintScope>('current');
  const [selectedCustomScope, setSelectedCustomScope] = useState<PrintScope>('current');

  // Switch between 100% max, 50-60% submax, and 0-10% recovery
  const handleSelectWorkoutType = (type: WorkoutType) => {
    setActiveWorkoutType(type);
    const loaded = getWorkoutProgram(type);
    setCurrentWorkout(loaded);
  };

  // Refresh active workout if custom workouts are synced from Firestore
  useEffect(() => {
    const handleWorkoutUpdated = () => {
      setCurrentWorkout(getWorkoutProgram(activeWorkoutType));
    };
    window.addEventListener('planche_workout_updated', handleWorkoutUpdated);
    return () => window.removeEventListener('planche_workout_updated', handleWorkoutUpdated);
  }, [activeWorkoutType]);

  // Save customized workout changes
  const handleSaveWorkout = (updatedWorkout: WorkoutProgram) => {
    saveWorkoutProgram(updatedWorkout);
    setCurrentWorkout(updatedWorkout);
    saveCustomWorkoutToCloud(updatedWorkout);
  };

  // Reset to default prescribed template
  const handleResetWorkout = (type: WorkoutType) => {
    const defaultProg = resetWorkoutProgram(type);
    setCurrentWorkout(defaultProg);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    sound.setEnabled(next);
    setSoundEnabled(next);
  };

  const handlePrint = () => {
    setSelectedCustomScope('current');
    setShowPrintModal(true);
  };

  const executePrint = (scope: PrintScope) => {
    setPrintScope(scope);
    setShowPrintModal(false);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  // Keyboard shortcut listener for Ctrl+P / Cmd+P defaults to current page
  useEffect(() => {
    const handleBeforePrint = () => {
      if (!showPrintModal) {
        setPrintScope('current');
      }
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    return () => window.removeEventListener('beforeprint', handleBeforePrint);
  }, [showPrintModal]);

  const handleStartSession = (exerciseId?: string) => {
    if (exerciseId) {
      setSelectedExerciseId(exerciseId);
    }
    setActiveTab('workout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRoadmapSubTab = (subTab: RoadmapSubTab) => {
    setRequestedRoadmapSubTab({ tab: subTab, key: Date.now() });
    setActiveTab('roadmap');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Interactive Web Header (hidden during printing) */}
      <HeaderNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onPrint={handlePrint}
        onOpenTacticalPlan={() => setShowTacticalPlanModal(true)}
        onOpenDailyCheckIn={() => setShowDailyCheckInModal(true)}
        soundEnabled={soundEnabled}
        onToggleSound={toggleSound}
      />

      {/* Main Content Area (hidden during printing) */}
      <main className="no-print flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Dashboard Sub-Tabs: Training Overview, Personal Records & Daily Check-In */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl shadow-2xs">
              <button
                type="button"
                onClick={() => setDashboardSubTab('program')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
                  dashboardSubTab === 'program'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Dumbbell className="w-4 h-4 shrink-0" />
                <span>Training Dashboard</span>
              </button>
              <button
                type="button"
                onClick={() => setDashboardSubTab('records')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
                  dashboardSubTab === 'records'
                    ? 'bg-amber-500 text-amber-950 shadow-xs'
                    : 'text-slate-600 hover:text-amber-900 hover:bg-amber-50/70'
                }`}
              >
                <Trophy
                  className={`w-4 h-4 shrink-0 ${
                    dashboardSubTab === 'records' ? 'text-amber-950' : 'text-amber-500'
                  }`}
                />
                <span>Personal Records</span>
              </button>
              <button
                type="button"
                onClick={() => setDashboardSubTab('checkin')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
                  dashboardSubTab === 'checkin'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <ClipboardCheck
                  className={`w-4 h-4 shrink-0 ${
                    dashboardSubTab === 'checkin' ? 'text-blue-400' : 'text-slate-500'
                  }`}
                />
                <span>Daily Check-In</span>
              </button>
            </div>

            {dashboardSubTab === 'program' ? (
              <div className="space-y-8">
                <DashboardTacticalPlan onOpenRoadmap={handleOpenRoadmapSubTab} />

                <HeroOverview
                  currentWorkout={currentWorkout}
                  activeWorkoutType={activeWorkoutType}
                  onSelectWorkoutType={handleSelectWorkoutType}
                  onSaveWorkout={handleSaveWorkout}
                  onResetWorkout={handleResetWorkout}
                  onStartSession={handleStartSession}
                />

                {/* History Section & Activity Calendar (Dashboard Only) */}
                <div className="mt-12 pt-8 border-t border-slate-200 space-y-8">
                  <WorkoutLogHistory />
                  <div id="dashboard-calendar-section">
                    <WorkoutCalendarView currentWorkout={currentWorkout} />
                  </div>
                </div>
              </div>
            ) : dashboardSubTab === 'records' ? (
              <PersonalRecordsView
                onGoToDashboard={() => {
                  setDashboardSubTab('program');
                  setTimeout(() => {
                    document
                      .getElementById('dashboard-calendar-section')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 50);
                }}
              />
            ) : (
              <DailyCheckInView />
            )}
          </div>
        )}

        {activeTab === 'checkin' && (
          <div className="space-y-6">
            <DailyCheckInView />
          </div>
        )}

        <div
          className={activeTab === 'workout' ? 'block' : 'hidden'}
          aria-hidden={activeTab !== 'workout'}
        >
          <WorkoutSessionCompanion
            workout={currentWorkout}
            initialExerciseId={selectedExerciseId}
            onInitialExerciseConsumed={() => setSelectedExerciseId(undefined)}
            onFinishWorkout={() => {}}
          />
        </div>

        {activeTab === 'cheatsheet' && (
          <div className="space-y-8">
            <CheatSheetTable
              workout={currentWorkout}
              onStartExercise={(name) => handleStartSession()}
            />
          </div>
        )}

        {activeTab === 'exercises' && (
          <div className="space-y-8">
            <ExerciseDatabaseView
              exercises={exerciseDatabase}
              onUpdateExercises={handleUpdateExerciseDatabase}
              onStartExercise={(id) => handleStartSession(id)}
            />
          </div>
        )}

        {activeTab === 'roadmap' && (
          <div className="space-y-8">
            <ProgressionRoadmap
              onNavigateTab={setActiveTab}
              onStartSession={() => handleStartSession()}
              requestedSubTab={requestedRoadmapSubTab}
            />
          </div>
        )}

        {activeTab === 'calculator' && (
          <div className="space-y-8">
            <RpeCalculator exerciseDatabase={exerciseDatabase} />
          </div>
        )}

        {activeTab === 'transformation' && (
          <div className="space-y-8">
            <TransformationView />
          </div>
        )}
      </main>

      {/* Footer conforming to design constitution */}
      <footer className="no-print border-t border-slate-200 bg-white py-8 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">Statics Lab</span>
            <span>·</span>
            <span>{currentWorkout.intensityLabel}</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={handlePrint}
              className="hover:text-slate-900 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save as PDF</span>
            </button>
            <span>·</span>
            <button
              onClick={() => setActiveTab('exercises')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Exercise Database
            </button>
            <span>·</span>
            <button
              onClick={() => setActiveTab('calculator')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              RPE Formula
            </button>
            <span>·</span>
            <button
              onClick={() => setActiveTab('transformation')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Nutrition & Transformation
            </button>
          </div>
        </div>
      </footer>

      {/* Print PDF Selection Modal Dialog */}
      {showPrintModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150 no-print"
          onClick={() => setShowPrintModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Print / Save as PDF</h3>
                  <p className="text-xs text-slate-500">Choose the format and sections to include</p>
                </div>
              </div>
              <button
                onClick={() => setShowPrintModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 my-5">
              {/* Option 1: Current Page */}
              <label
                onClick={() => setSelectedCustomScope('current')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedCustomScope === 'current'
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="print-scope"
                  checked={selectedCustomScope === 'current'}
                  onChange={() => setSelectedCustomScope('current')}
                  className="mt-0.5 accent-blue-600 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-900">
                      Current Page: {TAB_INFO[activeTab]?.title || activeTab}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 uppercase tracking-wider">
                      Active
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {TAB_INFO[activeTab]?.desc || 'Clean print layout formatted specifically for this page.'}
                  </p>
                </div>
              </label>

              {/* Option 2: All Pages / Complete Master Guide */}
              <label
                onClick={() => setSelectedCustomScope('all')}
                className={`flex items-start gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedCustomScope === 'all'
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="print-scope"
                  checked={selectedCustomScope === 'all'}
                  onChange={() => setSelectedCustomScope('all')}
                  className="mt-0.5 accent-blue-600 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-900">
                      Complete Master Guide (All Pages Combined)
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 uppercase tracking-wider">
                      Full Booklet
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Combines Program Overview, Cheat Sheet, All Exercises, Roadmap, RPE Calculator, Nutrition Tracker & Session History into one complete PDF.
                  </p>
                </div>
              </label>

              {/* Option 3: Quick Specific Section Selector */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                  Or Print a Specific Section:
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {[
                    { id: 'overview', label: 'Dashboard & Rules' },
                    { id: 'cheatsheet', label: 'Cheat Sheet Table' },
                    { id: 'exercises', label: 'Exercise Database' },
                    { id: 'roadmap', label: 'Roadmap Plan' },
                    { id: 'calculator', label: 'RPE Formulas & Scale' },
                    { id: 'transformation', label: 'Nutrition & 12-Wk Tracker' },
                    { id: 'workout', label: 'Session History Logs' },
                  ].map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setSelectedCustomScope(sec.id as PrintScope)}
                      className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-semibold transition-all cursor-pointer ${
                        selectedCustomScope === sec.id
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {sec.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-[11px] text-slate-600 mb-5 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>PDF Export Tip:</strong> In your browser's print dialog, select <strong>"Save as PDF"</strong> as the destination and ensure <strong>"Background graphics"</strong> is checked for high-contrast tables.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executePrint(selectedCustomScope)}
                className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Open Print / PDF Dialog</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Document: Formatted strictly for print / PDF output */}
      <PrintDocument
        workout={currentWorkout}
        activeTab={activeTab}
        printScope={printScope}
        exerciseDatabase={exerciseDatabase}
      />

      {/* View-Only Tactical Action Plan Popup */}
      <TacticalActionPlanModal
        isOpen={showTacticalPlanModal}
        onClose={() => setShowTacticalPlanModal(false)}
      />

      {/* Daily Check-In Pop-Out Modal (Mobile Web) */}
      <DailyCheckInModal
        isOpen={showDailyCheckInModal}
        onClose={() => setShowDailyCheckInModal(false)}
      />

      {/* Offline Status Indicator */}
      <OfflineIndicator />
    </div>
  );
}

function AppShell() {
  const { isMobileInstalledApp } = useAppMode();

  if (isMobileInstalledApp) {
    return (
      <>
        <MobileWorkoutLogger />
        <OfflineIndicator />
      </>
    );
  }

  return <MainApp />;
}

export default function App() {
  return (
    <SyncProvider>
      <AppShell />
    </SyncProvider>
  );
}
