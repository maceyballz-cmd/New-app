import { PROGRESSION_ROADMAP, ProgressionStep, DEFAULT_ROADMAP_PATH_TITLE } from './programData';

export interface SkillLadder {
  id: string;
  name: string;
  steps: ProgressionStep[];
  activeStepId: number;
  regressionStepId?: number | null;
  attemptStepId?: number | null;
  currentTitle?: string;
  isPrimary?: boolean;
}

export interface RoadmapGoal {
  id: string;
  category: 'isometric' | 'hspu' | 'tendon' | 'mobility' | 'custom';
  categoryLabel: string;
  title: string;
  targetMetric: string;
  timeline: string;
  status: 'pending' | 'in_progress' | 'completed';
  notes?: string;
  isCustom?: boolean;
  completedDate?: string;
}

export interface NextStepDirective {
  id: number;
  title: string;
  description: string;
}

export interface NextStepsHeaderData {
  timelineTag: string;
  protocolBadge: string;
  title: string;
  description: string;
  metric1Label: string;
  metric1Value: string;
  metric2Label: string;
  metric2Value: string;
  metric3Label: string;
  metric3Value: string;
  metric4Label: string;
  metric4Value: string;
  isCustomized?: boolean;
}

export const DEFAULT_ROADMAP_GOALS: RoadmapGoal[] = [
  // 1. Straight-Arm Isometric Holds
  {
    id: 'goal-tuck-15s',
    category: 'isometric',
    categoryLabel: 'Straight-Arm Isometric',
    title: '15s Flat Tuck Planche Hold',
    targetMetric: '15s hold, 100% elbow lockout',
    timeline: 'Foundation (Month 1–2)',
    status: 'completed',
    notes: 'Established solid scapular protraction and posterior pelvic tilt.',
  },
  {
    id: 'goal-adv-tuck-10s',
    category: 'isometric',
    categoryLabel: 'Straight-Arm Isometric',
    title: '10s Advanced Tuck Planche',
    targetMetric: '10–12s hold, 90° hip angle, flat back',
    timeline: 'Level 2 (Month 2–4)',
    status: 'completed',
    notes: 'Back parallel to ground without sag.',
  },
  {
    id: 'goal-frog-8s',
    category: 'isometric',
    categoryLabel: 'Straight-Arm Isometric',
    title: '8s Frog Planche with Raised Legs',
    targetMetric: '8s continuous hold, arms decoupled from knees',
    timeline: 'Level 3 · Current Target',
    status: 'in_progress',
    notes: 'Primary working step. Currently training at 4–5s submax working sets.',
  },
  {
    id: 'goal-piked-straddle-6s',
    category: 'isometric',
    categoryLabel: 'Straight-Arm Isometric',
    title: '6s Piked Straddle Planche Hold',
    targetMetric: '6s hold, wide straddle, locked elbows',
    timeline: 'Level 4 (Month 5–7)',
    status: 'pending',
    notes: 'Wide leg abduction shortens the forward torque lever arm.',
  },
  {
    id: 'goal-band-straddle-8s',
    category: 'isometric',
    categoryLabel: 'Straight-Arm Isometric',
    title: '8s Band-Assisted Flat Straddle Planche',
    targetMetric: '8s hold with 10–15mm light band across hips',
    timeline: 'Level 5 (Month 7–9)',
    status: 'pending',
    notes: 'Allows true horizontal neural alignment with 5–8 kg reduction.',
  },
  {
    id: 'goal-full-straddle-5s',
    category: 'isometric',
    categoryLabel: 'Straight-Arm Isometric',
    title: '5s Full Unassisted Straddle Planche',
    targetMetric: '5+ seconds unbroken clean horizontal hold',
    timeline: 'Mastery Achievement (Month 9–12)',
    status: 'pending',
    notes: 'Hips, shoulders, and heels dead level on the horizontal plane.',
  },

  // 2. HSPU & Dynamic Pressing
  {
    id: 'goal-pseudo-15r',
    category: 'hspu',
    categoryLabel: 'Bent-Arm Pressing (HSPU)',
    title: '15 Full-Range Pseudo Planche Push-Ups',
    targetMetric: '15 reps with hands at hip line, forward lean held',
    timeline: 'Strength Base (Month 1–3)',
    status: 'completed',
    notes: 'Chest touches ground, elbows stay tucked at 45° angle.',
  },
  {
    id: 'goal-elevated-pike-8r',
    category: 'hspu',
    categoryLabel: 'Bent-Arm Pressing (HSPU)',
    title: '8 Elevated Box Deficit Pike Push-Ups',
    targetMetric: '8 reps with feet on 20-inch box, head below hands',
    timeline: 'Intermediate Overhead (Month 3–5)',
    status: 'in_progress',
    notes: 'Simulates 80% bodyweight vertical overhead pressing power.',
  },
  {
    id: 'goal-wall-hspu-5r',
    category: 'hspu',
    categoryLabel: 'Bent-Arm Pressing (HSPU)',
    title: '5 Strict Chest-to-Wall Handstand Push-Ups',
    targetMetric: '5 strict reps with head touching floor cleanly',
    timeline: 'Advanced Overhead (Month 5–8)',
    status: 'pending',
    notes: 'Zero arching or spinal hyperextension; hollow body form.',
  },
  {
    id: 'goal-freestanding-hspu-1r',
    category: 'hspu',
    categoryLabel: 'Bent-Arm Pressing (HSPU)',
    title: '1 Clean Freestanding Handstand Push-Up',
    targetMetric: '1 full ROM rep without wall assistance',
    timeline: 'Mastery (Month 8–12)',
    status: 'pending',
    notes: 'Combines inverted vestibular balance with peak shoulder power.',
  },

  // 3. Tendon & Joint Conditioning
  {
    id: 'goal-knuckle-lifts-12r',
    category: 'tendon',
    categoryLabel: 'Tendon & Joint Resilience',
    title: '12 Bodyweight First-Knuckle Palm Lifts',
    targetMetric: '12 full lifts in quadruped with shoulders forward',
    timeline: 'Injury Prevention',
    status: 'completed',
    notes: 'Strengthens finger flexor retinaculum against wrist hyperextension.',
  },
  {
    id: 'goal-planche-lean-45deg',
    category: 'tendon',
    categoryLabel: 'Tendon & Joint Resilience',
    title: '45° Forward Planche Lean without Wrist Discomfort',
    targetMetric: '15s hold at 45° angle with taped floor mark',
    timeline: 'Structural Loading',
    status: 'in_progress',
    notes: 'Progressive centimeters of forward lean overloaded consistently.',
  },
  {
    id: 'goal-infraspinatus-rotations',
    category: 'tendon',
    categoryLabel: 'Tendon & Joint Resilience',
    title: 'DB Towel-Roll Infraspinatus Rotations (5kg × 10 reps)',
    targetMetric: '5kg dumbbell, towel glued against ribs',
    timeline: 'Rotator Cuff Health',
    status: 'in_progress',
    notes: 'Reinforces subscapularis and posterior cuff against impingement.',
  },
  {
    id: 'goal-german-hang-30s',
    category: 'tendon',
    categoryLabel: 'Tendon & Joint Resilience',
    title: '30s German Hang for Distal Biceps Tendon',
    targetMetric: '30s passive hanging shoulder extension stretch',
    timeline: 'Connective Tissue Health',
    status: 'pending',
    notes: 'Prevents acute strain on long head of biceps brachii.',
  },

  // 4. Active Mobility & Compression
  {
    id: 'goal-pancake-chest-floor',
    category: 'mobility',
    categoryLabel: 'Active Mobility & Compression',
    title: 'Middle Split Straddle Pancake (Chest to Floor)',
    targetMetric: 'Flat chest contact in seated straddle',
    timeline: 'Lever Arm Reduction',
    status: 'pending',
    notes: 'A wider straddle shortens torque by up to 25%, making the hold easier.',
  },
  {
    id: 'goal-shoulder-flexion-180',
    category: 'mobility',
    categoryLabel: 'Active Mobility & Compression',
    title: '180° Full Overhead Shoulder Flexion (Dead Hang)',
    targetMetric: 'Full passive lat & pec minor length',
    timeline: 'Overhead Alignment',
    status: 'completed',
    notes: 'Ensures stackable joint alignment for HSPU lockouts.',
  },
];

