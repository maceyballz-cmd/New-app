import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  PROGRESSION_ROADMAP,
  ProgressionStep,
  RoadmapPathFocus,
  DEFAULT_ROADMAP_PATH_TITLE,
  getStoredRoadmapPathFocus,
  saveStoredRoadmapPathFocus,
} from '../data/programData';
import {
  RoadmapGoal,
  NextStepDirective,
  NextStepsHeaderData,
  SkillLadder,
  DEFAULT_PRIMARY_SKILL_ID,
  DEFAULT_ROADMAP_GOALS,
  DEFAULT_NEXT_STEP_DIRECTIVES,
  getDefaultNextStepsHeader,
  getStoredRoadmapSteps,
  saveStoredRoadmapSteps,
  getStoredActiveStepId,
  saveStoredActiveStepId,
  getStoredRoadmapGoals,
  saveStoredRoadmapGoals,
  getStoredNextStepDirectives,
  saveStoredNextStepDirectives,
  getStoredNextStepsHeader,
  saveStoredNextStepsHeader,
  getStoredSkillLadders,
  saveStoredSkillLadders,
  getStoredActiveSkillId,
  saveStoredActiveSkillId,
} from '../data/roadmapData';
import { useSync } from '../context/SyncContext';
import {
  Target,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Award,
  Compass,
  Calendar,
  Flame,
  ShieldAlert,
  Check,
  Plus,
  Trash2,
  Clock,
  Play,
  Dumbbell,
  Activity,
  RotateCcw,
  Zap,
  TrendingUp,
  CheckSquare,
  Square,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Info,
  Edit3,
  X,
  Save,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Layers,
} from 'lucide-react';
import { sound } from '../utils/sound';
import confetti from 'canvas-confetti';

interface ProgressionRoadmapProps {
  onNavigateTab?: (
    tab: 'overview' | 'workout' | 'records' | 'cheatsheet' | 'exercises' | 'roadmap' | 'calculator' | 'transformation'
  ) => void;
  onStartSession?: () => void;
  requestedSubTab?: { tab: RoadmapSubTab; key: number } | null;
}

export type RoadmapSubTab = 'path' | 'goals' | 'next-steps';
export type { RoadmapGoal, NextStepDirective, NextStepsHeaderData };

