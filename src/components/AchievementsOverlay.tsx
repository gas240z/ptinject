import { AnimatePresence, motion } from 'framer-motion';
import { Award, CheckCircle2, Lock, RotateCcw, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, useGamification } from '../context/GamificationContext';

const CONFETTI_COLORS = ['#3B82F6', '#10B981', '#F43F5E', '#F59E0B', '#A855F7', '#38BDF8'];

const CONFETTI_PIECES = Array.from({ length: 26 }, (_, i) => {
  const angle = (i / 26) * Math.PI * 2;
  const dist = 110 + ((i * 37) % 150);
  return {
    id: i,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist - 60,
    rotate: ((i * 73) % 360) - 180,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    size: 6 + (i % 5),
  };
});

export function AchievementsOverlay() {
  const {
    unlockedIds,
    totalPoints,
    recentToast,
    confettiTrigger,
    isBoardOpen,
    closeBoard,
    resetAchievements,
  } = useGamification();

  const maxPoints = ACHIEVEMENTS.reduce((s, a) => s + a.points, 0);

  return (
    <>
      {/* Lightweight GPU Confetti Burst */}
      <AnimatePresence>
        {confettiTrigger > 0 && recentToast && (
          <div
            key={`confetti-${confettiTrigger}`}
            className="fixed inset-0 pointer-events-none z-[60] flex items-center justify-center overflow-hidden"
          >
            {CONFETTI_PIECES.map((p) => (
              <motion.span
                key={p.id}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                animate={{
                  opacity: [1, 1, 0],
                  x: p.x,
                  y: p.y + 120,
                  scale: [0.5, 1.15, 0.8],
                  rotate: p.rotate,
                }}
                transition={{ duration: 1.15, ease: 'easeOut' }}
                style={{
                  width: p.size,
                  height: p.size * 0.65,
                  backgroundColor: p.color,
                }}
                className="absolute rounded-[2px] shadow-sm"
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Achievement Unlocked Toast */}
      <AnimatePresence>
        {recentToast && (
          <motion.div
            key={`ach-${recentToast.id}`}
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="fixed bottom-12 left-5 z-50 rounded-2xl bg-[#111A2B] border-2 border-amber-400/70 shadow-[0_18px_45px_rgba(0,0,0,0.75),0_0_28px_rgba(245,158,11,0.3)] px-4 py-3 flex items-center gap-3 max-w-sm"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-2xl shrink-0">
              {recentToast.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300">
                  АЧИВКА КЛАССА ОТКРЫТА
                </span>
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300">
                  +{recentToast.points} XP
                </span>
              </div>
              <div className="text-sm font-bold text-white leading-tight mt-0.5">
                {recentToast.title}
              </div>
              <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                {recentToast.description}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CTF Achievements Scoreboard Modal */}
      <AnimatePresence>
        {isBoardOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeBoard}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              className="relative z-10 w-full max-w-2xl rounded-2xl bg-[#111827] border border-white/[0.12] shadow-[0_30px_80px_rgba(0,0,0,0.85)] overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between bg-white/[0.02]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white leading-tight">
                      CTF-табло и ачивки класса
                    </h2>
                    <p className="text-xs text-slate-400">
                      Открыто {unlockedIds.length} из {ACHIEVEMENTS.length} • Счёт:{' '}
                      <span className="font-mono text-amber-300 font-bold">
                        {totalPoints} / {maxPoints} XP
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeBoard}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Progress Bar */}
              <div className="px-6 pt-4">
                <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden p-0.5">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.round((totalPoints / maxPoints) * 100)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-blue-400"
                  />
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = unlockedIds.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-xl p-3.5 border flex items-start gap-3 transition ${
                        unlocked
                          ? 'bg-amber-500/[0.08] border-amber-500/45 shadow-[0_0_20px_rgba(245,158,11,0.12)]'
                          : 'bg-[#0B0F17] border-white/[0.07] opacity-65'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0 border ${
                          unlocked
                            ? 'bg-amber-500/20 border-amber-400/50'
                            : 'bg-white/[0.03] border-white/[0.06] grayscale'
                        }`}
                      >
                        {unlocked ? ach.icon : <Lock className="w-4 h-4 text-slate-500" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-bold text-white truncate">{ach.title}</span>
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              unlocked
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-white/[0.05] text-slate-400'
                            }`}
                          >
                            +{ach.points}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                          {ach.description}
                        </p>
                        {unlocked && (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] font-mono text-emerald-300">
                            <CheckCircle2 className="w-3 h-3" />
                            Выполнено
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-3.5 border-t border-white/[0.08] bg-[#0D131F] flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  Выполняйте задания на всех 5 экранах, чтобы собрать 100% трофеев!
                </span>
                <button
                  type="button"
                  onClick={resetAchievements}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-medium text-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Сбросить счёт
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
