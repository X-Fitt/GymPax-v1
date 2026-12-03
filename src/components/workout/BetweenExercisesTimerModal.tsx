import React, { useState, useEffect } from 'react';
import {
  Timer,
  X,
  CheckCircle2,
  Bell,
  Zap,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Volume2,
  Clock
} from 'lucide-react';

export interface BetweenExercisesTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  timerEnabled: boolean;
  onToggleTimer: (enabled: boolean) => void;
  defaultRestSeconds: number;
  onChangeDefaultRestSeconds?: (seconds: number) => void;
}

export const STORAGE_KEY_HIDE_BETWEEN_TIMER_POPUP = 'gympax_hide_between_exercises_timer_popup';

export const BetweenExercisesTimerModal: React.FC<BetweenExercisesTimerModalProps> = ({
  isOpen,
  onClose,
  timerEnabled,
  onToggleTimer,
  defaultRestSeconds,
  onChangeDefaultRestSeconds
}) => {
  const [neverShowAgain, setNeverShowAgain] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_HIDE_BETWEEN_TIMER_POPUP) === 'true';
    } catch {
      return false;
    }
  });

  if (!isOpen) return null;

  const handleSaveAndClose = () => {
    try {
      if (neverShowAgain) {
        localStorage.setItem(STORAGE_KEY_HIDE_BETWEEN_TIMER_POPUP, 'true');
      } else {
        localStorage.removeItem(STORAGE_KEY_HIDE_BETWEEN_TIMER_POPUP);
      }
    } catch {
      // ignore
    }
    onClose();
  };

  return (
    <div
      onClick={handleSaveAndClose}
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-md max-h-[82vh] overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4 text-zinc-100"
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0 shadow-inner">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2 flex-wrap">
                <span>Rest Timer Guide</span>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-400/15 text-amber-300 font-semibold border border-amber-400/30">
                  Best Practices
                </span>
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Why rest matters & how to use the timer effectively
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-850 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section 1: Why Resting Between Exercises Is Important */}
        <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed bg-zinc-900/60 p-3.5 rounded-2xl border border-zinc-850">
          <span className="font-bold text-zinc-100 text-xs flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Why Resting Between Exercises Is Important</span>
          </span>
          <ul className="space-y-1.5 text-[11px] text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-amber-400 font-bold">•</span>
              <span>
                <strong className="text-zinc-200">Energy Replenishment (ATP-PCr):</strong> Muscles need 60–120 seconds to restore cellular energy so you can maintain strength and rep quality on the next set.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-400 font-bold">•</span>
              <span>
                <strong className="text-zinc-200">Nervous System & Form Protection:</strong> Proper recovery prevents premature fatigue and form breakdown, reducing injury risk on compound lifts.
              </span>
            </li>
          </ul>
        </div>

        {/* Section 2: How to Use the Timer Correctly */}
        <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed bg-zinc-900/60 p-3.5 rounded-2xl border border-zinc-850">
          <span className="font-bold text-zinc-100 text-xs flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>How to Use the Timer Correctly</span>
          </span>
          <ul className="space-y-1.5 text-[11px] text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold">1.</span>
              <span>
                <strong className="text-zinc-200">Auto-Start on Set Completion:</strong> Tap the checkmark when you finish a set or exercise and the rest countdown starts automatically.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold">2.</span>
              <span>
                <strong className="text-zinc-200">Adjust on the Fly:</strong> Use <strong className="text-zinc-200">-15s / +15s</strong> or duration presets (60s–180s) if a set felt lighter or heavier than usual.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-400 font-bold">3.</span>
              <span>
                <strong className="text-zinc-200">Minimize or Skip Anytime:</strong> Collapse the timer into a compact pill while browsing exercises, or tap <strong className="text-zinc-200">Skip Rest</strong> when ready early.
              </span>
            </li>
          </ul>
        </div>

        {/* Section 3: Best Practices for Resting Between Exercises */}
        <div className="space-y-2.5 text-xs text-zinc-300 leading-relaxed bg-zinc-900/60 p-3.5 rounded-2xl border border-zinc-850">
          <span className="font-bold text-zinc-100 text-xs flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Best Practices During Your Rest</span>
          </span>
          <ul className="space-y-1.5 text-[11px] text-zinc-400">
            <li className="flex items-start gap-2">
              <span className="text-sky-400 font-bold">•</span>
              <span>
                <strong className="text-zinc-200">Match Rest to Lift Type:</strong> Rest <strong className="text-zinc-200">60–90s</strong> for isolation/hypertrophy movements and <strong className="text-zinc-200">120–180s</strong> for heavy compound lifts (squats, presses, deadlifts).
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-sky-400 font-bold">•</span>
              <span>
                <strong className="text-zinc-200">Active Recovery & Breathing:</strong> Walk lightly, shake out tension, and take slow nasal breaths to lower your heart rate faster than sitting slumped.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-sky-400 font-bold">•</span>
              <span>
                <strong className="text-zinc-200">Prep Your Next Set:</strong> Sip water, load plates, or adjust bench angles during the final 20 seconds so you start right when the chime sounds.
              </span>
            </li>
          </ul>
        </div>

        {/* Enable / Disable Timer Option */}
        <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-zinc-100">
                  Timer Between Exercises
                </span>
                <span
                  className={`text-[10px] font-mono uppercase px-1.5 py-0.2 rounded font-semibold ${
                    timerEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {timerEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {timerEnabled
                  ? 'Timer will automatically begin after each completed exercise'
                  : 'Timer is turned off; you pace your exercises manually'}
              </p>
            </div>

            {/* Toggle Switch */}
            <button
              type="button"
              onClick={() => onToggleTimer(!timerEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                timerEnabled ? 'bg-amber-400' : 'bg-zinc-750'
              }`}
              role="switch"
              aria-checked={timerEnabled}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-zinc-950 shadow-md ring-0 transition duration-200 ease-in-out ${
                  timerEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Quick Duration Presets (When Enabled) */}
          {timerEnabled && onChangeDefaultRestSeconds && (
            <div className="pt-2.5 border-t border-zinc-800/80 flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-zinc-400 uppercase font-semibold">
                Default Duration:
              </span>
              <div className="flex items-center gap-1.5">
                {[60, 90, 120, 180].map(secs => (
                  <button
                    key={secs}
                    type="button"
                    onClick={() => onChangeDefaultRestSeconds(secs)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                      defaultRestSeconds === secs
                        ? 'bg-amber-400 text-zinc-950 shadow-sm'
                        : 'bg-zinc-800 hover:bg-zinc-750 text-zinc-300'
                    }`}
                  >
                    {secs}s
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Never Show Again Option Checkbox */}
        <div className="pt-1">
          <label className="flex items-center gap-2.5 cursor-pointer text-xs text-zinc-400 hover:text-zinc-200 select-none transition-colors">
            <input
              type="checkbox"
              checked={neverShowAgain}
              onChange={e => setNeverShowAgain(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-900 text-amber-400 focus:ring-0 cursor-pointer w-4 h-4 shrink-0"
            />
            <span>Never show this popup again in the future</span>
          </label>
          <span className="text-[10px] text-zinc-500 font-mono block mt-0.5 pl-6.5">
            You can always re-enable or change the timer from the top bar Auto-Rest button.
          </span>
        </div>

        {/* Actions */}
        <div className="pt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-md active:scale-98"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            <span>Got It</span>
          </button>
        </div>
      </div>
    </div>
  );
};
