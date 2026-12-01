import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  Radio,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLlm } from '../context/LlmContext';
import {
  getEnvCredentialsForProvider,
  getStoredKeyForProvider,
  LlmClientError,
  testLlmConnection,
} from '../services/llmClient';
import { PROVIDER_PRESETS, type LlmConfig, type ProviderId } from '../types';

type TestStatus =
  | { state: 'idle' }
  | { state: 'testing' }
  | { state: 'ok'; latencyMs: number; sample: string }
  | { state: 'error'; message: string };

export function ApiSettingsModal() {
  const {
    isSettingsOpen,
    closeSettings,
    config,
    updateConfig,
    setMode,
    setLastLatencyMs,
  } = useLlm();

  const [draft, setDraft] = useState<LlmConfig>(config);
  const [showKey, setShowKey] = useState(false);
  const [testStatus, setTestStatus] = useState<TestStatus>({ state: 'idle' });

  useEffect(() => {
    if (isSettingsOpen) {
      setDraft(config);
      setTestStatus({ state: 'idle' });
    }
  }, [isSettingsOpen, config]);

  const activePreset =
    PROVIDER_PRESETS.find((p) => p.id === draft.provider) ?? PROVIDER_PRESETS[0];

  const handleSelectProvider = (providerId: ProviderId) => {
    const preset = PROVIDER_PRESETS.find((p) => p.id === providerId) ?? PROVIDER_PRESETS[0];
    const envCreds = getEnvCredentialsForProvider(providerId);
    const storedKey = getStoredKeyForProvider(providerId);
    setDraft({
      provider: providerId,
      baseUrl: preset.baseUrl,
      model: envCreds.model || preset.defaultModel,
      apiKey: storedKey || envCreds.apiKey,
    });
    setTestStatus({ state: 'idle' });
  };

  const handleTest = async () => {
    setTestStatus({ state: 'testing' });
    try {
      const res = await testLlmConnection(draft);
      setLastLatencyMs(res.latencyMs);
      setTestStatus({ state: 'ok', latencyMs: res.latencyMs, sample: res.sample });
      updateConfig(draft);
    } catch (err) {
      const message =
        err instanceof LlmClientError
          ? err.message
          : err instanceof Error
          ? err.message
          : 'Неизвестная ошибка подключения.';
      setTestStatus({ state: 'error', message });
    }
  };

  const handleSave = (activateLive: boolean) => {
    updateConfig(draft);
    if (activateLive) {
      const canLive =
        draft.provider === 'custom'
          ? Boolean(draft.baseUrl.trim() && draft.model.trim())
          : Boolean(draft.apiKey.trim() && draft.model.trim());
      if (canLive) {
        setMode('live');
      }
    }
    closeSettings();
  };

  const activeEnvCreds = getEnvCredentialsForProvider(draft.provider);
  const hasEnvKey = Boolean(activeEnvCreds.apiKey);

  return (
    <AnimatePresence>
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeSettings}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-2xl rounded-2xl bg-[#111827] border border-white/[0.12] shadow-[0_30px_80px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/35 flex items-center justify-center text-blue-400">
                  <PlugZap className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white leading-tight">
                    Настройки LIVE API
                  </h2>
                  <p className="text-xs text-slate-400">
                    Прямые CORS-запросы из браузера • Ключ хранится только в sessionStorage
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeSettings}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
                aria-label="Закрыть"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Provider Presets */}
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  1. Выберите провайдера LLM
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PROVIDER_PRESETS.map((preset) => {
                    const selected = draft.provider === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectProvider(preset.id)}
                        className={`text-left px-3.5 py-2.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-blue-500/15 border-blue-500/60 text-white shadow-[0_0_20px_rgba(59,130,246,0.18)]'
                            : 'bg-[#0B0F17] border-white/[0.08] text-slate-300 hover:border-white/[0.18]'
                        }`}
                      >
                        <span className="text-sm font-semibold truncate">{preset.name}</span>
                        {preset.badge && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold shrink-0">
                            {preset.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-400">{activePreset.docsHint}</p>
              </div>

              {/* Base URL (editable for Custom, shown read-only/editable for others) */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  Base URL
                </label>
                <input
                  type="text"
                  value={draft.baseUrl}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, baseUrl: e.target.value }));
                    setTestStatus({ state: 'idle' });
                  }}
                  readOnly={draft.provider === 'gemini'}
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.1] font-mono text-xs lg:text-sm text-slate-200 focus:border-blue-500/60 focus:outline-none ${
                    draft.provider === 'gemini' ? 'opacity-70' : ''
                  }`}
                />
              </div>

              {/* Model Selection + Custom Model Input */}
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold">
                  2. Модель
                </label>
                {activePreset.models.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {activePreset.models.map((m) => {
                      const active = draft.model === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setDraft((prev) => ({ ...prev, model: m }));
                            setTestStatus({ state: 'idle' });
                          }}
                          className={`px-2.5 py-1.5 rounded-lg font-mono text-xs border transition cursor-pointer ${
                            active
                              ? 'bg-blue-500/20 border-blue-400/60 text-blue-200 font-semibold'
                              : 'bg-[#0B0F17] border-white/[0.08] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                )}
                <input
                  type="text"
                  value={draft.model}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, model: e.target.value }));
                    setTestStatus({ state: 'idle' });
                  }}
                  placeholder="Введите ID модели (например: llama-3.1-8b-instant)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.1] font-mono text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none"
                />
              </div>

              {/* API Key */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                    3. API Key
                  </label>
                  {hasEnvKey && (
                    <span className="text-[11px] font-mono text-emerald-300">
                      Ключ подхвачен из .env ({draft.provider.toUpperCase()})
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={draft.apiKey}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, apiKey: e.target.value }));
                      setTestStatus({ state: 'idle' });
                    }}
                    placeholder={activePreset.keyPlaceholder}
                    autoComplete="off"
                    className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-[#0B0F17] border border-white/[0.1] font-mono text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                    title={showKey ? 'Скрыть ключ' : 'Показать ключ'}
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    Ключ сохраняется только в <code className="font-mono text-slate-300">sessionStorage</code> текущей вкладки и очищается после закрытия браузера.
                  </span>
                </div>
              </div>

              {/* Connection Test Status */}
              {testStatus.state !== 'idle' && (
                <div
                  className={`rounded-xl p-3.5 border text-sm flex items-start gap-2.5 ${
                    testStatus.state === 'testing'
                      ? 'bg-blue-500/10 border-blue-500/35 text-blue-200'
                      : testStatus.state === 'ok'
                      ? 'bg-emerald-500/10 border-emerald-500/45 text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/45 text-rose-200'
                  }`}
                >
                  {testStatus.state === 'testing' && (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mt-0.5 shrink-0" />
                      <span>Отправляем тестовый запрос в {activePreset.shortName}...</span>
                    </>
                  )}
                  {testStatus.state === 'ok' && (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <div>
                        <div className="font-semibold">
                          Подключение успешно! Задержка:{' '}
                          <span className="font-mono text-emerald-300">
                            {testStatus.latencyMs} ms
                          </span>
                        </div>
                        <div className="text-xs text-emerald-200/80 font-mono mt-0.5">
                          Ответ модели: «{testStatus.sample.slice(0, 60)}»
                        </div>
                      </div>
                    </>
                  )}
                  {testStatus.state === 'error' && (
                    <>
                      <AlertCircle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
                      <div className="text-xs lg:text-sm leading-snug">{testStatus.message}</div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-4 border-t border-white/[0.08] bg-[#0D131F] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={testStatus.state === 'testing'}
                onClick={handleTest}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-sm font-semibold text-slate-100 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
              >
                {testStatus.state === 'testing' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlugZap className="w-4 h-4 text-blue-400" />
                )}
                <span>Проверить подключение</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-sm font-medium text-slate-300 transition cursor-pointer"
                >
                  Сохранить
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.3)] transition cursor-pointer"
                >
                  <Radio className="w-4 h-4" />
                  <span>Включить LIVE API</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
