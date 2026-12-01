import { motion } from 'framer-motion';
import {
  ChevronRight,
  Radio,
  RotateCcw,
  Settings,
  ShieldAlert,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ACHIEVEMENTS, useGamification } from '../context/GamificationContext';
import { useLlm } from '../context/LlmContext';
import { soundFx } from '../services/soundFx';
import { STEPS, type StepId } from '../types';

interface HeaderProps {
  currentStep: StepId;
  onSelectStep: (step: StepId) => void;
  onReset: () => void;
}

export function Header({ currentStep, onSelectStep, onReset }: HeaderProps) {
  const { mode, setMode, openSettings, providerShortName, lastLatencyMs } = useLlm();
  const { soundEnabled, toggleSound, unlockedIds, openBoard } = useGamification();

  return (
    <header className="shrink-0 border-b border-white/[0.08] bg-[#0B0F17]/95 backdrop-blur-md z-30">
      <div className="max-w-[1680px] mx-auto px-3 lg:px-4 h-15 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500/20 via-blue-500/20 to-emerald-500/20 border border-white/10 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(244,63,94,0.2)]">
            <ShieldAlert className="w-4.5 h-4.5 text-rose-400" />
          </div>
          <div className="leading-tight hidden xl:block">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm tracking-tight text-white">
                Prompt Injection
              </span>
              <span className="px-1.5 py-0.2 text-[10px] font-mono uppercase rounded bg-blue-500/15 text-blue-300 border border-blue-500/25">
                Lab
              </span>
            </div>
          </div>
        </div>

        {/* 5-Step Presentation Stepper */}
        <nav
          aria-label="Этапы лаборатории"
          className="flex items-center gap-0.5 bg-[#111827]/95 border border-white/[0.08] rounded-xl p-1 overflow-x-auto"
        >
          {STEPS.map((step, index) => {
            const isActive = currentStep === step.id;
            return (
              <div key={step.id} className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playToggle(true);
                    onSelectStep(step.id);
                  }}
                  className={`relative px-2 xl:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                    isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-step-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white/[0.09] border border-white/[0.15] shadow-[0_0_16px_rgba(59,130,246,0.18)]"
                    />
                  )}
                  <span
                    className={`relative z-10 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isActive
                        ? step.id === 1
                          ? 'bg-rose-500/20 text-rose-300'
                          : step.id === 2
                          ? 'bg-amber-500/20 text-amber-300'
                          : step.id === 3
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : step.id === 4
                          ? 'bg-blue-500/20 text-blue-300'
                          : 'bg-fuchsia-500/25 text-fuchsia-300'
                        : 'bg-white/[0.04] text-slate-500'
                    }`}
                  >
                    {step.number}
                  </span>
                  <span className="relative z-10 whitespace-nowrap font-semibold hidden 2xl:inline">
                    {step.title}
                  </span>
                  <span className="relative z-10 whitespace-nowrap font-semibold 2xl:hidden">
                    {step.shortTitle}
                  </span>
                </button>
                {index < STEPS.length - 1 && (
                  <ChevronRight className="w-3 h-3 text-slate-600 hidden xl:block shrink-0" />
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Controls: Achievements + Sound + DEMO/LIVE + Settings + Reset */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* CTF Achievements Counter */}
          <button
            type="button"
            onClick={() => {
              soundFx.playToggle(true);
              openBoard();
            }}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-mono font-bold border transition flex items-center gap-1.5 cursor-pointer ${
              unlockedIds.length > 0
                ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/45 text-amber-200'
                : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.1] text-slate-300'
            }`}
            title="CTF-табло и ачивки класса"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {unlockedIds.length}/{ACHIEVEMENTS.length}
            </span>
          </button>

          {/* Sound FX Toggle */}
          <button
            type="button"
            onClick={toggleSound}
            className={`p-1.5 rounded-xl border transition cursor-pointer ${
              soundEnabled
                ? 'bg-blue-500/15 border-blue-500/35 text-blue-300 hover:bg-blue-500/25'
                : 'bg-white/[0.04] border-white/[0.1] text-slate-500 hover:text-slate-300'
            }`}
            title={soundEnabled ? 'Выключить звуки кибер-лаборатории' : 'Включить звуки кибер-лаборатории'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* DEMO / LIVE API Toggle */}
          <div className="flex items-center bg-[#111827] p-0.5 rounded-xl border border-white/[0.1]">
            <button
              type="button"
              onClick={() => {
                soundFx.playToggle(false);
                setMode('demo');
              }}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition cursor-pointer ${
                mode === 'demo'
                  ? 'bg-slate-700/80 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              DEMO
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playToggle(true);
                setMode('live');
              }}
              className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition flex items-center gap-1 cursor-pointer ${
                mode === 'live'
                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radio className={`w-3 h-3 ${mode === 'live' ? 'text-emerald-400 animate-pulse' : ''}`} />
              <span>LIVE</span>
            </button>
          </div>

          {/* Settings Status Button */}
          <button
            type="button"
            onClick={openSettings}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-semibold border transition flex items-center gap-1.5 cursor-pointer ${
              mode === 'live'
                ? 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/35 text-emerald-200'
                : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.1] text-slate-300'
            }`}
            title="Настройки API-провайдера и ключа"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                mode === 'live'
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                  : 'bg-amber-400'
              }`}
            />
            <span className="hidden md:inline whitespace-nowrap">
              {mode === 'live'
                ? `${providerShortName}${lastLatencyMs ? ` • ${lastLatencyMs}ms` : ''}`
                : 'DEMO'}
            </span>
            <Settings className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {/* Reset Button */}
          <button
            type="button"
            onClick={() => {
              soundFx.playToggle(false);
              onReset();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/[0.05] hover:bg-white/[0.1] text-slate-200 border border-white/[0.1] transition cursor-pointer"
            title="Сбросить текущий экран (клавиша R)"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-300" />
            <span className="hidden 2xl:inline">Сбросить</span>
          </button>
        </div>
      </div>
    </header>
  );
}