export const DEFAULT_NEXT_STEP_DIRECTIVES: NextStepDirective[] = [
  {
    id: 1,
    title: 'Strict Submaximal TUT Accumulation',
    description:
      'Never test max holds during your 50–60% submax sessions. Perform 4–5 sets of exactly 4–5 seconds of Frog Planche with raised legs, stopping with 2–3 seconds in reserve. This allows high weekly frequency without tendon micro-tears.',
  },
  {
    id: 2,
    title: 'Measurable Forward Lean Overload',
    description:
      'On Planche Leans and Dumbbell Leans, align your toes against a tile line or floor tape mark. Every 2 weeks, advance your forward lean by exactly 1 cm. Progressive overload in calisthenics is measured in forward centimeters, not guessed.',
  },
  {
    id: 3,
    title: 'Mandatory Rotator Cuff & Wrist Flossing',
    description:
      'Always execute the Phase 1 warm-up protocol: Infraspinatus towel-roll rotations, first-knuckle palm lifts, and straight-arm band protraction. These 5 minutes fortify your distal biceps tendon and eliminate anterior shoulder pinching.',
  },
  {
    id: 4,
    title: 'Graduation Test Day Every 3–4 Weeks',
    description:
      'Switch the protocol on the Dashboard to "100% Max Intensity" once every 3–4 weeks. Test an unbroken maximum hold. Once you register 8 continuous seconds with zero elbow micro-bend, graduate to Step 4 (Piked Straddle Planche).',
  },
];

