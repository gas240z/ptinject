import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AchievementsOverlay } from './components/AchievementsOverlay';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { Header } from './components/Header';
import { LiveErrorToast } from './components/LiveErrorToast';
import { GamificationProvider } from './context/GamificationContext';
import { LlmProvider } from './context/LlmContext';
import { AgentHijackingScreen } from './screens/AgentHijackingScreen';
import { BonusArenaScreen } from './screens/BonusArenaScreen';
import { DefensePipelineScreen } from './screens/DefensePipelineScreen';
import { DirectInjectionScreen } from './screens/DirectInjectionScreen';
import { HiddenTrapScreen } from './screens/HiddenTrapScreen';
import { STEPS, type StepId } from './types';

function LabShell() {
  const [currentStep, setCurrentStep] = useState<StepId>(1);
  const [resetKeys, setResetKeys] = useState<Record<StepId, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  });

  const handleResetCurrent = useCallback(() => {
    setResetKeys((prev) => ({
      ...prev,
      [currentStep]: prev[currentStep] + 1,
    }));
  }, [currentStep]);

  // Global hotkeys: 1-5 to switch screens; R (or RU 'К' on KeyR) to reset
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.code === 'Digit1' || e.key === '1') setCurrentStep(1);
      else if (e.code === 'Digit2' || e.key === '2') setCurrentStep(2);
      else if (e.code === 'Digit3' || e.key === '3') setCurrentStep(3);
      else if (e.code === 'Digit4' || e.key === '4') setCurrentStep(4);
      else if (e.code === 'Digit5' || e.key === '5') setCurrentStep(5);
      else if (e.code === 'KeyR' || e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleResetCurrent();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleResetCurrent]);

  const activeMeta = STEPS.find((s) => s.id === currentStep) ?? STEPS[0];

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-devtools-grid text-slate-100">
      <Header
        currentStep={currentStep}
        onSelectStep={setCurrentStep}
        onReset={handleResetCurrent}
      />

      {/* Main Content Stage */}
      <main className="flex-1 min-h-0 max-w-[1680px] w-full mx-auto px-3 lg:px-5 py-3 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentStep}-${resetKeys[currentStep]}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="flex-1 min-h-0"
          >
            {currentStep === 1 && <DirectInjectionScreen />}
            {currentStep === 2 && <HiddenTrapScreen />}
            {currentStep === 3 && <DefensePipelineScreen />}
            {currentStep === 4 && <AgentHijackingScreen />}
            {currentStep === 5 && <BonusArenaScreen />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Compact Semantic Color Legend Footer */}
      <footer className="shrink-0 border-t border-white/[0.06] bg-[#0B0F17]/90">
        <div className="max-w-[1680px] mx-auto px-3 lg:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] lg:text-xs text-slate-400">
          <div className="flex items-center gap-2 font-mono">
            <span className="text-slate-500">ЭТАП {activeMeta.number}:</span>
            <span className="text-slate-200 font-semibold">{activeMeta.subtitle}</span>
            <span className="hidden md:inline text-slate-600">•</span>
            <span className="hidden md:inline text-slate-500">
              Клавиши <span className="text-slate-300">1–5</span> (экраны),{' '}
              <span className="text-slate-300">R</span> (сброс)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#3B82F6] shadow-[0_0_8px_rgba(59,130,246,0.7)]" />
              <span>Системный промпт</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
              <span>Обычный ввод / Защита</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F43F5E] shadow-[0_0_8px_rgba(244,63,94,0.7)]" />
              <span>Инъекция / Утечка</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.7)]" />
              <span>Внешние данные / Инструмент</span>
            </span>
          </div>
        </div>
      </footer>

      <ApiSettingsModal />
      <LiveErrorToast />
      <AchievementsOverlay />
    </div>
  );
}

export default function App() {
  return (
    <GamificationProvider>
      <LlmProvider>
        <LabShell />
      </LlmProvider>
    </GamificationProvider>
  );
}
