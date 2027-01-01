import React, { useState } from 'react';
import { Plus, Trash2, Check, Pencil, X, RotateCcw } from 'lucide-react';
import {
  DEFAULT_DAILY_GOALS,
  DailyGoal,
  GoalEvaluation,
  GoalMetricKey,
} from '../../data/dailyCheckInTypes';

interface DailyGoalsManagerProps {
  goals: DailyGoal[];
  evaluations: GoalEvaluation[];
  onSaveGoal: (goal: DailyGoal) => void;
  onDeleteGoal: (goalId: string) => void;
  onResetDefaults: () => void;
}

const METRIC_LABELS: Record<GoalMetricKey, string> = {
  steps: 'Steps',
  calories: 'Calories',
  protein: 'Protein',
  water: 'Water',
  sleep: 'Sleep',
  workout: 'Workout',
  custom: 'Custom',
};

export const DailyGoalsManager: React.FC<DailyGoalsManagerProps> = ({
  goals,
  evaluations,
  onSaveGoal,
  onDeleteGoal,
  onResetDefaults,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editTarget, setEditTarget] = useState<string>('');
  const [editUnit, setEditUnit] = useState<string>('');

  const [newTitle, setNewTitle] = useState<string>('');
  const [newKind, setNewKind] = useState<'number' | 'boolean'>('number');
  const [newTarget, setNewTarget] = useState<string>('1');
  const [newUnit, setNewUnit] = useState<string>('');

  const evalById = new Map(evaluations.map((e) => [e.goal.id, e]));

  const startEdit = (goal: DailyGoal) => {
    setEditingId(goal.id);
    setEditTitle(goal.title);
    setEditTarget(String(goal.target));
    setEditUnit(goal.unit);
  };

  const commitEdit = (goal: DailyGoal) => {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) return;
    const parsedTarget = Number(editTarget);
    const target =
      goal.kind === 'boolean'
        ? 1
        : Number.isFinite(parsedTarget) && parsedTarget > 0
        ? Math.min(parsedTarget, 1000000)
        : goal.target;
    onSaveGoal({
      ...goal,
      title: trimmedTitle.slice(0, 120),
      target,
      unit: editUnit.trim().slice(0, 24),
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const parsedTarget = Number(newTarget);
    const target =
      newKind === 'boolean'
        ? 1
        : Number.isFinite(parsedTarget) && parsedTarget > 0
        ? Math.min(parsedTarget, 1000000)
        : 1;
    const now = new Date().toISOString();
    const newGoal: DailyGoal = {
      id: `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed.slice(0, 120),
      target,
      unit: newKind === 'boolean' ? 'done' : newUnit.trim().slice(0, 24),
      metric: 'custom',
      kind: newKind,
      order: goals.length > 0 ? Math.max(...goals.map((g) => g.order)) + 1 : 0,
      createdAt: now,
      updatedAt: now,
    };
    onSaveGoal(newGoal);
    setNewTitle('');
    setNewTarget('1');
    setNewUnit('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">Daily Goals</h3>
          <p className="text-xs text-slate-400">
            Adjust targets, add custom habits, or remove goals.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
          title={`Restore ${DEFAULT_DAILY_GOALS.length} default goals`}
        >
          <RotateCcw className="w-3 h-3" />
          <span>Defaults</span>
        </button>
      </div>

      {/* Existing Goals */}
      <div className="space-y-2">
        {goals.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">
            No goals configured yet. Add one below or restore defaults.
          </div>
        ) : (
          goals
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((goal) => {
              const ev = evalById.get(goal.id);
              const isEditing = editingId === goal.id;

              return (
                <div
                  key={goal.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5"
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={editTitle}
                        maxLength={120}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                        placeholder="Goal title"
                      />
                      {goal.kind === 'number' && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0.1"
                            step="any"
                            value={editTarget}
                            onChange={(e) => setEditTarget(e.target.value)}
                            className="h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 tabular-nums focus:outline-none focus:border-blue-500"
                            placeholder="Target"
                          />
                          <input
                            type="text"
                            maxLength={24}
                            value={editUnit}
                            onChange={(e) => setEditUnit(e.target.value)}
                            className="h-9 px-3 rounded-lg bg-slate-950 border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                            placeholder="Unit (e.g. g, L, steps)"
                          />
                        </div>
                      )}
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => commitEdit(goal)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-100 truncate">
                              {goal.title}
                            </span>
                            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                              {METRIC_LABELS[goal.metric]}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                            Target:{' '}
                            {goal.kind === 'boolean'
                              ? 'Complete'
                              : `${goal.target.toLocaleString()} ${goal.unit}`}
                            {ev && (
                              <span className="ml-2 text-slate-500">
                                · Today: {ev.completed ? 'Done' : ev.current !== null ? `${ev.current.toLocaleString()} ${goal.unit}` : 'Not logged'}
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(goal)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label={`Edit ${goal.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteGoal(goal.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label={`Remove ${goal.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {ev && (
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              ev.completed ? 'bg-emerald-500' : 'bg-blue-500'
                            }`}
                            style={{ width: `${ev.percent}%` }}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
        )}
      </div>

      {/* Add Custom Goal */}
      <form
        onSubmit={handleAdd}
        className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
      >
        <div className="text-xs font-bold text-slate-200">Add Custom Goal</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            maxLength={120}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. 10 min wrist mobility"
            className="h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
          />
          <div className="grid grid-cols-2 gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setNewKind('number')}
              className={`rounded-md text-xs font-semibold cursor-pointer ${
                newKind === 'number'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Numeric target
            </button>
            <button
              type="button"
              onClick={() => setNewKind('boolean')}
              className={`rounded-md text-xs font-semibold cursor-pointer ${
                newKind === 'boolean'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Check-off habit
            </button>
          </div>
        </div>

        {newKind === 'number' && (
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              inputMode="decimal"
              min="0.1"
              step="any"
              value={newTarget}
              onChange={(e) => setNewTarget(e.target.value)}
              placeholder="Target"
              className="h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 tabular-nums placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              maxLength={24}
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="Unit (min, g, L, reps)"
              className="h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Goal</span>
          </button>
        </div>
      </form>
    </div>
  );
};
