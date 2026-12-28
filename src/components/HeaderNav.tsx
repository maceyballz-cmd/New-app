import React from 'react';
import { Printer, Play, Volume2, VolumeX, Compass, Trophy } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { CloudSyncButton } from './CloudSyncButton';
import { UserAuthButton } from './UserAuthButton';

export type AppTab = 'overview' | 'workout' | 'records' | 'cheatsheet' | 'exercises' | 'roadmap' | 'calculator' | 'transformation';

interface HeaderNavProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onPrint: () => void;
  onOpenTacticalPlan: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeTab,
  setActiveTab,
  onPrint,
  onOpenTacticalPlan,
  soundEnabled,
  onToggleSound,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 no-print shadow-xs">
      {/* ============================================================
          ROW 1: Brand Wordmark & Top Primary Actions
          ============================================================ */}
      <div className="border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 sm:h-14 flex items-center justify-between gap-4">
          {/* Brand Wordmark & Tag */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => setActiveTab('overview')}
              className="text-left group cursor-pointer focus:outline-none flex items-center gap-2"
            >
              <img
                src="/assets/aistudio/Futuristic_Statics_Lab_Logo_b6b02811.png"
                alt="Statics Lab"
                className="h-10 sm:h-12 w-auto object-contain shrink-0"
              />
              <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 rounded">
                Mastery
              </span>
            </button>
          </div>

          {/* Quick Action Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Log In / User Account Button */}
            <UserAuthButton />
            {/* Cloud Sync Button */}
            <CloudSyncButton />
            {/* Download for Desktop App Button */}
            <PWAInstallButton variant="nav" />
            {/* Sound Effects Toggle */}
            <button
              onClick={onToggleSound}
              title={soundEnabled ? 'Mute sound effects' : 'Enable audio cues'}
              className="p-2 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Toggle Sound"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-slate-700" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {/* Print / Save PDF */}
            <button
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap border border-slate-200/60"
              title="Print or export PDF (Ctrl+P / Cmd+P)"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              <span className="hidden sm:inline">Print PDF</span>
            </button>

            {/* Start Live Session Button */}
            <button
              onClick={() => setActiveTab('workout')}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs hover:shadow transition-all cursor-pointer whitespace-nowrap active:scale-98"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Start Session</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================
          ROW 2: Navigation Bar
          - Desktop / Tablet: Spacious horizontal tab row
          - Mobile: Clean 2-row organized grid so all 7 tabs fit nicely!
          ============================================================ */}

      {/* DESKTOP / TABLET NAV (Single line with spacious breathing room) */}
      <div className="hidden md:block bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <nav className="flex items-center gap-0.5 lg:gap-1 py-1.5 overflow-x-auto text-xs lg:text-[13px] font-medium">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold ${
                activeTab === 'overview'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Dashboard
            </button>

            <button
              onClick={() => setActiveTab('workout')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold flex items-center gap-1.5 ${
                activeTab === 'workout'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Live Session</span>
            </button>

            <button
              onClick={() => setActiveTab('records')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold flex items-center gap-1.5 ${
                activeTab === 'records'
                  ? 'bg-amber-50 text-amber-900 border border-amber-300 shadow-xs'
                  : 'text-slate-600 hover:text-amber-900 hover:bg-amber-50/60'
              }`}
            >
              <Trophy
                className={`w-3.5 h-3.5 shrink-0 ${
                  activeTab === 'records' ? 'text-amber-600' : 'text-amber-500'
                }`}
              />
              <span>Personal Records</span>
            </button>

            <button
              onClick={() => setActiveTab('cheatsheet')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold ${
                activeTab === 'cheatsheet'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Cheat Sheet
            </button>

            <button
              onClick={() => setActiveTab('exercises')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold ${
                activeTab === 'exercises'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Exercises
            </button>

            <button
              onClick={() => setActiveTab('roadmap')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold ${
                activeTab === 'roadmap'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Roadmap
            </button>

            <button
              onClick={() => setActiveTab('calculator')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold ${
                activeTab === 'calculator'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              RPE Calc
            </button>

            <button
              onClick={() => setActiveTab('transformation')}
              className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-semibold ${
                activeTab === 'transformation'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200/80 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Transformation
            </button>

            <button
              type="button"
              onClick={onOpenTacticalPlan}
              className="ml-auto shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer font-bold text-xs text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 shadow-2xs"
              title="Open Tactical Action Plan (view only)"
            >
              <Compass className="w-3.5 h-3.5 text-blue-600" />
              <span>Tactical Plan</span>
            </button>
          </nav>
        </div>
      </div>

      {/* MOBILE NAV: Structured in 2 clean, comfortable 4-column rows that fit all 8 tabs nicely */}
      <div className="md:hidden bg-slate-50/95 border-t border-slate-100 px-2 py-1.5 space-y-1">
        {/* Mobile Nav Row 1: Core Training & PRs */}
        <div className="grid grid-cols-4 gap-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            Dashboard
          </button>

          <button
            onClick={() => setActiveTab('workout')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'workout'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            <span>Live</span>
          </button>

          <button
            onClick={() => setActiveTab('records')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer flex items-center justify-center gap-1 ${
              activeTab === 'records'
                ? 'bg-amber-500 text-amber-950 shadow-xs'
                : 'bg-white text-amber-900 border border-amber-200/90 hover:bg-amber-50'
            }`}
          >
            <Trophy className="w-3 h-3 shrink-0" />
            <span>PRs</span>
          </button>

          <button
            onClick={() => setActiveTab('cheatsheet')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer ${
              activeTab === 'cheatsheet'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            Cheat Sheet
          </button>
        </div>

        {/* Mobile Nav Row 2: Exercises, Roadmap, Calculator & Transformation */}
        <div className="grid grid-cols-4 gap-1">
          <button
            onClick={() => setActiveTab('exercises')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer ${
              activeTab === 'exercises'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            Exercises
          </button>

          <button
            onClick={() => setActiveTab('roadmap')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer ${
              activeTab === 'roadmap'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            Roadmap
          </button>

          <button
            onClick={() => setActiveTab('calculator')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer ${
              activeTab === 'calculator'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            RPE Calc
          </button>

          <button
            onClick={() => setActiveTab('transformation')}
            className={`py-1.5 px-1 text-[11px] font-bold rounded-md text-center transition-all truncate cursor-pointer ${
              activeTab === 'transformation'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
            }`}
          >
            Transform
          </button>
        </div>

        {/* Mobile Quick View: Tactical Action Plan Button */}
        <button
          type="button"
          onClick={onOpenTacticalPlan}
          className="w-full py-1.5 px-3 text-[11px] font-bold rounded-md text-center transition-all cursor-pointer flex items-center justify-center gap-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200"
        >
          <Compass className="w-3.5 h-3.5 text-blue-600" />
          <span>Tactical Action Plan</span>
        </button>
      </div>
    </header>
  );
};
