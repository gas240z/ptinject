import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { useLlm } from '../context/LlmContext';

export function LiveErrorToast() {
  const { errorToast, dismissErrorToast, switchToDemoFromError } = useLlm();

  return (
    <AnimatePresence>
      {errorToast && (
        <motion.div
          key={errorToast.id}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-12 right-5 z-50 w-full max-w-md rounded-2xl bg-[#18121B] border border-rose-500/50 shadow-[0_20px_50px_rgba(0,0,0,0.75),0_0_25px_rgba(244,63,94,0.2)] p-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-500/45 flex items-center justify-center text-rose-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-rose-200">Ошибка LIVE API</span>
                <button
                  type="button"
                  onClick={dismissErrorToast}
                  className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Закрыть уведомление"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-200/90 mt-1 leading-relaxed break-words">
                {errorToast.message}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={switchToDemoFromError}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Переключиться в DEMO-режим</span>
                </button>
                <button
                  type="button"
                  onClick={dismissErrorToast}
                  className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-slate-300 text-xs font-medium transition cursor-pointer"
                >
                  Закрыть
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
