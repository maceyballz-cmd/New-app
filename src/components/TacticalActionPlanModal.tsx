import React, { useEffect, useState } from 'react';
import { Compass, X } from 'lucide-react';
import {
  NextStepDirective,
  getStoredNextStepDirectives,
} from '../data/roadmapData';

interface TacticalActionPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TacticalActionPlanModal: React.FC<TacticalActionPlanModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [directives, setDirectives] = useState<NextStepDirective[]>(() =>
    getStoredNextStepDirectives()
  );

  useEffect(() => {
    const syncDirectives = () => {
      setDirectives(getStoredNextStepDirectives());
    };
    window.addEventListener('planche_roadmap_data_updated', syncDirectives);
    if (isOpen) {
      syncDirectives();
    }
    return () => {
      window.removeEventListener('planche_roadmap_data_updated', syncDirectives);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tactical-action-plan-modal-title"
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border-2 border-blue-200/90 overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 sm:px-6 border-b border-blue-100 bg-gradient-to-r from-blue-50/90 via-white to-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="tactical-action-plan-modal-title"
                className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight"
              >
                Tactical Action Plan
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">
                Every-Session Directives · View Only
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Tactical Action Plan"
            title="Close"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View-Only 4 Steps Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-3.5">
          {directives.map((step, index) => (
            <div
              key={step.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                  {index + 1}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                  {step.title}
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-9.5">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
