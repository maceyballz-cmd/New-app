import React, { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import {
  CheckInMood,
  DailyCheckInEntry,
  MOOD_OPTIONS,
  PAIN_LOCATIONS,
  PainLocation,
  formatDisplayDate,
  toNullableNumber,
} from '../../data/dailyCheckInTypes';

interface DailyCheckInFormProps {
  entry: DailyCheckInEntry;
  onSave: (updated: DailyCheckInEntry) => void;
  onCancel?: () => void;
  compact?: boolean;
}

const SCALE_1_10 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SCALE_0_10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const DailyCheckInForm: React.FC<DailyCheckInFormProps> = ({
  entry,
  onSave,
  onCancel,
  compact = false,
}) => {
  const [mood, setMood] = useState<CheckInMood | null>(entry.mood);
  const [energy, setEnergy] = useState<number | null>(entry.energy);
  const [sleepQuality, setSleepQuality] = useState<number | null>(entry.sleepQuality);
  const [hoursSlept, setHoursSlept] = useState<string>(
    entry.hoursSlept !== null ? String(entry.hoursSlept) : ''
  );
  const [muscleSoreness, setMuscleSoreness] = useState<number | null>(entry.muscleSoreness);
  const [jointPain, setJointPain] = useState<number | null>(entry.jointPain);
  const [painLocations, setPainLocations] = useState<PainLocation[]>(entry.painLocations);
  const [motivation, setMotivation] = useState<number | null>(entry.motivation);
  const [steps, setSteps] = useState<string>(
    entry.steps !== null ? String(entry.steps) : ''
  );
  const [calories, setCalories] = useState<string>(
    entry.calories !== null ? String(entry.calories) : ''
  );
  const [protein, setProtein] = useState<string>(
    entry.protein !== null ? String(entry.protein) : ''
  );
  const [waterLiters, setWaterLiters] = useState<string>(
    entry.waterLiters !== null ? String(entry.waterLiters) : ''
  );
  const [notes, setNotes] = useState<string>(entry.notes);

  useEffect(() => {
    setMood(entry.mood);
    setEnergy(entry.energy);
    setSleepQuality(entry.sleepQuality);
    setHoursSlept(entry.hoursSlept !== null ? String(entry.hoursSlept) : '');
    setMuscleSoreness(entry.muscleSoreness);
    setJointPain(entry.jointPain);
    setPainLocations(entry.painLocations);
    setMotivation(entry.motivation);
    setSteps(entry.steps !== null ? String(entry.steps) : '');
    setCalories(entry.calories !== null ? String(entry.calories) : '');
    setProtein(entry.protein !== null ? String(entry.protein) : '');
    setWaterLiters(entry.waterLiters !== null ? String(entry.waterLiters) : '');
    setNotes(entry.notes);
  }, [entry]);

  const togglePainLocation = (loc: PainLocation) => {
    setPainLocations((prev) =>
      prev.includes(loc) ? prev.filter((p) => p !== loc) : [...prev, loc]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const updated: DailyCheckInEntry = {
      ...entry,
      mood,
      energy,
      sleepQuality,
      hoursSlept: toNullableNumber(hoursSlept),
      muscleSoreness,
      jointPain,
      painLocations: jointPain === 0 ? [] : painLocations,
      motivation,
      steps: toNullableNumber(steps),
      calories: toNullableNumber(calories),
      protein: toNullableNumber(protein),
      waterLiters: toNullableNumber(waterLiters),
      notes: notes.slice(0, 2000),
      completedAt: entry.completedAt || now,
      updatedAt: now,
    };
    onSave(updated);
  };

  const renderNumberStrip = (
    label: string,
    values: number[],
    selected: number | null,
    onSelect: (v: number | null) => void,
    hint: string,
    tone: 'blue' | 'amber' | 'rose' = 'blue'
  ) => {
    const activeCls =
      tone === 'rose'
        ? 'bg-rose-600 text-white border-rose-500'
        : tone === 'amber'
        ? 'bg-amber-500 text-slate-950 border-amber-400'
        : 'bg-blue-600 text-white border-blue-500';

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="text-xs font-semibold text-slate-200">{label}</label>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {selected !== null ? `${selected}/${values[values.length - 1]}` : hint}
          </span>
        </div>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
          {values.map((val) => {
            const isSelected = selected === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => onSelect(isSelected ? null : val)}
                className={`h-9 rounded-lg border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                  isSelected
                    ? activeCls
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit} className={compact ? 'space-y-4' : 'space-y-5'}>
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <h3 className="text-base font-bold text-slate-100">Daily Check-In</h3>
          <p className="text-xs text-slate-400">{formatDisplayDate(entry.date)}</p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close check-in form"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* How do you feel today? */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-200 block">
          How do you feel today?
        </label>
        <div className="grid grid-cols-4 gap-2">
          {MOOD_OPTIONS.map((option) => {
            const isSelected = mood === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setMood(isSelected ? null : option)}
                className={`h-10 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {/* Energy & Motivation */}
      {renderNumberStrip('Energy level (1–10)', SCALE_1_10, energy, setEnergy, 'Tap to rate')}
      {renderNumberStrip('Motivation to train (1–10)', SCALE_1_10, motivation, setMotivation, 'Tap to rate')}

      {/* Sleep quality & Hours slept */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div className="sm:col-span-2">
          {renderNumberStrip('Sleep quality (1–10)', SCALE_1_10, sleepQuality, setSleepQuality, 'Tap to rate')}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="checkin-hours-slept" className="text-xs font-semibold text-slate-200 block">
            Hours slept
          </label>
          <input
            id="checkin-hours-slept"
            type="number"
            inputMode="decimal"
            min="0"
            max="24"
            step="0.1"
            placeholder="e.g. 7.5"
            value={hoursSlept}
            onChange={(e) => setHoursSlept(e.target.value)}
            className="w-full h-9 px-3 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 tabular-nums focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Muscle soreness & Joint pain */}
      {renderNumberStrip('Muscle soreness (0–10)', SCALE_0_10, muscleSoreness, setMuscleSoreness, '0 = none', 'amber')}
      {renderNumberStrip('Joint pain (0–10)', SCALE_0_10, jointPain, setJointPain, '0 = none', 'rose')}

      {/* Where is the pain? */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-200 block">
          Where is the pain? <span className="text-slate-500 font-normal">(optional)</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PAIN_LOCATIONS.map((loc) => {
            const active = painLocations.includes(loc);
            return (
              <button
                key={loc}
                type="button"
                onClick={() => togglePainLocation(loc)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-rose-600/20 text-rose-200 border-rose-500'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {loc}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily targets / manual numbers */}
      <div className="pt-3 border-t border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">
            Today&apos;s Metrics
          </span>
          <span className="text-[11px] text-slate-500">Leave blank if unavailable</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="space-y-1">
            <label htmlFor="checkin-steps" className="text-[11px] text-slate-400 block">
              Steps
            </label>
            <input
              id="checkin-steps"
              type="number"
              inputMode="numeric"
              min="0"
              max="250000"
              step="1"
              placeholder="—"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 tabular-nums focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="checkin-calories" className="text-[11px] text-slate-400 block">
              Calories (kcal)
            </label>
            <input
              id="checkin-calories"
              type="number"
              inputMode="numeric"
              min="0"
              max="25000"
              step="1"
              placeholder="—"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 tabular-nums focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="checkin-protein" className="text-[11px] text-slate-400 block">
              Protein (g)
            </label>
            <input
              id="checkin-protein"
              type="number"
              inputMode="decimal"
              min="0"
              max="1000"
              step="1"
              placeholder="—"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 tabular-nums focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="checkin-water" className="text-[11px] text-slate-400 block">
              Water (L)
            </label>
            <input
              id="checkin-water"
              type="number"
              inputMode="decimal"
              min="0"
              max="30"
              step="0.1"
              placeholder="—"
              value={waterLiters}
              onChange={(e) => setWaterLiters(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 tabular-nums focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Optional notes */}
      <div className="space-y-1.5">
        <label htmlFor="checkin-notes" className="text-xs font-semibold text-slate-200 block">
          Notes <span className="text-slate-500 font-normal">(optional)</span>
        </label>
        <textarea
          id="checkin-notes"
          rows={2}
          maxLength={2000}
          placeholder="Short note on sleep, joints, or readiness..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 resize-none"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{entry.completedAt ? 'Save Changes' : 'Save Check-In'}</span>
        </button>
      </div>
    </form>
  );
};
