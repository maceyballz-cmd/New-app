import React, { useEffect } from 'react';
import { Trophy, X } from 'lucide-react';
import { PersonalRecordsView } from './PersonalRecordsView';

interface PersonalRecordsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PersonalRecordsModal: React.FC<PersonalRecordsModalProps> = ({
  isOpen,
  onClose,
}) => {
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
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="personal-records-modal-title"
    >
      <div
        className="bg-slate-50 rounded-2xl max-w-3xl w-full shadow-2xl border-2 border-amber-300/90 overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-amber-200/80 bg-gradient-to-r from-amber-50/95 via-white to-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center shadow-xs shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="personal-records-modal-title"
                className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight"
              >
                Personal Records
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-slate-500 mt-0.5 truncate">
                All-time best holds, max reps &amp; PR milestones
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Personal Records"
            title="Close"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1">
          <PersonalRecordsView embedded />
        </div>
      </div>
    </div>
  );
};
