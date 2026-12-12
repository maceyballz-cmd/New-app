import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Compass,
  Target,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Edit3,
  Check,
  ExternalLink,
  Save,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  ProgressionStep,
  RoadmapPathFocus,
  getStoredRoadmapPathFocus,
  saveStoredRoadmapPathFocus,
} from '../data/programData';
import {
  NextStepDirective,
  NextStepsHeaderData,
  getDefaultNextStepsHeader,
  getStoredRoadmapSteps,
  getStoredActiveStepId,
  saveStoredActiveStepId,
  getStoredNextStepDirectives,
  saveStoredNextStepDirectives,
  getStoredNextStepsHeader,
} from '../data/roadmapData';
import type { RoadmapSubTab } from './ProgressionRoadmap';
import { useSync } from '../context/SyncContext';
import { sound } from '../utils/sound';

const COLLAPSED_STORAGE_KEY = 'planche_dashboard_tactical_collapsed';

interface DashboardTacticalPlanProps {
  onOpenRoadmap: (subTab: RoadmapSubTab) => void;
}

export const DashboardTacticalPlan: React.FC<DashboardTacticalPlanProps> = ({
  onOpenRoadmap,
}) => {
  const { saveRoadmapPathFocusToCloud, saveRoadmapPlanDataToCloud } = useSync();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, String(isCollapsed));
    } catch {
      // ignore
    }
  }, [isCollapsed]);

  const [steps, setSteps] = useState<ProgressionStep[]>(() => getStoredRoadmapSteps());
  const [activeStepId, setActiveStepId] = useState<number>(() =>
    getStoredActiveStepId(getStoredRoadmapPathFocus(3).workingStepId)
  );
  const [pathFocus, setPathFocus] = useState<RoadmapPathFocus>(() =>
    getStoredRoadmapPathFocus(activeStepId)
  );
  const [directives, setDirectives] = useState<NextStepDirective[]>(() =>
    getStoredNextStepDirectives()
  );
  const [customHeader, setCustomHeader] = useState<NextStepsHeaderData | null>(() =>
    getStoredNextStepsHeader()
  );

  const [editingDirective, setEditingDirective] = useState<NextStepDirective | null>(null);
  const [directiveForm, setDirectiveForm] = useState<{ title: string; description: string }>({
    title: '',
    description: '',
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  };

  // Sync with Roadmap tab & remote cloud updates
  useEffect(() => {
    const syncFocus = () => {
      const latest = getStoredRoadmapPathFocus(3);
      setPathFocus(latest);
      setActiveStepId(latest.workingStepId);
    };
    const syncData = () => {
      setSteps(getStoredRoadmapSteps());
      setActiveStepId(getStoredActiveStepId(getStoredRoadmapPathFocus(3).workingStepId));
      setDirectives(getStoredNextStepDirectives());
      setCustomHeader(getStoredNextStepsHeader());
    };
    window.addEventListener('planche_roadmap_focus_updated', syncFocus);
    window.addEventListener('planche_roadmap_data_updated', syncData);
    return () => {
      window.removeEventListener('planche_roadmap_focus_updated', syncFocus);
      window.removeEventListener('planche_roadmap_data_updated', syncData);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const sortedSteps = useMemo(() => [...steps].sort((a, b) => a.step - b.step), [steps]);

  const workingIdx = useMemo(() => {
    const idx = sortedSteps.findIndex((s) => s.step === activeStepId);
    return idx >= 0 ? idx : 0;
  }, [sortedSteps, activeStepId]);

  const workingStep = sortedSteps[workingIdx] || sortedSteps[0];
  const autoRegressionStep = workingIdx > 0 ? sortedSteps[workingIdx - 1] : null;
  const autoAttemptStep =
    workingIdx < sortedSteps.length - 1 ? sortedSteps[workingIdx + 1] : null;

  const regressionStep =
    (typeof pathFocus.regressionStepId === 'number'
      ? sortedSteps.find((s) => s.step === pathFocus.regressionStepId)
      : null) || autoRegressionStep;

  const attemptStep =
    (typeof pathFocus.attemptStepId === 'number'
      ? sortedSteps.find((s) => s.step === pathFocus.attemptStepId)
      : null) || autoAttemptStep;

  const defaultHeader = useMemo(
    () =>
      getDefaultNextStepsHeader(
        workingStep?.step || activeStepId,
        workingStep?.name,
        workingStep?.description
      ),
    [workingStep, activeStepId]
  );

  const currentHeader: NextStepsHeaderData = customHeader || defaultHeader;

  const selectWorkingStep = (stepNumber: number, toastMsg?: string) => {
    setActiveStepId(stepNumber);
    saveStoredActiveStepId(stepNumber);
    const nextFocus: RoadmapPathFocus = {
      ...pathFocus,
      workingStepId: stepNumber,
      regressionStepId: null,
      attemptStepId: null,
    };
    setPathFocus(nextFocus);
    saveStoredRoadmapPathFocus(nextFocus);
    window.dispatchEvent(new Event('planche_roadmap_focus_updated'));
    void saveRoadmapPathFocusToCloud(nextFocus);
    if (toastMsg) showToast(toastMsg);
  };

  const handleOpenEditDirective = (d: NextStepDirective) => {
    setEditingDirective(d);
    setDirectiveForm({ title: d.title, description: d.description });
  };

  const handleSaveDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDirective || !directiveForm.title.trim()) return;
    const updated = directives.map((d) =>
      d.id === editingDirective.id
        ? {
            ...d,
            title: directiveForm.title.trim(),
            description: directiveForm.description.trim(),
          }
        : d
    );
    setDirectives(updated);
    saveStoredNextStepDirectives(updated);
    void saveRoadmapPlanDataToCloud({ directives: updated });
    sound.playSuccessChime();
    showToast(`Action Step #${editingDirective.id} updated!`);
    setEditingDirective(null);
  };

  return (
    <section
      aria-label="Tactical Action Plan and Progression Steps"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
    >
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP DARK TACTICAL HEADER BANNER */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 text-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                <Compass className="w-3 h-3" />
                <span>Tactical Action Plan</span>
              </span>
              <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                {currentHeader.protocolBadge}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                {currentHeader.timelineTag}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {currentHeader.title}
            </h2>
            {!isCollapsed && (
              <p className="text-slate-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
                {currentHeader.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start">
            <button
              type="button"
              onClick={() => onOpenRoadmap('next-steps')}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1.5 shadow-xs"
            >
              <span>Full Roadmap</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              aria-expanded={!isCollapsed}
              aria-label={isCollapsed ? 'Expand tactical action plan' : 'Collapse tactical action plan'}
              className="p-2 text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              {isCollapsed ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronUp className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Summary Strip (Collapsed) vs 4 Key Metrics (Expanded) */}
        {isCollapsed ? (
          <div className="mt-3 pt-3 border-t border-slate-700/80 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-300">
            <span>
              <strong className="text-white">Working Step:</strong> Step {workingStep?.step}:{' '}
              {workingStep?.name}
            </span>
            {attemptStep && (
              <span>
                <strong className="text-amber-300">Next Target:</strong> Step {attemptStep.step}:{' '}
                {attemptStep.name}
              </span>
            )}
            <span>
              <strong className="text-blue-400">Directives:</strong> {directives.length} active
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-700/80 text-xs">
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                {currentHeader.metric1Label}
              </span>
              <strong className="text-white text-sm">{currentHeader.metric1Value}</strong>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                {currentHeader.metric2Label}
              </span>
              <strong className="text-emerald-400 text-sm">{currentHeader.metric2Value}</strong>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                {currentHeader.metric3Label}
              </span>
              <strong className="text-white text-sm">{currentHeader.metric3Value}</strong>
            </div>
            <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <span className="text-slate-400 text-[10px] uppercase font-bold block">
                {currentHeader.metric4Label}
              </span>
              <strong className="text-blue-400 text-sm">{currentHeader.metric4Value}</strong>
            </div>
          </div>
        )}
      </div>

      {/* EXPANDED BODY: STEPS + SESSION DIRECTIVES + GOALS */}
      {!isCollapsed && (
        <div className="p-5 sm:p-6 space-y-6">
          {/* 1. PROGRESSION STEPS (Regression / Working / Attempt) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Progression Steps ·{' '}
                  <span className="text-blue-700">{pathFocus.currentTitle}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenRoadmap('path')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>All {steps.length} Steps</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
              {/* Regression */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Regression
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700">
                      Maintain
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900">
                    {regressionStep
                      ? `Step ${regressionStep.step}: ${regressionStep.name}`
                      : 'Base Foundation'}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {regressionStep?.subtitle ||
                      'Easier fallback skill to maintain lockout & tendon resilience.'}
                  </p>
                </div>
              </div>

              {/* Working Progression */}
              <div className="rounded-xl border-2 border-blue-500 bg-blue-50/40 p-3.5 flex flex-col justify-between space-y-2.5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900">
                      Working Progression
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-600 text-white">
                      Building · Main
                    </span>
                  </div>

                  <select
                    aria-label="Working Progression Step"
                    value={workingStep?.step || activeStepId}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      const chosen = sortedSteps.find((s) => s.step === nextId);
                      selectWorkingStep(
                        nextId,
                        chosen
                          ? `Working progression set to Step ${chosen.step}: ${chosen.name}`
                          : undefined
                      );
                      sound.playSuccessChime();
                    }}
                    className="w-full text-xs font-bold text-blue-950 bg-white border border-blue-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer"
                  >
                    {sortedSteps.map((s) => (
                      <option key={s.step} value={s.step}>
                        Step {s.step}: {s.name}
                      </option>
                    ))}
                  </select>

                  {workingStep && workingStep.criteria.length > 0 && (
                    <ul className="space-y-1">
                      {workingStep.criteria.slice(0, 2).map((c, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-1.5 text-[11px] text-slate-700 leading-snug"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {attemptStep && (
                  <button
                    type="button"
                    onClick={() => {
                      selectWorkingStep(
                        attemptStep.step,
                        `Graduated to Step ${attemptStep.step}: ${attemptStep.name}`
                      );
                      sound.playSuccessChime();
                      confetti({
                        particleCount: 70,
                        spread: 60,
                        origin: { y: 0.7 },
                      });
                    }}
                    className="w-full text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1"
                  >
                    <span>Hit 100% → Advance to Step {attemptStep.step}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Attempt Progression */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 flex flex-col justify-between space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-950">
                      Attempt Progression
                    </span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                      At 100%
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-900">
                    {attemptStep
                      ? `Step ${attemptStep.step}: ${attemptStep.name}`
                      : 'Final Mastery Reached'}
                  </div>
                  <p className="text-[11px] text-amber-950/80 leading-snug">
                    {attemptStep?.subtitle ||
                      'Next progression to attempt once working criteria are 100% solid.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. TACTICAL ACTION PLAN: SESSION DIRECTIVES */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Every-Session Directives
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenRoadmap('next-steps')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Open Tactical Plan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {directives.map((d) => (
                <div
                  key={d.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:border-slate-300 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-blue-600 text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                        {d.id}
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 truncate">{d.title}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenEditDirective(d)}
                      aria-label={`Edit directive ${d.id}`}
                      className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed pl-7">
                    {d.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* INLINE EDIT DIRECTIVE MODAL */}
      {editingDirective && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingDirective(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                  {editingDirective.id}
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Edit Action Directive #{editingDirective.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingDirective(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDirective} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Directive Title *
                </label>
                <input
                  type="text"
                  required
                  value={directiveForm.title}
                  onChange={(e) =>
                    setDirectiveForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Instructions / Rationale *
                </label>
                <textarea
                  rows={4}
                  required
                  value={directiveForm.description}
                  onChange={(e) =>
                    setDirectiveForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingDirective(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Directive</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