export const STORAGE_GOALS_KEY = 'planche_roadmap_goals_v3';
export const STORAGE_CURRENT_STEP_KEY = 'planche_roadmap_active_step_v3';
export const STORAGE_STEPS_KEY = 'planche_roadmap_steps_v3';
export const STORAGE_DIRECTIVES_KEY = 'planche_roadmap_directives_v3';
export const STORAGE_NEXT_STEPS_HEADER_KEY = 'planche_roadmap_next_steps_header_v3';
export const STORAGE_SKILL_LADDERS_KEY = 'planche_roadmap_skill_ladders_v1';
export const STORAGE_ACTIVE_SKILL_ID_KEY = 'planche_roadmap_active_skill_id_v1';
export const DEFAULT_PRIMARY_SKILL_ID = 'skill-planche';

export const getDefaultNextStepsHeader = (
  stepNum: number,
  stepName?: string,
  stepDesc?: string
): NextStepsHeaderData => ({
  timelineTag: 'Immediate Focus (Next 2–4 Weeks)',
  protocolBadge: `Step ${stepNum} Protocol`,
  title: `${stepName || 'Frog Planche with Raised Legs'} Graduation Protocol`,
  description:
    stepDesc ||
    'You are currently in the submaximal working zone. Your straight-arm goal is to build neurological motor recruitment while completely decoupling the legs from the triceps without connective tissue inflammation.',
  metric1Label: 'Current Working Sets',
  metric1Value: '4–5s Holds',
  metric2Label: 'Target Graduation',
  metric2Value: '8s Unbroken',
  metric3Label: 'Neural Rest',
  metric3Value: '180s (3 Min)',
  metric4Label: 'Active Roadmap Step',
  metric4Value: `Step ${stepNum}`,
  isCustomized: false,
});

function emitRoadmapDataUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('planche_roadmap_data_updated'));
  }
}

export function getStoredRoadmapSteps(): ProgressionStep[] {
  if (typeof window === 'undefined') return PROGRESSION_ROADMAP;
  try {
    const saved = localStorage.getItem(STORAGE_STEPS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return PROGRESSION_ROADMAP;
}

export function saveStoredRoadmapSteps(steps: ProgressionStep[], emitEvent: boolean = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_STEPS_KEY, JSON.stringify(steps));
    if (emitEvent) emitRoadmapDataUpdated();
  } catch {
    // ignore
  }
}

export function getStoredActiveStepId(fallback: number = 3): number {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = localStorage.getItem(STORAGE_CURRENT_STEP_KEY);
    if (saved) {
      const num = parseInt(saved, 10);
      if (!Number.isNaN(num) && num >= 1) return num;
    }
  } catch {
    // ignore
  }
  return fallback;
}

export function saveStoredActiveStepId(stepId: number, emitEvent: boolean = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_CURRENT_STEP_KEY, String(stepId));
    if (emitEvent) emitRoadmapDataUpdated();
  } catch {
    // ignore
  }
}

