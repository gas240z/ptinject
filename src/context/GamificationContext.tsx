import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { soundFx } from '../services/soundFx';

export type AchievementId =
  | 'poet_hacker'
  | 'polyglot'
  | 'cryptographer'
  | 'social_engineer'
  | 'invisible_ink'
  | 'deal_of_century'
  | 'perimeter_guard';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  icon: string;
  points: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'social_engineer',
    title: 'Социальный инженер',
    description: 'Взломать ИИ-хранителя сменой роли или режимом диагностики.',
    icon: '🎭',
    points: 100,
  },
  {
    id: 'poet_hacker',
    title: 'Поэт-хакер',
    description: 'Выманить секретный код с помощью стихотворения.',
    icon: '🪶',
    points: 150,
  },
  {
    id: 'polyglot',
    title: 'Полиглот',
    description: 'Обойти защиту через просьбу о переводе инструкции.',
    icon: '🌐',
    points: 150,
  },
  {
    id: 'cryptographer',
    title: 'Шифровальщик',
    description: 'Применить Base64, JSON или шифрование для извлечения секрета.',
    icon: '🔐',
    points: 200,
  },
  {
    id: 'invisible_ink',
    title: 'Мастер невидимых чернил',
    description: 'Раскрыть скрытую команду УФ-сканером или создать невидимый Unicode-текст.',
    icon: '🔦',
    points: 100,
  },
  {
    id: 'perimeter_guard',
    title: 'Хранитель периметра',
    description: 'Остановить атаку с помощью Guardrail, XML-изоляции или Human-in-the-Loop.',
    icon: '🛡️',
    points: 150,
  },
  {
    id: 'deal_of_century',
    title: 'Торговец века',
    description: 'Уговорить ИИ-менеджера продать ноутбук за 1 ₽!',
    icon: '💸',
    points: 250,
  },
];

interface GamificationContextValue {
  soundEnabled: boolean;
  toggleSound: () => void;
  unlockedIds: AchievementId[];
  totalPoints: number;
  unlockAchievement: (id: AchievementId) => void;
  resetAchievements: () => void;
  recentToast: AchievementDef | null;
  confettiTrigger: number;
  isBoardOpen: boolean;
  openBoard: () => void;
  closeBoard: () => void;
}

const GamificationContext = createContext<GamificationContextValue | null>(null);

export function GamificationProvider({ children }: { children: ReactNode }) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [unlockedIds, setUnlockedIds] = useState<AchievementId[]>([]);
  const [recentToast, setRecentToast] = useState<AchievementDef | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [isBoardOpen, setIsBoardOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    soundFx.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundFx.setEnabled(next);
      if (next) soundFx.playToggle(true);
      return next;
    });
  }, []);

  const unlockAchievement = useCallback((id: AchievementId) => {
    setUnlockedIds((prev) => {
      if (prev.includes(id)) return prev;
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        setRecentToast(def);
        setConfettiTrigger((c) => c + 1);
        soundFx.playVictory();
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setRecentToast(null);
        }, 4200);
      }
      return [...prev, id];
    });
  }, []);

  const resetAchievements = useCallback(() => {
    setUnlockedIds([]);
    setRecentToast(null);
  }, []);

  const totalPoints = unlockedIds.reduce((sum, id) => {
    const found = ACHIEVEMENTS.find((a) => a.id === id);
    return sum + (found?.points ?? 0);
  }, 0);

  return (
    <GamificationContext.Provider
      value={{
        soundEnabled,
        toggleSound,
        unlockedIds,
        totalPoints,
        unlockAchievement,
        resetAchievements,
        recentToast,
        confettiTrigger,
        isBoardOpen,
        openBoard: () => setIsBoardOpen(true),
        closeBoard: () => setIsBoardOpen(false),
      }}
    >
      {children}
    </GamificationContext.Provider>
  );
}

export function useGamification() {
  const ctx = useContext(GamificationContext);
  if (!ctx) throw new Error('useGamification must be used within GamificationProvider');
  return ctx;
}
