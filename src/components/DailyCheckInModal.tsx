import React, { useEffect } from 'react';
import { ClipboardCheck, X } from 'lucide-react';
import { DailyCheckInView } from './DailyCheckInView';

interface DailyCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({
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
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-checkin-modal-title"
    >
      <div
        className="bg-slate-950 rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-800 overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-800 text-blue-400 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <h2
              id="daily-checkin-modal-title"
              className="text-sm font-bold text-white truncate"
            >
              Daily Check-In
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Check-In"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-2.5 sm:p-4 overflow-y-auto flex-1">
          <DailyCheckInView embedded />
        </div>
      </div>
    </div>
  );
};