export function getStoredRoadmapGoals(): RoadmapGoal[] {
  if (typeof window === 'undefined') return DEFAULT_ROADMAP_GOALS;
  try {
    const saved = localStorage.getItem(STORAGE_GOALS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ROADMAP_GOALS;
}

export function saveStoredRoadmapGoals(goals: RoadmapGoal[], emitEvent: boolean = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_GOALS_KEY, JSON.stringify(goals));
    if (emitEvent) emitRoadmapDataUpdated();
  } catch {
    // ignore
  }
}

export function getStoredNextStepDirectives(): NextStepDirective[] {
  if (typeof window === 'undefined') return DEFAULT_NEXT_STEP_DIRECTIVES;
  try {
    const saved = localStorage.getItem(STORAGE_DIRECTIVES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_NEXT_STEP_DIRECTIVES;
}

export function saveStoredNextStepDirectives(
  directives: NextStepDirective[],
  emitEvent: boolean = true
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_DIRECTIVES_KEY, JSON.stringify(directives));
    if (emitEvent) emitRoadmapDataUpdated();
  } catch {
    // ignore
  }
}

export function getStoredNextStepsHeader(): NextStepsHeaderData | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = localStorage.getItem(STORAGE_NEXT_STEPS_HEADER_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed as NextStepsHeaderData;
    }
  } catch {
    // ignore
  }
  return null;
}

export function saveStoredNextStepsHeader(
  header: NextStepsHeaderData | null,
  emitEvent: boolean = true
): void {
  if (typeof window === 'undefined') return;
  try {
    if (header) {
      localStorage.setItem(STORAGE_NEXT_STEPS_HEADER_KEY, JSON.stringify(header));
    } else {
      localStorage.removeItem(STORAGE_NEXT_STEPS_HEADER_KEY);
    }
    if (emitEvent) emitRoadmapDataUpdated();
  } catch {
    // ignore
  }
}

export function getDefaultSkillLadders(): SkillLadder[] {
  return [
    {
      id: DEFAULT_PRIMARY_SKILL_ID,
      name: 'Straddle Planche',
      steps: getStoredRoadmapSteps(),
      activeStepId: getStoredActiveStepId(3),
      regressionStepId: null,
      attemptStepId: null,
      currentTitle: DEFAULT_ROADMAP_PATH_TITLE,
      isPrimary: true,
    },
  ];
}

export function getStoredSkillLadders(): SkillLadder[] {
  if (typeof window === 'undefined') return getDefaultSkillLadders();
  try {
    const saved = localStorage.getItem(STORAGE_SKILL_LADDERS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed
          .filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string')
          .map((item) => ({
            ...item,
            steps: Array.isArray(item.steps) && item.steps.length > 0 ? item.steps : PROGRESSION_ROADMAP,
            activeStepId:
              typeof item.activeStepId === 'number' && item.activeStepId >= 1 ? item.activeStepId : 1,
            regressionStepId:
              typeof item.regressionStepId === 'number' ? item.regressionStepId : null,
            attemptStepId:
              typeof item.attemptStepId === 'number' ? item.attemptStepId : null,
            currentTitle:
              typeof item.currentTitle === 'string' && item.currentTitle.trim()
                ? item.currentTitle
                : `Current ${item.name} Progression`,
          })) as SkillLadder[];
        if (sanitized.length > 0) return sanitized;
      }
    }
  } catch {
    // ignore
  }
  return getDefaultSkillLadders();
}

export function saveStoredSkillLadders(ladders: SkillLadder[], emitEvent: boolean = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_SKILL_LADDERS_KEY, JSON.stringify(ladders));
    if (emitEvent) emitRoadmapDataUpdated();
  } catch {
    // ignore
  }
}

export function getStoredActiveSkillId(fallbackId: string = DEFAULT_PRIMARY_SKILL_ID): string {
  if (typeof window === 'undefined') return fallbackId;
  try {
    const saved = localStorage.getItem(STORAGE_ACTIVE_SKILL_ID_KEY);
    if (saved && saved.trim()) return saved;
  } catch {
    // ignore
  }
  return fallbackId;
}

export function saveStoredActiveSkillId(skillId: string, emitEvent: boolean = true): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_ACTIVE_SKILL_ID_KEY, skillId);
    if (emitEvent) emitRoadmapDataUpdated();
  } catch {
    // ignore
  }
}