export const ProgressionRoadmap: React.FC<ProgressionRoadmapProps> = ({
  onNavigateTab,
  onStartSession,
  requestedSubTab,
}) => {
  const { saveRoadmapPathFocusToCloud, saveRoadmapPlanDataToCloud } = useSync();
  const [activeSubTab, setActiveSubTab] = useState<RoadmapSubTab>(
    requestedSubTab?.tab || 'path'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (requestedSubTab?.tab) {
      setActiveSubTab(requestedSubTab.tab);
    }
  }, [requestedSubTab]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // -------------------------------------------------------------
  // 1. MULTI-SKILL LADDERS & STEPS (PROGRESSION PATH) STATE
  // -------------------------------------------------------------
  const [skillLadders, setSkillLadders] = useState<SkillLadder[]>(() => getStoredSkillLadders());
  const [activeSkillId, setActiveSkillId] = useState<string>(() => {
    const initialLadders = getStoredSkillLadders();
    const savedId = getStoredActiveSkillId(initialLadders[0]?.id || DEFAULT_PRIMARY_SKILL_ID);
    return initialLadders.some((l) => l.id === savedId)
      ? savedId
      : initialLadders[0]?.id || DEFAULT_PRIMARY_SKILL_ID;
  });

  const activeSkill = useMemo(
    () => skillLadders.find((s) => s.id === activeSkillId) || skillLadders[0],
    [skillLadders, activeSkillId]
  );

  const [steps, setSteps] = useState<ProgressionStep[]>(() => {
    const initialLadders = getStoredSkillLadders();
    const savedId = getStoredActiveSkillId(initialLadders[0]?.id || DEFAULT_PRIMARY_SKILL_ID);
    const matched = initialLadders.find((l) => l.id === savedId) || initialLadders[0];
    return matched ? matched.steps : getStoredRoadmapSteps();
  });

  const [activeStepId, setActiveStepId] = useState<number>(() => {
    const initialLadders = getStoredSkillLadders();
    const savedId = getStoredActiveSkillId(initialLadders[0]?.id || DEFAULT_PRIMARY_SKILL_ID);
    const matched = initialLadders.find((l) => l.id === savedId) || initialLadders[0];
    return matched ? matched.activeStepId : getStoredActiveStepId(getStoredRoadmapPathFocus(3).workingStepId);
  });

  const [pathFocus, setPathFocus] = useState<RoadmapPathFocus>(() => {
    const initialLadders = getStoredSkillLadders();
    const savedId = getStoredActiveSkillId(initialLadders[0]?.id || DEFAULT_PRIMARY_SKILL_ID);
    const matched = initialLadders.find((l) => l.id === savedId) || initialLadders[0];
    const storedFocus = getStoredRoadmapPathFocus(matched?.activeStepId || 3);
    if (matched) {
      return {
        currentTitle: matched.currentTitle || storedFocus.currentTitle || `Current ${matched.name} Progression`,
        workingStepId: matched.activeStepId,
        regressionStepId:
          typeof matched.regressionStepId === 'number' ? matched.regressionStepId : null,
        attemptStepId:
          typeof matched.attemptStepId === 'number' ? matched.attemptStepId : null,
      };
    }
    return storedFocus;
  });

  const activeSkillIdRef = useRef(activeSkillId);
  useEffect(() => {
    activeSkillIdRef.current = activeSkillId;
  }, [activeSkillId]);

  const skillLaddersRef = useRef(skillLadders);
  useEffect(() => {
    skillLaddersRef.current = skillLadders;
  }, [skillLadders]);

  const focusSyncTimerRef = useRef<number | null>(null);

  const persistSkillLadders = (
    nextLadders: SkillLadder[],
    nextActiveSkillId: string = activeSkillIdRef.current,
    options?: { syncSteps?: ProgressionStep[]; emitLegacy?: boolean; immediateCloud?: boolean }
  ) => {
    setSkillLadders(nextLadders);
    saveStoredSkillLadders(nextLadders, false);
    const activeObj = nextLadders.find((l) => l.id === nextActiveSkillId) || nextLadders[0];
    if (activeObj) {
      saveStoredRoadmapSteps(activeObj.steps, false);
      saveStoredActiveStepId(activeObj.activeStepId, false);
    }
    if (options?.emitLegacy !== false) {
      window.dispatchEvent(new Event('planche_roadmap_data_updated'));
    }
    void saveRoadmapPlanDataToCloud({
      skillLadders: nextLadders,
      activeSkillId: nextActiveSkillId,
      ...(options?.syncSteps ? { steps: options.syncSteps } : activeObj ? { steps: activeObj.steps } : {}),
    });
  };

  const persistPathFocus = (next: RoadmapPathFocus, immediateCloud: boolean = false) => {
    setPathFocus(next);
    saveStoredRoadmapPathFocus(next);
    const currentSkillId = activeSkillIdRef.current;
    const nextLadders = skillLaddersRef.current.map((ladder) =>
      ladder.id === currentSkillId
        ? {
            ...ladder,
            currentTitle: next.currentTitle,
            activeStepId: next.workingStepId,
            regressionStepId:
              typeof next.regressionStepId === 'number' ? next.regressionStepId : null,
            attemptStepId:
              typeof next.attemptStepId === 'number' ? next.attemptStepId : null,
          }
        : ladder
    );
    setSkillLadders(nextLadders);
    saveStoredSkillLadders(nextLadders, false);
    window.dispatchEvent(new Event('planche_roadmap_focus_updated'));
    if (focusSyncTimerRef.current) {
      clearTimeout(focusSyncTimerRef.current);
      focusSyncTimerRef.current = null;
    }
    if (immediateCloud) {
      void saveRoadmapPathFocusToCloud(next);
      void saveRoadmapPlanDataToCloud({ skillLadders: nextLadders, activeSkillId: currentSkillId });
    } else {
      focusSyncTimerRef.current = window.setTimeout(() => {
        void saveRoadmapPathFocusToCloud(next);
        void saveRoadmapPlanDataToCloud({ skillLadders: nextLadders, activeSkillId: currentSkillId });
      }, 600);
    }
  };

  const handleSelectSkill = (skillId: string) => {
    const target = skillLadders.find((s) => s.id === skillId);
    if (!target) return;
    setActiveSkillId(target.id);
    activeSkillIdRef.current = target.id;
    saveStoredActiveSkillId(target.id, false);
    setSteps(target.steps);
    saveStoredRoadmapSteps(target.steps, false);
    setActiveStepId(target.activeStepId);
    saveStoredActiveStepId(target.activeStepId, false);
    const nextFocus: RoadmapPathFocus = {
      currentTitle: target.currentTitle || `Current ${target.name} Progression`,
      workingStepId: target.activeStepId,
      regressionStepId:
        typeof target.regressionStepId === 'number' ? target.regressionStepId : null,
      attemptStepId:
        typeof target.attemptStepId === 'number' ? target.attemptStepId : null,
    };
    setPathFocus(nextFocus);
    saveStoredRoadmapPathFocus(nextFocus);
    window.dispatchEvent(new Event('planche_roadmap_focus_updated'));
    void saveRoadmapPathFocusToCloud(nextFocus);
    void saveRoadmapPlanDataToCloud({ activeSkillId: target.id, steps: target.steps });
  };

  const selectWorkingStep = (stepNumber: number, toastMsg?: string) => {
    setActiveStepId(stepNumber);
    saveStoredActiveStepId(stepNumber, false);
    const updated: RoadmapPathFocus = {
      ...pathFocus,
      workingStepId: stepNumber,
      regressionStepId: null,
      attemptStepId: null,
    };
    persistPathFocus(updated, true);
    if (toastMsg) showToast(toastMsg);
  };

  useEffect(() => {
    const handleRemoteFocus = () => {
      const latest = getStoredRoadmapPathFocus(3);
      setPathFocus(latest);
      setActiveStepId(latest.workingStepId);
      setSkillLadders((prev) =>
        prev.map((l) =>
          l.id === activeSkillIdRef.current
            ? {
                ...l,
                currentTitle: latest.currentTitle,
                activeStepId: latest.workingStepId,
                regressionStepId:
                  typeof latest.regressionStepId === 'number' ? latest.regressionStepId : null,
                attemptStepId:
                  typeof latest.attemptStepId === 'number' ? latest.attemptStepId : null,
              }
            : l
        )
      );
    };
    const handleDataUpdated = () => {
      const latestLadders = getStoredSkillLadders();
      const latestActiveId = getStoredActiveSkillId(
        activeSkillIdRef.current || latestLadders[0]?.id || DEFAULT_PRIMARY_SKILL_ID
      );
      const matchedSkill =
        latestLadders.find((l) => l.id === latestActiveId) || latestLadders[0];
      setSkillLadders(latestLadders);
      if (matchedSkill) {
        setActiveSkillId(matchedSkill.id);
        setSteps(matchedSkill.steps);
        setActiveStepId(matchedSkill.activeStepId);
        setPathFocus((prev) => ({
          currentTitle: matchedSkill.currentTitle || prev.currentTitle || `Current ${matchedSkill.name} Progression`,
          workingStepId: matchedSkill.activeStepId,
          regressionStepId:
            typeof matchedSkill.regressionStepId === 'number' ? matchedSkill.regressionStepId : null,
          attemptStepId:
            typeof matchedSkill.attemptStepId === 'number' ? matchedSkill.attemptStepId : null,
        }));
      }
      setGoals(getStoredRoadmapGoals());
      setDirectives(getStoredNextStepDirectives());
      setCustomNextStepsHeader(getStoredNextStepsHeader());
    };
    window.addEventListener('planche_roadmap_focus_updated', handleRemoteFocus);
    window.addEventListener('planche_roadmap_data_updated', handleDataUpdated);
    return () => {
      window.removeEventListener('planche_roadmap_focus_updated', handleRemoteFocus);
      window.removeEventListener('planche_roadmap_data_updated', handleDataUpdated);
      if (focusSyncTimerRef.current) clearTimeout(focusSyncTimerRef.current);
    };
  }, []);

  const sortedSteps = useMemo(
    () => [...steps].sort((a, b) => a.step - b.step),
    [steps]
  );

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

  const saveSteps = (updated: ProgressionStep[]) => {
    setSteps(updated);
    saveStoredRoadmapSteps(updated, false);
    const currentSkillId = activeSkillIdRef.current;
    const nextLadders = skillLaddersRef.current.map((l) =>
      l.id === currentSkillId ? { ...l, steps: updated } : l
    );
    persistSkillLadders(nextLadders, currentSkillId, { syncSteps: updated });
  };

  useEffect(() => {
    saveStoredActiveStepId(activeStepId, false);
  }, [activeStepId]);

  // Drag & Drop State for Biomechanical Progression Ladder & Steps List
  const [draggedStepIndex, setDraggedStepIndex] = useState<number | null>(null);
  const [dragOverStepIndex, setDragOverStepIndex] = useState<number | null>(null);
  const [dragSourceSurface, setDragSourceSurface] = useState<'ladder' | 'list' | null>(null);

  const commitOrderedSteps = (
    orderedRaw: ProgressionStep[],
    options?: {
      activeTargetItem?: ProgressionStep | null;
      fallbackActiveIdx?: number;
      toastMsg?: string;
    }
  ) => {
    if (orderedRaw.length === 0) return;

    const currentWorkingItem = sortedSteps.find((s) => s.step === activeStepId) || null;
    const currentRegItem =
      typeof pathFocus.regressionStepId === 'number'
        ? sortedSteps.find((s) => s.step === pathFocus.regressionStepId) || null
        : null;
    const currentAttemptItem =
      typeof pathFocus.attemptStepId === 'number'
        ? sortedSteps.find((s) => s.step === pathFocus.attemptStepId) || null
        : null;

    const targetWorkingItem =
      options?.activeTargetItem !== undefined ? options.activeTargetItem : currentWorkingItem;

    let nextActiveStepId = activeStepId;
    if (targetWorkingItem) {
      const idx = orderedRaw.indexOf(targetWorkingItem);
      if (idx >= 0) {
        nextActiveStepId = idx + 1;
      } else if (typeof options?.fallbackActiveIdx === 'number') {
        const clamped = Math.max(0, Math.min(orderedRaw.length - 1, options.fallbackActiveIdx));
        nextActiveStepId = clamped + 1;
      } else {
        nextActiveStepId = 1;
      }
    } else if (typeof options?.fallbackActiveIdx === 'number') {
      const clamped = Math.max(0, Math.min(orderedRaw.length - 1, options.fallbackActiveIdx));
      nextActiveStepId = clamped + 1;
    } else {
      nextActiveStepId = 1;
    }

    const renumbered: ProgressionStep[] = orderedRaw.map((s, idx) => ({
      ...s,
      step: idx + 1,
      isCurrent: idx + 1 === nextActiveStepId,
    }));

    const nextRegIdx = currentRegItem ? orderedRaw.indexOf(currentRegItem) : -1;
    const nextAttemptIdx = currentAttemptItem ? orderedRaw.indexOf(currentAttemptItem) : -1;

    const nextRegressionId =
      typeof pathFocus.regressionStepId === 'number'
        ? nextRegIdx >= 0
          ? nextRegIdx + 1
          : null
        : null;

    const nextAttemptId =
      typeof pathFocus.attemptStepId === 'number'
        ? nextAttemptIdx >= 0
          ? nextAttemptIdx + 1
          : null
        : null;

    saveSteps(renumbered);

    if (
      nextActiveStepId !== activeStepId ||
      nextRegressionId !== pathFocus.regressionStepId ||
      nextAttemptId !== pathFocus.attemptStepId
    ) {
      setActiveStepId(nextActiveStepId);
      saveStoredActiveStepId(nextActiveStepId, false);
      persistPathFocus(
        {
          ...pathFocus,
          workingStepId: nextActiveStepId,
          regressionStepId: nextRegressionId,
          attemptStepId: nextAttemptId,
        },
        true
      );
    }

    if (options?.toastMsg) {
      showToast(options.toastMsg);
    }
  };

  const handleReorderSteps = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= sortedSteps.length ||
      toIndex >= sortedSteps.length
    ) {
      return;
    }

    const reordered = [...sortedSteps];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    commitOrderedSteps(reordered, {
      toastMsg: `Moved "${moved.name}" to Step ${toIndex + 1} — ladder renumbered!`,
    });
    sound.playSuccessChime();
  };

  const clearDragState = () => {
    setDraggedStepIndex(null);
    setDragOverStepIndex(null);
    setDragSourceSurface(null);
  };

  const handleStepDragStart = (
    e: React.DragEvent<HTMLElement>,
    index: number,
    surface: 'ladder' | 'list'
  ) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button, input, select, textarea, a')) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
    setDraggedStepIndex(index);
    setDragOverStepIndex(index);
    setDragSourceSurface(surface);
  };

  const handleStepDragOver = (e: React.DragEvent<HTMLElement>, index: number) => {
    if (draggedStepIndex === null) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStepIndex !== index) {
      setDragOverStepIndex(index);
    }
  };

  const handleStepDrop = (e: React.DragEvent<HTMLElement>, toIndex: number) => {
    if (draggedStepIndex === null) return;
    e.preventDefault();
    const rawIdx = e.dataTransfer.getData('text/plain');
    const fromIndex =
      draggedStepIndex !== null ? draggedStepIndex : rawIdx !== '' ? parseInt(rawIdx, 10) : -1;

    if (!Number.isNaN(fromIndex) && fromIndex >= 0 && fromIndex !== toIndex) {
      handleReorderSteps(fromIndex, toIndex);
    }
    clearDragState();
  };

  const handleHandleTouchStart = (index: number, surface: 'ladder' | 'list') => {
    setDraggedStepIndex(index);
    setDragOverStepIndex(index);
    setDragSourceSurface(surface);
  };

  const handleHandleTouchMove = (e: React.TouchEvent<HTMLElement>, surface: 'ladder' | 'list') => {
    if (draggedStepIndex === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
    const attr = surface === 'ladder' ? 'data-ladder-index' : 'data-step-card-index';
    const targetCard = el?.closest(`[${attr}]`);
    if (targetCard) {
      const idxAttr = targetCard.getAttribute(attr);
      if (idxAttr !== null) {
        const parsed = parseInt(idxAttr, 10);
        if (!Number.isNaN(parsed) && parsed !== dragOverStepIndex) {
          setDragOverStepIndex(parsed);
        }
      }
    }
  };

  const handleHandleTouchEnd = () => {
    if (
      draggedStepIndex !== null &&
      dragOverStepIndex !== null &&
      draggedStepIndex !== dragOverStepIndex
    ) {
      handleReorderSteps(draggedStepIndex, dragOverStepIndex);
    }
    clearDragState();
  };

  // Skill Tabs Drag & Drop + Add / Edit Skill Modal State
  const [draggedSkillIndex, setDraggedSkillIndex] = useState<number | null>(null);
  const [dragOverSkillIndex, setDragOverSkillIndex] = useState<number | null>(null);

  const handleReorderSkills = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= skillLadders.length ||
      toIndex >= skillLadders.length
    ) {
      return;
    }
    const reordered = [...skillLadders];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    persistSkillLadders(reordered, activeSkillIdRef.current);
    sound.playSuccessChime();
    showToast(`Moved "${moved.name}" skill tab to position ${toIndex + 1}!`);
  };

  const clearSkillTabDragState = () => {
    setDraggedSkillIndex(null);
    setDragOverSkillIndex(null);
  };

  const handleSkillTabTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (draggedSkillIndex === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
    const targetTab = el?.closest('[data-skill-tab-index]');
    if (targetTab) {
      const idxAttr = targetTab.getAttribute('data-skill-tab-index');
      if (idxAttr !== null) {
        const parsed = parseInt(idxAttr, 10);
        if (!Number.isNaN(parsed) && parsed !== dragOverSkillIndex) {
          setDragOverSkillIndex(parsed);
        }
      }
    }
  };

  const handleSkillTabTouchEnd = () => {
    if (
      draggedSkillIndex !== null &&
      dragOverSkillIndex !== null &&
      draggedSkillIndex !== dragOverSkillIndex
    ) {
      handleReorderSkills(draggedSkillIndex, dragOverSkillIndex);
    }
    clearSkillTabDragState();
  };

  interface DraftProgressionRow {
    rowId: string;
    name: string;
    subtitle: string;
    description: string;
    criteriaText: string;
    tips: string;
  }

  const SKILL_STARTER_PRESETS: Record<string, Array<{ name: string; subtitle: string; criteriaText: string }>> = {
    'Front Lever': [
      { name: 'Tuck Front Lever', subtitle: 'Knees tucked tight, flat horizontal torso', criteriaText: '15s unbroken hold, locked elbows' },
      { name: 'Advanced Tuck Front Lever', subtitle: 'Hips opened to 90°, flat lower back', criteriaText: '10–12s unbroken hold, depressed scapulae' },
      { name: 'Straddle Front Lever', subtitle: 'Wide straddle legs, body dead horizontal', criteriaText: '6–8s clean horizontal hold' },
      { name: 'Full Front Lever', subtitle: 'Legs together, straight body line', criteriaText: '5s unbroken horizontal hold' },
    ],
    'Handstand Push-Up': [
      { name: 'Pike Push-Up', subtitle: 'Hips high, vertical head-to-floor path', criteriaText: '3×10 strict reps, elbows tucked' },
      { name: 'Elevated Deficit Pike Push-Up', subtitle: 'Feet elevated on box, deep ROM', criteriaText: '3×8 controlled reps' },
      { name: 'Chest-to-Wall HSPU', subtitle: 'Hollow body against wall, full lockout', criteriaText: '5 strict reps cleanly' },
      { name: 'Freestanding HSPU', subtitle: 'Unassisted balance & overhead press', criteriaText: '1 clean full-ROM rep' },
    ],
    'Back Lever': [
      { name: 'German Hang', subtitle: 'Passive shoulder extension conditioning', criteriaText: '30s pain-free hold' },
      { name: 'Tuck Back Lever', subtitle: 'Knees tucked, back flat horizontally', criteriaText: '15s locked-arm hold' },
      { name: 'Straddle Back Lever', subtitle: 'Wide straddle, full scapular retraction', criteriaText: '8s horizontal hold' },
      { name: 'Full Back Lever', subtitle: 'Straight line from wrists to toes', criteriaText: '5–8s clean hold' },
    ],
    'L-Sit / V-Sit': [
      { name: 'Tuck L-Sit', subtitle: 'Hips lifted, shoulders depressed down', criteriaText: '20s unbroken hold' },
      { name: 'Full L-Sit', subtitle: 'Legs straight at 90°, locked elbows', criteriaText: '15s clean hold' },
      { name: 'High V-Sit', subtitle: 'Compressed hips lifted past 45°', criteriaText: '8s unbroken compression hold' },
    ],
  };

  const makeDraftRow = (seed?: Partial<DraftProgressionRow>): DraftProgressionRow => ({
    rowId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: seed?.name || '',
    subtitle: seed?.subtitle || '',
    description: seed?.description || '',
    criteriaText: seed?.criteriaText || '',
    tips: seed?.tips || '',
  });

  const [isSkillModalOpen, setIsSkillModalOpen] = useState<boolean>(false);
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [skillNameInput, setSkillNameInput] = useState<string>('');
  const [draftRows, setDraftRows] = useState<DraftProgressionRow[]>([]);
  const [draftActiveRowIdx, setDraftActiveRowIdx] = useState<number>(0);
  const [expandedDraftRowIds, setExpandedDraftRowIds] = useState<Record<string, boolean>>({});
  const [draggedDraftIdx, setDraggedDraftIdx] = useState<number | null>(null);
  const [dragOverDraftIdx, setDragOverDraftIdx] = useState<number | null>(null);

  const openAddSkillModal = () => {
    setEditingSkillId(null);
    setSkillNameInput('');
    const starterRows = [makeDraftRow(), makeDraftRow(), makeDraftRow()];
    setDraftRows(starterRows);
    setDraftActiveRowIdx(0);
    setExpandedDraftRowIds({});
    setDraggedDraftIdx(null);
    setDragOverDraftIdx(null);
    setIsSkillModalOpen(true);
  };

  const openEditSkillModal = (skill: SkillLadder) => {
    setEditingSkillId(skill.id);
    setSkillNameInput(skill.name);
    const ordered = [...skill.steps].sort((a, b) => a.step - b.step);
    const rows = ordered.map((s) =>
      makeDraftRow({
        name: s.name,
        subtitle: s.subtitle,
        description: s.description,
        criteriaText: s.criteria.join('\n'),
        tips: s.tips,
      })
    );
    const activeIdx = Math.max(
      0,
      ordered.findIndex((s) => s.step === skill.activeStepId)
    );
    setDraftRows(rows.length > 0 ? rows : [makeDraftRow()]);
    setDraftActiveRowIdx(activeIdx);
    setExpandedDraftRowIds({});
    setDraggedDraftIdx(null);
    setDragOverDraftIdx(null);
    setIsSkillModalOpen(true);
  };

  const applySkillPreset = (presetName: string) => {
    const presetSteps = SKILL_STARTER_PRESETS[presetName];
    if (!presetSteps) return;
    setSkillNameInput(presetName);
    setDraftRows(presetSteps.map((p) => makeDraftRow(p)));
    setDraftActiveRowIdx(0);
    setExpandedDraftRowIds({});
  };

  const toggleDraftRowExpanded = (rowId: string) => {
    setExpandedDraftRowIds((prev) => ({ ...prev, [rowId]: !prev[rowId] }));
  };

  const updateDraftRow = (rowId: string, patch: Partial<DraftProgressionRow>) => {
    setDraftRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  };

  const addDraftRow = () => {
    const created = makeDraftRow();
    setDraftRows((prev) => [...prev, created]);
  };

  const removeDraftRow = (idx: number) => {
    if (draftRows.length <= 1) {
      showToast('Keep at least 1 progression step for the skill.');
      return;
    }
    setDraftRows((prev) => prev.filter((_, i) => i !== idx));
    setDraftActiveRowIdx((prevActive) => {
      if (idx === prevActive) return Math.max(0, prevActive - 1);
      if (idx < prevActive) return prevActive - 1;
      return prevActive;
    });
  };

  const reorderDraftRows = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= draftRows.length ||
      toIndex >= draftRows.length
    ) {
      return;
    }
    const activeRowId = draftRows[draftActiveRowIdx]?.rowId;
    const reordered = [...draftRows];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    setDraftRows(reordered);
    if (activeRowId) {
      const nextActiveIdx = reordered.findIndex((r) => r.rowId === activeRowId);
      if (nextActiveIdx >= 0) setDraftActiveRowIdx(nextActiveIdx);
    }
  };

  const handleDraftTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (draggedDraftIdx === null) return;
    const touch = e.touches[0];
    if (!touch) return;
    const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
    const targetRow = el?.closest('[data-draft-row-index]');
    if (targetRow) {
      const idxAttr = targetRow.getAttribute('data-draft-row-index');
      if (idxAttr !== null) {
        const parsed = parseInt(idxAttr, 10);
        if (!Number.isNaN(parsed) && parsed !== dragOverDraftIdx) {
          setDragOverDraftIdx(parsed);
        }
      }
    }
  };

  const handleDraftTouchEnd = () => {
    if (
      draggedDraftIdx !== null &&
      dragOverDraftIdx !== null &&
      draggedDraftIdx !== dragOverDraftIdx
    ) {
      reorderDraftRows(draggedDraftIdx, dragOverDraftIdx);
    }
    setDraggedDraftIdx(null);
    setDragOverDraftIdx(null);
  };

  const handleSaveSkillModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = skillNameInput.trim();
    if (!trimmedName) {
      showToast('Please enter a skill name.');
      return;
    }
    const activeRowId = draftRows[draftActiveRowIdx]?.rowId;
    const validRows = draftRows.filter((r) => r.name.trim().length > 0);
    if (validRows.length === 0) {
      showToast('Add at least one progression step name.');
      return;
    }
    const activeValidIdx = activeRowId
      ? validRows.findIndex((r) => r.rowId === activeRowId)
      : -1;
    const resolvedActiveStepId = activeValidIdx >= 0 ? activeValidIdx + 1 : 1;

    const builtSteps: ProgressionStep[] = validRows.map((row, idx) => ({
      step: idx + 1,
      name: row.name.trim(),
      subtitle: row.subtitle.trim(),
      description: row.description.trim(),
      criteria: row.criteriaText
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0),
      tips: row.tips.trim(),
      isCurrent: idx + 1 === resolvedActiveStepId,
    }));

    if (editingSkillId) {
      const nextLadders = skillLadders.map((l) =>
        l.id === editingSkillId
          ? {
              ...l,
              name: trimmedName,
              steps: builtSteps,
              activeStepId: resolvedActiveStepId,
              regressionStepId: null,
              attemptStepId: null,
              currentTitle:
                l.currentTitle && l.currentTitle !== `Current ${l.name} Progression`
                  ? l.currentTitle
                  : `Current ${trimmedName} Progression`,
            }
          : l
      );
      persistSkillLadders(nextLadders, activeSkillIdRef.current, {
        syncSteps: editingSkillId === activeSkillIdRef.current ? builtSteps : undefined,
      });
      if (editingSkillId === activeSkillIdRef.current) {
        const updatedSkill = nextLadders.find((l) => l.id === editingSkillId);
        setSteps(builtSteps);
        setActiveStepId(resolvedActiveStepId);
        const nextFocus: RoadmapPathFocus = {
          currentTitle: updatedSkill?.currentTitle || `Current ${trimmedName} Progression`,
          workingStepId: resolvedActiveStepId,
          regressionStepId: null,
          attemptStepId: null,
        };
        setPathFocus(nextFocus);
        saveStoredRoadmapPathFocus(nextFocus);
        window.dispatchEvent(new Event('planche_roadmap_focus_updated'));
        void saveRoadmapPathFocusToCloud(nextFocus);
      }
      sound.playSuccessChime();
      showToast(`Skill "${trimmedName}" updated (${builtSteps.length} progressions)!`);
    } else {
      const newSkillId = `skill-${Date.now()}`;
      const newSkill: SkillLadder = {
        id: newSkillId,
        name: trimmedName,
        steps: builtSteps,
        activeStepId: resolvedActiveStepId,
        regressionStepId: null,
        attemptStepId: null,
        currentTitle: `Current ${trimmedName} Progression`,
      };
      const nextLadders = [...skillLadders, newSkill];
      setActiveSkillId(newSkillId);
      activeSkillIdRef.current = newSkillId;
      saveStoredActiveSkillId(newSkillId, false);
      setSteps(builtSteps);
      setActiveStepId(resolvedActiveStepId);
      const nextFocus: RoadmapPathFocus = {
        currentTitle: newSkill.currentTitle || `Current ${trimmedName} Progression`,
        workingStepId: resolvedActiveStepId,
        regressionStepId: null,
        attemptStepId: null,
      };
      setPathFocus(nextFocus);
      saveStoredRoadmapPathFocus(nextFocus);
      persistSkillLadders(nextLadders, newSkillId, { syncSteps: builtSteps });
      window.dispatchEvent(new Event('planche_roadmap_focus_updated'));
      void saveRoadmapPathFocusToCloud(nextFocus);
      sound.playSuccessChime();
      showToast(`Added "${trimmedName}" with ${builtSteps.length} progressions!`);
    }

    setIsSkillModalOpen(false);
    setEditingSkillId(null);
  };

  const handleDeleteSkill = (skillId: string) => {
    if (skillLadders.length <= 1) {
      showToast('You must keep at least 1 skill ladder.');
      return;
    }
    const target = skillLadders.find((s) => s.id === skillId);
    const remaining = skillLadders.filter((s) => s.id !== skillId);
    const nextActiveSkill =
      skillId === activeSkillIdRef.current ? remaining[0] : remaining.find((s) => s.id === activeSkillIdRef.current) || remaining[0];
    setActiveSkillId(nextActiveSkill.id);
    activeSkillIdRef.current = nextActiveSkill.id;
    saveStoredActiveSkillId(nextActiveSkill.id, false);
    setSteps(nextActiveSkill.steps);
    setActiveStepId(nextActiveSkill.activeStepId);
    const nextFocus: RoadmapPathFocus = {
      currentTitle: nextActiveSkill.currentTitle || `Current ${nextActiveSkill.name} Progression`,
      workingStepId: nextActiveSkill.activeStepId,
      regressionStepId:
        typeof nextActiveSkill.regressionStepId === 'number' ? nextActiveSkill.regressionStepId : null,
      attemptStepId:
        typeof nextActiveSkill.attemptStepId === 'number' ? nextActiveSkill.attemptStepId : null,
    };
    setPathFocus(nextFocus);
    saveStoredRoadmapPathFocus(nextFocus);
    persistSkillLadders(remaining, nextActiveSkill.id, { syncSteps: nextActiveSkill.steps });
    window.dispatchEvent(new Event('planche_roadmap_focus_updated'));
    void saveRoadmapPathFocusToCloud(nextFocus);
    showToast(`Removed "${target?.name || 'skill'}" ladder.`);
  };

  // Step Editing Modals
  const [editingStep, setEditingStep] = useState<ProgressionStep | null>(null);
  const [isAddingStep, setIsAddingStep] = useState<boolean>(false);
  const [stepFormState, setStepFormState] = useState<{
    step: number;
    name: string;
    subtitle: string;
    description: string;
    criteria: string[];
    tips: string;
  }>({
    step: 1,
    name: '',
    subtitle: '',
    description: '',
    criteria: [],
    tips: '',
  });
  const [newCriterionInput, setNewCriterionInput] = useState<string>('');

  const openEditStepModal = (step: ProgressionStep) => {
    setEditingStep(step);
    setIsAddingStep(false);
    setStepFormState({
      step: step.step,
      name: step.name,
      subtitle: step.subtitle,
      description: step.description,
      criteria: [...step.criteria],
      tips: step.tips,
    });
    setNewCriterionInput('');
  };

  const openAddStepModal = () => {
    setIsAddingStep(true);
    setEditingStep(null);
    const nextStepNum = sortedSteps.length + 1;
    setStepFormState({
      step: nextStepNum,
      name: '',
      subtitle: '',
      description: '',
      criteria: ['Clean unbroken hold form', '100% locked elbow extension'],
      tips: '',
    });
    setNewCriterionInput('');
  };

  const handleSaveStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepFormState.name.trim()) return;

    if (isAddingStep) {
      const newStep: ProgressionStep = {
        step: Number(stepFormState.step) || sortedSteps.length + 1,
        name: stepFormState.name.trim(),
        subtitle: stepFormState.subtitle.trim(),
        description: stepFormState.description.trim(),
        criteria: stepFormState.criteria.filter((c) => c.trim().length > 0),
        tips: stepFormState.tips.trim(),
      };
      const targetIdx = Math.max(0, Math.min(sortedSteps.length, newStep.step - 1));
      const reordered = [...sortedSteps];
      reordered.splice(targetIdx, 0, newStep);
      commitOrderedSteps(reordered, {
        toastMsg: `Step "${newStep.name}" added at Step ${targetIdx + 1}!`,
      });
      sound.playSuccessChime();
    } else if (editingStep) {
      const oldIdx = sortedSteps.findIndex((s) => s.step === editingStep.step);
      const updatedItem: ProgressionStep = {
        ...editingStep,
        step: Number(stepFormState.step) || editingStep.step,
        name: stepFormState.name.trim(),
        subtitle: stepFormState.subtitle.trim(),
        description: stepFormState.description.trim(),
        criteria: stepFormState.criteria.filter((c) => c.trim().length > 0),
        tips: stepFormState.tips.trim(),
      };
      const remaining = sortedSteps.filter((_, i) => i !== oldIdx);
      const targetIdx = Math.max(0, Math.min(remaining.length, updatedItem.step - 1));
      remaining.splice(targetIdx, 0, updatedItem);
      const wasActive = editingStep.step === activeStepId;
      commitOrderedSteps(remaining, {
        activeTargetItem: wasActive ? updatedItem : undefined,
        toastMsg: `Step ${targetIdx + 1} updated!`,
      });
      sound.playSuccessChime();
    }

    setEditingStep(null);
    setIsAddingStep(false);
  };

  const handleDeleteStep = (stepNumber: number) => {
    if (steps.length <= 1) {
      showToast('You must have at least 1 step in the roadmap.');
      return;
    }
    const deletedIdx = sortedSteps.findIndex((s) => s.step === stepNumber);
    const updated = sortedSteps.filter((s) => s.step !== stepNumber);
    const wasActive = activeStepId === stepNumber;
    commitOrderedSteps(updated, {
      activeTargetItem: wasActive ? null : undefined,
      fallbackActiveIdx: wasActive ? Math.max(0, deletedIdx - 1) : undefined,
      toastMsg: `Step ${stepNumber} removed and ladder renumbered.`,
    });
  };

  const handleResetSteps = () => {
    const isPlanche = activeSkill?.id === DEFAULT_PRIMARY_SKILL_ID || activeSkill?.isPrimary;
    if (!isPlanche) {
      showToast('Default curriculum reset is only available for Straddle Planche.');
      return;
    }
    saveSteps(PROGRESSION_ROADMAP);
    setActiveStepId(3);
    persistPathFocus(
      {
        currentTitle: DEFAULT_ROADMAP_PATH_TITLE,
        workingStepId: 3,
        regressionStepId: null,
        attemptStepId: null,
      },
      true
    );
    sound.playSuccessChime();
    showToast('Roadmap progression steps restored to default curriculum!');
  };

  const handleAddCriterion = () => {
    if (!newCriterionInput.trim()) return;
    setStepFormState((prev) => ({
      ...prev,
      criteria: [...prev.criteria, newCriterionInput.trim()],
    }));
    setNewCriterionInput('');
  };

  const handleRemoveCriterion = (index: number) => {
    setStepFormState((prev) => ({
      ...prev,
      criteria: prev.criteria.filter((_, i) => i !== index),
    }));
  };

  const handleUpdateCriterion = (index: number, val: string) => {
    setStepFormState((prev) => {
      const next = [...prev.criteria];
      next[index] = val;
      return { ...prev, criteria: next };
    });
  };

  // -------------------------------------------------------------
  // 2. GOALS STATE & EDITING
  // -------------------------------------------------------------
  const [goals, setGoals] = useState<RoadmapGoal[]>(() => getStoredRoadmapGoals());

  const [goalCategoryFilter, setGoalCategoryFilter] = useState<string>('all');
  const [editingGoal, setEditingGoal] = useState<RoadmapGoal | null>(null);
  const [isAddingGoal, setIsAddingGoal] = useState<boolean>(false);

  const [goalFormState, setGoalFormState] = useState<{
    title: string;
    targetMetric: string;
    timeline: string;
    category: 'isometric' | 'hspu' | 'tendon' | 'mobility' | 'custom';
    status: 'pending' | 'in_progress' | 'completed';
    notes: string;
  }>({
    title: '',
    targetMetric: '',
    timeline: '',
    category: 'custom',
    status: 'in_progress',
    notes: '',
  });

  const saveGoals = (updated: RoadmapGoal[]) => {
    setGoals(updated);
    saveStoredRoadmapGoals(updated);
    void saveRoadmapPlanDataToCloud({ goals: updated });
  };

  const openEditGoalModal = (goal: RoadmapGoal) => {
    setEditingGoal(goal);
    setIsAddingGoal(false);
    setGoalFormState({
      title: goal.title,
      targetMetric: goal.targetMetric,
      timeline: goal.timeline,
      category: goal.category,
      status: goal.status,
      notes: goal.notes || '',
    });
  };

  const openAddGoalModal = () => {
    setIsAddingGoal(true);
    setEditingGoal(null);
    setGoalFormState({
      title: '',
      targetMetric: '',
      timeline: 'Upcoming 30–60 Days',
      category: 'custom',
      status: 'in_progress',
      notes: '',
    });
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalFormState.title.trim()) return;

    const categoryLabel =
      goalFormState.category === 'isometric'
        ? 'Straight-Arm Isometric'
        : goalFormState.category === 'hspu'
        ? 'Bent-Arm Pressing (HSPU)'
        : goalFormState.category === 'tendon'
        ? 'Tendon & Joint Resilience'
        : goalFormState.category === 'mobility'
        ? 'Active Mobility & Compression'
        : 'Custom Goal';

    if (isAddingGoal) {
      const newGoal: RoadmapGoal = {
        id: `goal-${Date.now()}`,
        category: goalFormState.category,
        categoryLabel,
        title: goalFormState.title.trim(),
        targetMetric: goalFormState.targetMetric.trim() || 'Custom Milestone Target',
        timeline: goalFormState.timeline.trim() || 'Next 30–60 Days',
        status: goalFormState.status,
        notes: goalFormState.notes.trim(),
        isCustom: true,
      };
      saveGoals([newGoal, ...goals]);
      sound.playSuccessChime();
      showToast(`Goal "${newGoal.title}" added!`);
    } else if (editingGoal) {
      const updated = goals.map((g) => {
        if (g.id === editingGoal.id) {
          return {
            ...g,
            category: goalFormState.category,
            categoryLabel,
            title: goalFormState.title.trim(),
            targetMetric: goalFormState.targetMetric.trim(),
            timeline: goalFormState.timeline.trim(),
            status: goalFormState.status,
            notes: goalFormState.notes.trim(),
          };
        }
        return g;
      });
      saveGoals(updated);
      sound.playSuccessChime();
      showToast(`Goal "${goalFormState.title}" updated!`);
    }

    setEditingGoal(null);
    setIsAddingGoal(false);
  };

  const toggleGoalStatus = (goalId: string) => {
    const nextGoals = goals.map((g) => {
      if (g.id !== goalId) return g;
      let nextStatus: 'pending' | 'in_progress' | 'completed';
      if (g.status === 'pending') {
        nextStatus = 'in_progress';
      } else if (g.status === 'in_progress') {
        nextStatus = 'completed';
        sound.playSuccessChime();
        confetti({
          particleCount: 75,
          spread: 60,
          origin: { y: 0.7 },
        });
      } else {
        nextStatus = 'pending';
      }
      return {
        ...g,
        status: nextStatus,
        completedDate: nextStatus === 'completed' ? new Date().toISOString() : undefined,
      };
    });
    saveGoals(nextGoals);
  };

  const handleDeleteGoal = (goalId: string) => {
    saveGoals(goals.filter((g) => g.id !== goalId));
    showToast('Goal removed.');
  };

  const handleResetGoals = () => {
    saveGoals(DEFAULT_ROADMAP_GOALS);
    sound.playSuccessChime();
    showToast('Milestone goals restored to defaults!');
  };

  // Filtered goals
  const filteredGoals = useMemo(() => {
    if (goalCategoryFilter === 'all') return goals;
    if (goalCategoryFilter === 'completed') return goals.filter((g) => g.status === 'completed');
    if (goalCategoryFilter === 'in_progress') return goals.filter((g) => g.status === 'in_progress');
    return goals.filter((g) => g.category === goalCategoryFilter);
  }, [goals, goalCategoryFilter]);

  const totalGoals = goals.length;
  const completedGoals = goals.filter((g) => g.status === 'completed').length;
  const inProgressGoals = goals.filter((g) => g.status === 'in_progress').length;
  const goalProgressPercent = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  // -------------------------------------------------------------
  // 3. NEXT STEPS DIRECTIVES (EDITABLE)
  // -------------------------------------------------------------
  const [directives, setDirectives] = useState<NextStepDirective[]>(() =>
    getStoredNextStepDirectives()
  );

  const [editingDirective, setEditingDirective] = useState<NextStepDirective | null>(null);
  const [directiveFormState, setDirectiveFormState] = useState<{ title: string; description: string }>({
    title: '',
    description: '',
  });

  const saveDirectives = (updated: NextStepDirective[]) => {
    setDirectives(updated);
    saveStoredNextStepDirectives(updated);
    void saveRoadmapPlanDataToCloud({ directives: updated });
  };

  const openEditDirectiveModal = (d: NextStepDirective) => {
    setEditingDirective(d);
    setDirectiveFormState({
      title: d.title,
      description: d.description,
    });
  };

  const handleSaveDirective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDirective || !directiveFormState.title.trim()) return;

    const updated = directives.map((d) =>
      d.id === editingDirective.id
        ? { ...d, title: directiveFormState.title.trim(), description: directiveFormState.description.trim() }
        : d
    );
    saveDirectives(updated);
    sound.playSuccessChime();
    showToast(`Action Step #${editingDirective.id} updated!`);
    setEditingDirective(null);
  };

  const handleResetDirectives = () => {
    saveDirectives(DEFAULT_NEXT_STEP_DIRECTIVES);
    sound.playSuccessChime();
    showToast('Tactical action steps restored to defaults!');
  };

  // -------------------------------------------------------------
  // 4. NEXT STEPS HEADER (EDITABLE)
  // -------------------------------------------------------------
  const [customNextStepsHeader, setCustomNextStepsHeader] = useState<NextStepsHeaderData | null>(() =>
    getStoredNextStepsHeader()
  );

  const activeStepObj = steps.find((s) => s.step === activeStepId);
  const defaultNextStepsHeader = useMemo(
    () => getDefaultNextStepsHeader(activeStepId, activeStepObj?.name, activeStepObj?.description),
    [activeStepId, activeStepObj]
  );

  const currentNextStepsHeader: NextStepsHeaderData = customNextStepsHeader || defaultNextStepsHeader;

  const [isEditingNextStepsHeader, setIsEditingNextStepsHeader] = useState<boolean>(false);
  const [nextStepsHeaderForm, setNextStepsHeaderForm] = useState<NextStepsHeaderData>(defaultNextStepsHeader);

  const openEditNextStepsHeaderModal = () => {
    setNextStepsHeaderForm({ ...currentNextStepsHeader });
    setIsEditingNextStepsHeader(true);
  };

  const handleSaveNextStepsHeader = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: NextStepsHeaderData = {
      ...nextStepsHeaderForm,
      timelineTag: nextStepsHeaderForm.timelineTag.trim() || 'Immediate Focus (Next 2–4 Weeks)',
      protocolBadge: nextStepsHeaderForm.protocolBadge.trim() || `Step ${activeStepId} Protocol`,
      title:
        nextStepsHeaderForm.title.trim() ||
        `${activeStepObj?.name || 'Frog Planche with Raised Legs'} Graduation Protocol`,
      description: nextStepsHeaderForm.description.trim(),
      metric1Label: nextStepsHeaderForm.metric1Label.trim() || 'Current Working Sets',
      metric1Value: nextStepsHeaderForm.metric1Value.trim() || '4–5s Holds',
      metric2Label: nextStepsHeaderForm.metric2Label.trim() || 'Target Graduation',
      metric2Value: nextStepsHeaderForm.metric2Value.trim() || '8s Unbroken',
      metric3Label: nextStepsHeaderForm.metric3Label.trim() || 'Neural Rest',
      metric3Value: nextStepsHeaderForm.metric3Value.trim() || '180s (3 Min)',
      metric4Label: nextStepsHeaderForm.metric4Label.trim() || 'Active Roadmap Step',
      metric4Value: nextStepsHeaderForm.metric4Value.trim() || `Step ${activeStepId}`,
      isCustomized: true,
    };
    setCustomNextStepsHeader(updated);
    saveStoredNextStepsHeader(updated);
    void saveRoadmapPlanDataToCloud({ nextStepsHeader: updated });
    sound.playSuccessChime();
    showToast('Next Steps header updated successfully!');
    setIsEditingNextStepsHeader(false);
  };

  const handleResetNextStepsHeader = () => {
    setCustomNextStepsHeader(null);
    saveStoredNextStepsHeader(null);
    void saveRoadmapPlanDataToCloud({ nextStepsHeader: null });
    sound.playSuccessChime();
    showToast('Next Steps header restored to step defaults!');
    setIsEditingNextStepsHeader(false);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ============================================================
          TOP HEADER & SUB-TAB NAVIGATION
          ============================================================ */}
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200/80 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Biomechanical Mastery Strategy</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Roadmap Plan & Strategic Path
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
              Systematic progression ladder, measurable milestone goals, and immediate tactical next steps for Straddle Planche & HSPU mastery — all fully customizable and editable.
            </p>
          </div>

          {/* Quick Action Shortcuts */}
          <div className="flex items-center gap-2 shrink-0">
            {onStartSession && (
              <button
                type="button"
                onClick={onStartSession}
                className="px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Session</span>
              </button>
            )}
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('overview')}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 border border-slate-200"
              >
                <span>Dashboard</span>
              </button>
            )}
          </div>
        </div>

        {/* 3 SUB-TABS: Progression Path | Goals | Next Steps */}
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('path')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'path'
                ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-500/20'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>Progression Path</span>
            <span
              className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                activeSubTab === 'path' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {steps.length} Steps
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('goals')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'goals'
                ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-500/20'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Goals</span>
            <span
              className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                activeSubTab === 'goals' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {completedGoals}/{totalGoals} Completed
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('next-steps')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeSubTab === 'next-steps'
                ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-500/20'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Next Steps</span>
            <span
              className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                activeSubTab === 'next-steps' ? 'bg-white/25 text-white' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {directives.length} Directives
            </span>
          </button>
        </div>
      </div>

      {/* ============================================================
          TAB 1: PROGRESSION PATH (EDITABLE STEPS)
          ============================================================ */}
      {activeSubTab === 'path' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Biomechanical Progression Ladder
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Each progression increases the forward shoulder torque moment arm. Drag and drop any progression on the ladder or list below to reorder and automatically renumber steps 1–{sortedSteps.length}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openAddSkillModal}
                className="px-3.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Skill</span>
              </button>

              <button
                type="button"
                onClick={openAddStepModal}
                className="px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </button>

              <button
                type="button"
                onClick={handleResetSteps}
                title="Reset Straddle Planche steps back to original curriculum"
                className="p-2 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer border border-slate-200"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Clickable & Moveable Skill Ladder Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/70 border border-slate-200/90 rounded-2xl p-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1 shrink-0">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>Skills</span>
              </span>

              {skillLadders.map((skill, idx) => {
                const isSelected = skill.id === activeSkill?.id;
                const isDraggingSkill = draggedSkillIndex === idx;
                const isDropTargetSkill =
                  dragOverSkillIndex === idx &&
                  draggedSkillIndex !== null &&
                  draggedSkillIndex !== idx;

                return (
                  <div
                    key={skill.id}
                    data-skill-tab-index={idx}
                    draggable
                    onDragStart={(e) => {
                      const target = e.target as HTMLElement | null;
                      if (target && target.closest('button')) {
                        e.preventDefault();
                        return;
                      }
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', `skill:${idx}`);
                      setDraggedSkillIndex(idx);
                      setDragOverSkillIndex(idx);
                    }}
                    onDragOver={(e) => {
                      if (draggedSkillIndex === null) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverSkillIndex !== idx) setDragOverSkillIndex(idx);
                    }}
                    onDrop={(e) => {
                      if (draggedSkillIndex === null) return;
                      e.preventDefault();
                      handleReorderSkills(draggedSkillIndex, idx);
                      clearSkillTabDragState();
                    }}
                    onDragEnd={clearSkillTabDragState}
                    className={`inline-flex items-center gap-1.5 pl-1.5 pr-1.5 py-1.5 rounded-xl border transition-all select-none ${
                      isDropTargetSkill
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/30'
                        : isDraggingSkill
                        ? 'opacity-50 border-dashed border-blue-400 bg-white'
                        : isSelected
                        ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                    }`}
                  >
                    <span
                      onTouchStart={() => {
                        setDraggedSkillIndex(idx);
                        setDragOverSkillIndex(idx);
                      }}
                      onTouchMove={handleSkillTabTouchMove}
                      onTouchEnd={handleSkillTabTouchEnd}
                      title="Drag to reorder skill"
                      className={`cursor-grab active:cursor-grabbing touch-none ${
                        isSelected ? 'text-blue-200 hover:text-white' : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>

                    <button
                      type="button"
                      onClick={() => handleSelectSkill(skill.id)}
                      className="flex items-center gap-1.5 text-xs font-bold cursor-pointer focus:outline-none"
                    >
                      <span className="truncate max-w-[160px]">{skill.name}</span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md tabular-nums ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {skill.steps.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditSkillModal(skill)}
                      title={`Edit ${skill.name} & progressions`}
                      aria-label={`Edit ${skill.name}`}
                      className={`p-1 rounded-lg transition-colors cursor-pointer ${
                        isSelected
                          ? 'text-blue-100 hover:bg-white/20 hover:text-white'
                          : 'text-slate-400 hover:bg-slate-100 hover:text-blue-600'
                      }`}
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>

                    {skillLadders.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSkill(skill.id)}
                        title={`Remove ${skill.name}`}
                        aria-label={`Delete ${skill.name}`}
                        className={`p-1 rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? 'text-blue-100 hover:bg-rose-500 hover:text-white'
                            : 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                        }`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {skillLadders.length > 1 && (
              <span className="text-[11px] text-slate-500 shrink-0 px-1">
                Click to switch · Drag to reorder
              </span>
            )}
          </div>

          {/* Current Title + 3-Tier Progression Overview: Regression / Working / Attempt */}
          <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
            {/* Current Title Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-200/80">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Current Title
                  </span>
                  <input
                    type="text"
                    value={pathFocus.currentTitle}
                    onChange={(e) =>
                      persistPathFocus({
                        ...pathFocus,
                        currentTitle: e.target.value,
                      })
                    }
                    onBlur={() => persistPathFocus(pathFocus, true)}
                    placeholder="Current Planche Progression..."
                    aria-label="Current Progression Title"
                    className="w-full text-base sm:text-lg font-bold text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-blue-400 focus:bg-white rounded-md px-1.5 py-0.5 -ml-1.5 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <span className="text-[11px] font-medium text-slate-500 shrink-0">
                Hit 100% of Working criteria before attempting the next progression
              </span>
            </div>

            {/* Underneath: Regression / Working Progression / Attempt Progression */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
              {/* 1. REGRESSION */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      Regression
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      Maintain
                    </span>
                  </div>

                  <div>
                    <select
                      aria-label="Select Regression Progression"
                      value={regressionStep ? regressionStep.step : ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        persistPathFocus(
                          {
                            ...pathFocus,
                            regressionStepId: val,
                          },
                          true
                        );
                      }}
                      className="w-full text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
                    >
                      {!autoRegressionStep && (
                        <option value="">Base Foundation (None below Step {workingStep?.step})</option>
                      )}
                      {sortedSteps.map((s) => (
                        <option key={s.step} value={s.step}>
                          Step {s.step}: {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {regressionStep ? (
                    <div className="space-y-1">
                      {regressionStep.subtitle && (
                        <div className="text-xs font-medium text-slate-700">
                          {regressionStep.subtitle}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Easier progression under your working skill to maintain lockout strength, clean form, and connective tissue tolerance.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      You are on Step 1 (foundation). Focus on clean leans and scapular protraction before adding difficulty.
                    </p>
                  )}
                </div>

                {regressionStep && (
                  <div className="pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                    <span>Submax / Maintenance fallback</span>
                    <span className="font-semibold text-slate-700">Step {regressionStep.step}</span>
                  </div>
                )}
              </div>

              {/* 2. WORKING PROGRESSION */}
              <div className="rounded-xl border-2 border-blue-500 bg-blue-50/40 p-4 flex flex-col justify-between space-y-3 shadow-xs">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-blue-600" />
                      <span>Working Progression</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
                      Building · Main
                    </span>
                  </div>

                  <div>
                    <select
                      aria-label="Select Working Progression"
                      value={workingStep?.step || activeStepId}
                      onChange={(e) => {
                        const nextId = Number(e.target.value);
                        const chosen = sortedSteps.find((s) => s.step === nextId);
                        selectWorkingStep(
                          nextId,
                          chosen ? `Working progression set to Step ${chosen.step}: ${chosen.name}` : undefined
                        );
                        sound.playSuccessChime();
                      }}
                      className="w-full text-xs font-bold text-blue-950 bg-white border border-blue-300 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 cursor-pointer"
                    >
                      {sortedSteps.map((s) => (
                        <option key={s.step} value={s.step}>
                          Step {s.step}: {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {workingStep && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-blue-950/80 leading-relaxed">
                        Main skill you are actively building right now. Hit 100% of these criteria before advancing:
                      </p>
                      {workingStep.criteria.length > 0 && (
                        <ul className="space-y-1 pt-0.5">
                          {workingStep.criteria.slice(0, 3).map((c, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-1.5 text-[11px] text-slate-800 font-medium"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-blue-200/80 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-blue-800">
                    Active Step {workingStep?.step}
                  </span>
                  {attemptStep && (
                    <button
                      type="button"
                      onClick={() => {
                        selectWorkingStep(
                          attemptStep.step,
                          `100% criteria hit! Graduated to Step ${attemptStep.step}: ${attemptStep.name}`
                        );
                        sound.playSuccessChime();
                        confetti({
                          particleCount: 70,
                          spread: 60,
                          origin: { y: 0.7 },
                        });
                      }}
                      className="text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <span>Hit 100% → Advance</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* 3. ATTEMPT PROGRESSION */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-950">
                      Attempt Progression
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                      At 100% Criteria
                    </span>
                  </div>

                  <div>
                    <select
                      aria-label="Select Attempt Progression"
                      value={attemptStep ? attemptStep.step : ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        persistPathFocus(
                          {
                            ...pathFocus,
                            attemptStepId: val,
                          },
                          true
                        );
                      }}
                      className="w-full text-xs font-bold text-slate-900 bg-white border border-amber-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 cursor-pointer"
                    >
                      {!autoAttemptStep && (
                        <option value="">Final Mastery Step Reached</option>
                      )}
                      {sortedSteps.map((s) => (
                        <option key={s.step} value={s.step}>
                          Step {s.step}: {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {attemptStep ? (
                    <div className="space-y-1">
                      {attemptStep.subtitle && (
                        <div className="text-xs font-medium text-amber-950">
                          {attemptStep.subtitle}
                        </div>
                      )}
                      <p className="text-[11px] text-amber-950/80 leading-relaxed">
                        Next progression to attempt once you 100% achieve every benchmark of your Working Progression cleanly.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-amber-950/80 leading-relaxed">
                      You are working on the highest step in your progression ladder. Continue refining unbroken horizontal mastery.
                    </p>
                  )}
                </div>

                {attemptStep && (
                  <div className="pt-2.5 border-t border-amber-200/70 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                    <span>Next unlock target</span>
                    <span className="font-semibold">Step {attemptStep.step}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Compact Draggable Biomechanical Ladder Sequence */}
          <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GripVertical className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Biomechanical Ladder Sequence
                </span>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                Drag steps to reorder · Step numbers update automatically (1–{sortedSteps.length})
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {sortedSteps.map((step, index) => {
                const isCurrent = step.step === activeStepId;
                const isPassed = step.step < activeStepId;
                const isDragging = draggedStepIndex === index;
                const isDropTarget =
                  dragSourceSurface === 'ladder' &&
                  dragOverStepIndex === index &&
                  draggedStepIndex !== null &&
                  draggedStepIndex !== index;

                return (
                  <div
                    key={step.step}
                    data-ladder-index={index}
                    draggable
                    onDragStart={(e) => handleStepDragStart(e, index, 'ladder')}
                    onDragOver={(e) => handleStepDragOver(e, index)}
                    onDrop={(e) => handleStepDrop(e, index)}
                    onDragEnd={clearDragState}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-all select-none cursor-grab active:cursor-grabbing ${
                      isDropTarget
                        ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/30 shadow-sm'
                        : isDragging
                        ? 'opacity-50 border-dashed border-blue-400 bg-white'
                        : isCurrent
                        ? 'bg-blue-50/80 border-blue-400 shadow-2xs'
                        : isPassed
                        ? 'bg-white border-emerald-200/90 hover:border-emerald-300'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="text-slate-400 hover:text-slate-600 touch-none shrink-0"
                        onTouchStart={() => handleHandleTouchStart(index, 'ladder')}
                        onTouchMove={(e) => handleHandleTouchMove(e, 'ladder')}
                        onTouchEnd={handleHandleTouchEnd}
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          if (!isCurrent) {
                            selectWorkingStep(
                              step.step,
                              `Working progression set to Step ${step.step}: ${step.name}`
                            );
                            sound.playSuccessChime();
                          }
                        }}
                        onKeyDown={(e) => {
                          if ((e.key === 'Enter' || e.key === ' ') && !isCurrent) {
                            e.preventDefault();
                            selectWorkingStep(
                              step.step,
                              `Working progression set to Step ${step.step}: ${step.name}`
                            );
                            sound.playSuccessChime();
                          }
                        }}
                        title={isCurrent ? 'Current working progression' : `Click to set Step ${step.step} as working progression`}
                        className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer focus:outline-none"
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                            isCurrent
                              ? 'bg-blue-600 text-white'
                              : isPassed
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {step.step}
                        </span>
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {step.name}
                        </span>
                      </div>
                    </div>

                    {isDropTarget ? (
                      <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded shrink-0">
                        → #{index + 1}
                      </span>
                    ) : (
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleReorderSteps(index, index - 1)}
                          title="Move earlier in ladder"
                          aria-label={`Move ${step.name} up`}
                          className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === sortedSteps.length - 1}
                          onClick={() => handleReorderSteps(index, index + 1)}
                          title="Move later in ladder"
                          aria-label={`Move ${step.name} down`}
                          className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded disabled:opacity-25 disabled:pointer-events-none cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Steps List */}
          <div className="space-y-5">
            {sortedSteps.map((step, index) => {
              const isCurrent = step.step === activeStepId;
              const isRegression = !isCurrent && regressionStep?.step === step.step;
              const isAttempt = !isCurrent && attemptStep?.step === step.step;
              const isPassed = step.step < activeStepId;
              const isDragging = draggedStepIndex === index;
              const isDropTarget =
                dragSourceSurface === 'list' &&
                dragOverStepIndex === index &&
                draggedStepIndex !== null &&
                draggedStepIndex !== index;

              return (
                <div
                  key={step.step}
                  data-step-card-index={index}
                  draggable
                  onDragStart={(e) => handleStepDragStart(e, index, 'list')}
                  onDragOver={(e) => handleStepDragOver(e, index)}
                  onDrop={(e) => handleStepDrop(e, index)}
                  onDragEnd={clearDragState}
                  className={`p-5 sm:p-6 rounded-2xl border transition-all ${
                    isDropTarget
                      ? 'bg-blue-50/70 border-blue-500 ring-2 ring-blue-500/40 shadow-md'
                      : isDragging
                      ? 'opacity-50 scale-[0.99] border-dashed border-blue-400 bg-slate-50'
                      : isCurrent
                      ? 'bg-blue-50/40 border-blue-400 ring-2 ring-blue-500/20 shadow-xs'
                      : isPassed
                      ? 'bg-slate-50/60 border-slate-200'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {isDropTarget && (
                    <div className="mb-3 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold flex items-center justify-between">
                      <span>Drop here to place as Step {index + 1}</span>
                      <span>Auto-sorts &amp; renumbers ladder</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onTouchStart={() => handleHandleTouchStart(index, 'list')}
                        onTouchMove={(e) => handleHandleTouchMove(e, 'list')}
                        onTouchEnd={handleHandleTouchEnd}
                        title="Drag to reorder progression"
                        aria-label={`Drag to reorder Step ${step.step}: ${step.name}`}
                        className="p-1 -ml-1 text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing touch-none rounded-lg hover:bg-slate-100 shrink-0"
                      >
                        <GripVertical className="w-4 h-4" />
                      </button>

                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-transform ${
                          isCurrent
                            ? 'bg-blue-600 text-white shadow-sm scale-105'
                            : isPassed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isPassed ? <Check className="w-4 h-4 stroke-[3]" /> : step.step}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900">
                            {step.name}
                          </h3>
                          {isCurrent && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white flex items-center gap-1 shadow-2xs">
                              <Sparkles className="w-3 h-3" />
                              <span>Working Progression</span>
                            </span>
                          )}
                          {isRegression && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-800 border border-slate-300">
                              Regression (Maintain)
                            </span>
                          )}
                          {isAttempt && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                              Attempt Progression
                            </span>
                          )}
                          {isPassed && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                              Passed ✓
                            </span>
                          )}
                        </div>
                        {step.subtitle && <div className="text-xs text-slate-500">{step.subtitle}</div>}
                      </div>
                    </div>

                    {/* Step Action Controls */}
                    <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleReorderSteps(index, index - 1)}
                          title="Move step up (decrease step number)"
                          aria-label={`Move Step ${step.step} up`}
                          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-white rounded disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === sortedSteps.length - 1}
                          onClick={() => handleReorderSteps(index, index + 1)}
                          title="Move step down (increase step number)"
                          aria-label={`Move Step ${step.step} down`}
                          className="p-1 text-slate-500 hover:text-blue-600 hover:bg-white rounded disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={() => {
                            selectWorkingStep(
                              step.step,
                              `Working progression set to Step ${step.step}: ${step.name}`
                            );
                            sound.playSuccessChime();
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-blue-700 bg-white hover:bg-blue-50 rounded-lg border border-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
                        >
                          Set as Target
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditStepModal(step)}
                        className="p-1.5 text-slate-600 hover:text-blue-600 bg-white hover:bg-blue-50 border border-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                        title="Edit step details and graduation criteria"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteStep(step.step)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                        title="Delete this step"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {step.description && (
                    <p className="text-xs sm:text-sm text-slate-700 my-2.5 leading-relaxed pl-11">
                      {step.description}
                    </p>
                  )}

                  {/* Criteria & Coaching Cue */}
                  <div className="pl-11 mt-3 pt-3 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="bg-white/80 p-3 rounded-xl border border-slate-200/80">
                      <span className="font-bold text-slate-800 block mb-1.5 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>Graduation Test Criteria:</span>
                      </span>
                      {step.criteria.length === 0 ? (
                        <p className="text-slate-400 italic">No criteria specified yet. Click Edit to add checkpoints.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {step.criteria.map((c, i) => (
                            <li key={i} className="flex items-start gap-1.5 text-slate-600">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                      <div>
                        <span className="font-bold text-slate-800 block mb-1 flex items-center gap-1.5">
                          <Info className="w-3.5 h-3.5 text-amber-600" />
                          <span>Coaching Point:</span>
                        </span>
                        <p className="text-slate-600 italic leading-relaxed">
                          {step.tips || 'Focus on strict elbow lockout and serratus protraction.'}
                        </p>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-200/60 text-[11px] text-slate-500 font-medium">
                        Focus: Maintain 100% locked elbow skeletal alignment with zero joint micro-bending.
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: ADD OR EDIT PROGRESSION STEP
          ============================================================ */}
      {(editingStep || isAddingStep) && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in"
          onClick={() => {
            setEditingStep(null);
            setIsAddingStep(false);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {isAddingStep ? 'Add New Progression Step' : `Edit Step ${editingStep?.step}: ${editingStep?.name}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingStep(null);
                  setIsAddingStep(false);
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStep} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Step #</label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    required
                    value={stepFormState.step}
                    onChange={(e) =>
                      setStepFormState((prev) => ({ ...prev, step: parseInt(e.target.value, 10) || 1 }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">Step Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Piked Straddle Planche"
                    value={stepFormState.name}
                    onChange={(e) => setStepFormState((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subtitle / Posture Focus</label>
                <input
                  type="text"
                  placeholder="e.g. Wide straddle, floating hips level with shoulders"
                  value={stepFormState.subtitle}
                  onChange={(e) => setStepFormState((prev) => ({ ...prev, subtitle: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Biomechanical Description</label>
                <textarea
                  rows={2}
                  placeholder="Explain torque increase, limb position, and straight-arm demands..."
                  value={stepFormState.description}
                  onChange={(e) => setStepFormState((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Graduation Criteria List Builder */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Graduation Criteria (Checkpoints to advance)
                </label>
                <div className="space-y-2 mb-2">
                  {stepFormState.criteria.map((c, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={c}
                        onChange={(e) => handleUpdateCriterion(i, e.target.value)}
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCriterion(i)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50"
                        title="Remove criterion"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add a new graduation requirement..."
                    value={newCriterionInput}
                    onChange={(e) => setNewCriterionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCriterion();
                      }
                    }}
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddCriterion}
                    className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Coaching Point & Form Cues</label>
                <textarea
                  rows={2}
                  placeholder="Key form cue for safe tendon adaptation..."
                  value={stepFormState.tips}
                  onChange={(e) => setStepFormState((prev) => ({ ...prev, tips: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingStep(null);
                    setIsAddingStep(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAddingStep ? 'Create Progression Step' : 'Save Step Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: ADD OR EDIT SKILL LADDER (WITH CLICKABLE & MOVEABLE PROGRESSIONS)
          ============================================================ */}
      {isSkillModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in"
          onClick={() => {
            setIsSkillModalOpen(false);
            setEditingSkillId(null);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {editingSkillId ? 'Edit Skill & Progressions' : 'Add New Skill to Ladder'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsSkillModalOpen(false);
                  setEditingSkillId(null);
                }}
                aria-label="Close skill modal"
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSkillModal} className="space-y-5 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Skill Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Front Lever, Handstand Push-Up, Human Flag..."
                  value={skillNameInput}
                  onChange={(e) => setSkillNameInput(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                />

                {!editingSkillId && (
                  <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                    <span className="text-[11px] text-slate-500 font-medium mr-1">
                      Quick fill:
                    </span>
                    {Object.keys(SKILL_STARTER_PRESETS).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => applySkillPreset(preset)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 transition-colors cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="block font-bold text-slate-800 text-xs">
                      Progression Steps ({draftRows.length})
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Drag or use arrows to reorder (auto-renumbers). Click Target to set your current step, or expand a row for extra details.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addDraftRow}
                    className="px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Progression</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {draftRows.map((row, idx) => {
                    const isWorkingRow = idx === draftActiveRowIdx;
                    const isExpanded = Boolean(expandedDraftRowIds[row.rowId]);
                    const isDraggingRow = draggedDraftIdx === idx;
                    const isDropTargetRow =
                      dragOverDraftIdx === idx &&
                      draggedDraftIdx !== null &&
                      draggedDraftIdx !== idx;

                    return (
                      <div
                        key={row.rowId}
                        data-draft-row-index={idx}
                        draggable
                        onDragStart={(e) => {
                          const target = e.target as HTMLElement | null;
                          if (target && target.closest('button, input, textarea, select')) {
                            e.preventDefault();
                            return;
                          }
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `draft:${idx}`);
                          setDraggedDraftIdx(idx);
                          setDragOverDraftIdx(idx);
                        }}
                        onDragOver={(e) => {
                          if (draggedDraftIdx === null) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverDraftIdx !== idx) setDragOverDraftIdx(idx);
                        }}
                        onDrop={(e) => {
                          if (draggedDraftIdx === null) return;
                          e.preventDefault();
                          reorderDraftRows(draggedDraftIdx, idx);
                          setDraggedDraftIdx(null);
                          setDragOverDraftIdx(null);
                        }}
                        onDragEnd={() => {
                          setDraggedDraftIdx(null);
                          setDragOverDraftIdx(null);
                        }}
                        className={`rounded-xl border transition-all p-3 space-y-2.5 ${
                          isDropTargetRow
                            ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/30'
                            : isDraggingRow
                            ? 'opacity-50 border-dashed border-blue-400 bg-slate-50'
                            : isWorkingRow
                            ? 'border-blue-400 bg-blue-50/30'
                            : 'border-slate-200 bg-slate-50/60'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            onTouchStart={() => {
                              setDraggedDraftIdx(idx);
                              setDragOverDraftIdx(idx);
                            }}
                            onTouchMove={handleDraftTouchMove}
                            onTouchEnd={handleDraftTouchEnd}
                            title="Drag to reorder progression"
                            className="text-slate-400 hover:text-slate-700 cursor-grab active:cursor-grabbing touch-none shrink-0"
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>

                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                              isWorkingRow
                                ? 'bg-blue-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700'
                            }`}
                          >
                            {idx + 1}
                          </span>

                          <input
                            type="text"
                            placeholder={`Progression ${idx + 1} name (e.g. Tuck ${skillNameInput || 'Hold'})`}
                            value={row.name}
                            onChange={(e) => updateDraftRow(row.rowId, { name: e.target.value })}
                            className="flex-1 min-w-0 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />

                          <button
                            type="button"
                            onClick={() => setDraftActiveRowIdx(idx)}
                            title="Mark as current working progression"
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                              isWorkingRow
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'bg-white border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-300'
                            }`}
                          >
                            <Target className="w-3.5 h-3.5" />
                          </button>

                          <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => reorderDraftRows(idx, idx - 1)}
                              aria-label={`Move progression ${idx + 1} up`}
                              className="p-0.5 text-slate-500 hover:text-blue-600 rounded disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draftRows.length - 1}
                              onClick={() => reorderDraftRows(idx, idx + 1)}
                              aria-label={`Move progression ${idx + 1} down`}
                              className="p-0.5 text-slate-500 hover:text-blue-600 rounded disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleDraftRowExpanded(row.rowId)}
                            title={isExpanded ? 'Hide details' : 'Edit details (subtitle, criteria, cue)'}
                            aria-label={isExpanded ? 'Collapse progression details' : 'Expand progression details'}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => removeDraftRow(idx)}
                            title="Remove progression"
                            aria-label={`Remove progression ${idx + 1}`}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="pl-8 pt-2 border-t border-slate-200/80 grid grid-cols-1 gap-2.5">
                            <div>
                              <label className="block font-semibold text-slate-600 mb-1 text-[11px]">
                                Subtitle / Posture Focus
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. Knees tucked tight, horizontal back"
                                value={row.subtitle}
                                onChange={(e) => updateDraftRow(row.rowId, { subtitle: e.target.value })}
                                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-600 mb-1 text-[11px]">
                                Biomechanical Description
                              </label>
                              <textarea
                                rows={2}
                                placeholder="Describe leverage, limb angle, or tension..."
                                value={row.description}
                                onChange={(e) => updateDraftRow(row.rowId, { description: e.target.value })}
                                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className="block font-semibold text-slate-600 mb-1 text-[11px]">
                                  Graduation Criteria (one per line)
                                </label>
                                <textarea
                                  rows={2}
                                  placeholder={'10s unbroken hold\n100% locked elbows'}
                                  value={row.criteriaText}
                                  onChange={(e) => updateDraftRow(row.rowId, { criteriaText: e.target.value })}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                              </div>
                              <div>
                                <label className="block font-semibold text-slate-600 mb-1 text-[11px]">
                                  Coaching Point / Form Cue
                                </label>
                                <textarea
                                  rows={2}
                                  placeholder="Key cue for clean form..."
                                  value={row.tips}
                                  onChange={(e) => updateDraftRow(row.rowId, { tips: e.target.value })}
                                  className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsSkillModalOpen(false);
                    setEditingSkillId(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingSkillId ? 'Save Skill Changes' : 'Create Skill Ladder'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          TAB 2: GOALS (EDITABLE MILESTONES)
          ============================================================ */}
      {activeSubTab === 'goals' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          {/* Header & Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-600" />
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Calisthenics Milestone Goals
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Track and customize your straight-arm holds, HSPU pressing, and tendon strength goals. Click any goal checkbox to toggle progress, or click Edit to customize title, target metric, or timeline.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openAddGoalModal}
                className="px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Goal</span>
              </button>

              <button
                type="button"
                onClick={handleResetGoals}
                title="Reset goals back to master curriculum defaults"
                className="p-2 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer border border-slate-200"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Goal Progress Banner */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
              <div>
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Overall Journey Completion
                </span>
                <span className="text-xs text-slate-500">
                  {completedGoals} achieved · {inProgressGoals} currently in training · {totalGoals - completedGoals - inProgressGoals} upcoming
                </span>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-slate-900 tabular-nums">
                  {goalProgressPercent}%
                </span>
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden shadow-inner">
              <div
                className="bg-gradient-to-r from-blue-600 to-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${goalProgressPercent}%` }}
              />
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {[
              { id: 'all', label: `All Goals (${goals.length})` },
              { id: 'isometric', label: 'Straight-Arm Holds' },
              { id: 'hspu', label: 'HSPU Pressing' },
              { id: 'tendon', label: 'Tendon Health' },
              { id: 'mobility', label: 'Active Mobility' },
              { id: 'in_progress', label: `In Progress (${inProgressGoals})` },
              { id: 'completed', label: `Completed (${completedGoals})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setGoalCategoryFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  goalCategoryFilter === f.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Goals List */}
          <div className="space-y-3">
            {filteredGoals.map((g) => {
              const isCompleted = g.status === 'completed';
              const isInProgress = g.status === 'in_progress';

              return (
                <div
                  key={g.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group select-none ${
                    isCompleted
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : isInProgress
                      ? 'bg-blue-50/40 border-blue-200 ring-1 ring-blue-500/20'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleGoalStatus(g.id)}
                      className="mt-0.5 text-slate-400 hover:text-blue-600 cursor-pointer shrink-0 transition-colors"
                      title="Click to cycle status (Pending -> In Training -> Achieved)"
                    >
                      {isCompleted ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600" />
                      ) : isInProgress ? (
                        <div className="w-5 h-5 rounded-md border-2 border-blue-600 bg-blue-100 flex items-center justify-center text-blue-700 text-[10px] font-black">
                          ●
                        </div>
                      ) : (
                        <Square className="w-5 h-5 text-slate-300 group-hover:text-slate-400" />
                      )}
                    </button>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-sm font-bold tracking-tight ${
                            isCompleted
                              ? 'text-slate-900 line-through opacity-85'
                              : 'text-slate-900'
                          }`}
                        >
                          {g.title}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-slate-100 text-slate-600">
                          {g.categoryLabel}
                        </span>
                        {g.isCustom && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                            Custom
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>Target: <strong>{g.targetMetric}</strong></span>
                        <span>·</span>
                        <span className="text-slate-500">Timeline: {g.timeline}</span>
                      </div>

                      {g.notes && (
                        <p className="text-[11px] text-slate-500 mt-1 italic">
                          {g.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions & Status */}
                  <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 pl-8 sm:pl-0">
                    {/* Status Badge (Click to toggle) */}
                    <button
                      type="button"
                      onClick={() => toggleGoalStatus(g.id)}
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-transform active:scale-95 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white shadow-2xs hover:bg-emerald-700'
                          : isInProgress
                          ? 'bg-blue-600 text-white shadow-2xs hover:bg-blue-700'
                          : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                      }`}
                      title="Click to advance status"
                    >
                      {isCompleted ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Achieved</span>
                        </>
                      ) : isInProgress ? (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>In Training</span>
                        </>
                      ) : (
                        <span>Upcoming</span>
                      )}
                    </button>

                    {/* Edit Goal Button */}
                    <button
                      type="button"
                      onClick={() => openEditGoalModal(g)}
                      className="p-1.5 text-slate-600 hover:text-blue-600 bg-white hover:bg-blue-50 border border-slate-200 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                      title="Edit this goal"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>

                    {/* Delete Goal Button */}
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(g.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      title="Delete goal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: ADD OR EDIT GOAL
          ============================================================ */}
      {(editingGoal || isAddingGoal) && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in"
          onClick={() => {
            setEditingGoal(null);
            setIsAddingGoal(false);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {isAddingGoal ? 'Add Milestone Goal' : 'Edit Milestone Goal'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingGoal(null);
                  setIsAddingGoal(false);
                }}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Goal Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10s Frog Planche Hold"
                  value={goalFormState.title}
                  onChange={(e) => setGoalFormState((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={goalFormState.category}
                    onChange={(e) => setGoalFormState((prev) => ({ ...prev, category: e.target.value as any }))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer font-medium"
                  >
                    <option value="isometric">Straight-Arm Isometric</option>
                    <option value="hspu">Bent-Arm Pressing (HSPU)</option>
                    <option value="tendon">Tendon & Joint Resilience</option>
                    <option value="mobility">Active Mobility</option>
                    <option value="custom">Custom Goal</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Current Status</label>
                  <select
                    value={goalFormState.status}
                    onChange={(e) => setGoalFormState((prev) => ({ ...prev, status: e.target.value as any }))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer font-medium"
                  >
                    <option value="pending">Upcoming / Not Started</option>
                    <option value="in_progress">In Training (Active)</option>
                    <option value="completed">Achieved / Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Metric *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 8s unbroken hold, zero elbow micro-bend"
                  value={goalFormState.targetMetric}
                  onChange={(e) => setGoalFormState((prev) => ({ ...prev, targetMetric: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Target Timeline</label>
                <input
                  type="text"
                  placeholder="e.g. Level 3 · Month 3–5"
                  value={goalFormState.timeline}
                  onChange={(e) => setGoalFormState((prev) => ({ ...prev, timeline: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes & Biomechanical Focus</label>
                <textarea
                  rows={2}
                  placeholder="Additional cues, prerequisites, or equipment..."
                  value={goalFormState.notes}
                  onChange={(e) => setGoalFormState((prev) => ({ ...prev, notes: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setEditingGoal(null);
                    setIsAddingGoal(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isAddingGoal ? 'Add Goal' : 'Save Goal Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          TAB 3: NEXT STEPS (ACTION PLAN & EDITABLE DIRECTIVES)
          ============================================================ */}
      {activeSubTab === 'next-steps' && (
        <div className="space-y-6">
          {/* Working Zone Banner */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-800 relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                    {currentNextStepsHeader.timelineTag}
                  </span>
                  <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                    {currentNextStepsHeader.protocolBadge}
                  </span>
                  {customNextStepsHeader && (
                    <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">
                      Customized
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {customNextStepsHeader && (
                    <button
                      type="button"
                      onClick={handleResetNextStepsHeader}
                      title="Reset header back to step defaults"
                      className="px-2.5 py-1 text-xs text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700 rounded-lg transition-colors border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Reset Defaults</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openEditNextStepsHeaderModal}
                    title="Edit Next Steps Protocol Header"
                    className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Header</span>
                  </button>
                </div>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
                {currentNextStepsHeader.title}
              </h2>
              <p className="text-slate-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
                {currentNextStepsHeader.description}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-700/80 text-xs">
                <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">
                    {currentNextStepsHeader.metric1Label}
                  </span>
                  <strong className="text-white text-sm">{currentNextStepsHeader.metric1Value}</strong>
                </div>
                <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">
                    {currentNextStepsHeader.metric2Label}
                  </span>
                  <strong className="text-emerald-400 text-sm">{currentNextStepsHeader.metric2Value}</strong>
                </div>
                <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">
                    {currentNextStepsHeader.metric3Label}
                  </span>
                  <strong className="text-white text-sm">{currentNextStepsHeader.metric3Value}</strong>
                </div>
                <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">
                    {currentNextStepsHeader.metric4Label}
                  </span>
                  <strong className="text-blue-400 text-sm">{currentNextStepsHeader.metric4Value}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Actionable Next Steps Breakdown */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <Compass className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                    Tactical Action Plan: What To Do In Every Session
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Execute these primary directives to safely bridge the gap to your next progression milestone. Click Edit on any card to tailor instructions.
                </p>
              </div>

              <button
                type="button"
                onClick={handleResetDirectives}
                title="Reset directives back to defaults"
                className="p-2 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer border border-slate-200 self-start sm:self-auto"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {directives.map((d) => (
                <div
                  key={d.id}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2 relative group hover:border-slate-300 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {d.id}
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{d.title}</h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditDirectiveModal(d)}
                      className="p-1.5 text-slate-500 hover:text-blue-600 bg-white hover:bg-blue-50 border border-slate-200 rounded-lg transition-colors cursor-pointer text-xs font-semibold flex items-center gap-1"
                      title="Edit this tactical action step"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed pl-8">
                    {d.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Troubleshooting Diagnostic Matrix */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-3 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Biomechanical Troubleshooting Matrix:</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-1">
                  <span className="font-bold text-amber-950 block">If Hips Are Dropping Below Shoulders</span>
                  <p className="text-amber-800 leading-relaxed">
                    You have not leaned far enough forward to shift your center of mass over your wrist line. Lean 2 cm further and actively dome the upper back.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-1">
                  <span className="font-bold text-amber-950 block">If Elbows Keep Micro-Bending</span>
                  <p className="text-amber-800 leading-relaxed">
                    Bending shifts load from skeletal alignment directly into your distal biceps tendon. Back off 5% of lean depth and lock elbows 100% straight before lifting feet.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-1">
                  <span className="font-bold text-amber-950 block">If Wrists Feel Overcompressed</span>
                  <p className="text-amber-800 leading-relaxed">
                    Turn hands outward 30–45 degrees on the floor or switch to medium parallettes. Parallettes maintain a neutral wrist joint without hyperextension.
                  </p>
                </div>
              </div>
            </div>

            {/* Tactical Shortcuts */}
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 font-medium">
                Ready to train? Launch your active session with integrated rest timers and audio cues.
              </div>

              <div className="flex items-center gap-2">
                {onStartSession && (
                  <button
                    type="button"
                    onClick={onStartSession}
                    className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Launch Live Session</span>
                  </button>
                )}
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('calculator')}
                    className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer border border-slate-200"
                  >
                    <span>RPE Calculator</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: EDIT DIRECTIVE
          ============================================================ */}
      {editingDirective && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in"
          onClick={() => setEditingDirective(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Edit Action Directive #{editingDirective.id}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingDirective(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDirective} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Directive Title *</label>
                <input
                  type="text"
                  required
                  value={directiveFormState.title}
                  onChange={(e) => setDirectiveFormState((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Directive Instructions *</label>
                <textarea
                  rows={4}
                  required
                  value={directiveFormState.description}
                  onChange={(e) => setDirectiveFormState((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingDirective(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Directive</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL: EDIT NEXT STEPS HEADER BANNER
          ============================================================ */}
      {isEditingNextStepsHeader && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in"
          onClick={() => setIsEditingNextStepsHeader(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Edit Next Steps Protocol Header
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Customize the working zone timeline tags, title, description, and key performance metrics.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingNextStepsHeader(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNextStepsHeader} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Timeline Tag *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Immediate Focus (Next 2–4 Weeks)"
                    value={nextStepsHeaderForm.timelineTag}
                    onChange={(e) =>
                      setNextStepsHeaderForm((prev) => ({ ...prev, timelineTag: e.target.value }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Protocol Badge *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Step 3 Protocol"
                    value={nextStepsHeaderForm.protocolBadge}
                    onChange={(e) =>
                      setNextStepsHeaderForm((prev) => ({ ...prev, protocolBadge: e.target.value }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Protocol Header Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Frog Planche with Raised Legs Graduation Protocol"
                  value={nextStepsHeaderForm.title}
                  onChange={(e) =>
                    setNextStepsHeaderForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Strategic Description *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Biomechanical working zone objectives, straight-arm goals, connective tissue cues..."
                  value={nextStepsHeaderForm.description}
                  onChange={(e) =>
                    setNextStepsHeaderForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                />
              </div>

              {/* 4 Metric Cards */}
              <div className="pt-3 border-t border-slate-100">
                <span className="block font-bold text-slate-800 mb-2">Key Metric Cards (4 Slots)</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Metric 1 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Metric 1</span>
                    <input
                      type="text"
                      placeholder="Label (e.g. Current Working Sets)"
                      value={nextStepsHeaderForm.metric1Label}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric1Label: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. 4–5s Holds)"
                      value={nextStepsHeaderForm.metric1Value}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric1Value: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                    />
                  </div>

                  {/* Metric 2 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Metric 2</span>
                    <input
                      type="text"
                      placeholder="Label (e.g. Target Graduation)"
                      value={nextStepsHeaderForm.metric2Label}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric2Label: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. 8s Unbroken)"
                      value={nextStepsHeaderForm.metric2Value}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric2Value: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                    />
                  </div>

                  {/* Metric 3 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Metric 3</span>
                    <input
                      type="text"
                      placeholder="Label (e.g. Neural Rest)"
                      value={nextStepsHeaderForm.metric3Label}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric3Label: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. 180s (3 Min))"
                      value={nextStepsHeaderForm.metric3Value}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric3Value: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                    />
                  </div>

                  {/* Metric 4 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Metric 4</span>
                    <input
                      type="text"
                      placeholder="Label (e.g. Active Roadmap Step)"
                      value={nextStepsHeaderForm.metric4Label}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric4Label: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. Step 3)"
                      value={nextStepsHeaderForm.metric4Value}
                      onChange={(e) =>
                        setNextStepsHeaderForm((prev) => ({ ...prev, metric4Value: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResetNextStepsHeader}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Step Defaults</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingNextStepsHeader(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Header Changes</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
