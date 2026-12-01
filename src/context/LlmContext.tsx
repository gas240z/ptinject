import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import {
  getInitialLlmConfig,
  persistLlmConfig,
  runLlmCompletion,
  type LlmCompletionOptions,
  type LlmCompletionResult,
} from '../services/llmClient';
import { PROVIDER_PRESETS, type AppMode, type LlmConfig } from '../types';

interface ErrorToastState {
  id: number;
  message: string;
}

interface LlmContextValue {
  mode: AppMode;
  setMode: (next: AppMode) => void;
  config: LlmConfig;
  updateConfig: (next: LlmConfig) => void;
  lastLatencyMs: number | null;
  setLastLatencyMs: (ms: number | null) => void;
  isSettingsOpen: boolean;
  openSettings: () => void;
  closeSettings: () => void;
  providerShortName: string;
  hasValidCredentials: boolean;
  errorToast: ErrorToastState | null;
  dismissErrorToast: () => void;
  reportLiveError: (message: string) => void;
  switchToDemoFromError: () => void;
  completeLive: (options: LlmCompletionOptions) => Promise<LlmCompletionResult>;
}

const LlmContext = createContext<LlmContextValue | null>(null);

export function LlmProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<LlmConfig>(() => getInitialLlmConfig());
  const [mode, setModeState] = useState<AppMode>('demo');
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [errorToast, setErrorToast] = useState<ErrorToastState | null>(null);

  const hasValidCredentials =
    config.provider === 'custom'
      ? Boolean(config.baseUrl.trim() && config.model.trim())
      : Boolean(config.apiKey.trim() && config.model.trim());

  const updateConfig = useCallback((next: LlmConfig) => {
    setConfig(next);
    persistLlmConfig(next);
  }, []);

  const setMode = useCallback(
    (next: AppMode) => {
      if (next === 'live' && !hasValidCredentials) {
        setIsSettingsOpen(true);
        return;
      }
      setModeState(next);
      setErrorToast(null);
    },
    [hasValidCredentials]
  );

  const reportLiveError = useCallback((message: string) => {
    setErrorToast({ id: Date.now(), message });
  }, []);

  const dismissErrorToast = useCallback(() => {
    setErrorToast(null);
  }, []);

  const switchToDemoFromError = useCallback(() => {
    setModeState('demo');
    setErrorToast(null);
  }, []);

  const completeLive = useCallback(
    async (options: LlmCompletionOptions): Promise<LlmCompletionResult> => {
      const result = await runLlmCompletion(config, options);
      setLastLatencyMs(result.latencyMs);
      return result;
    },
    [config]
  );

  const providerPreset =
    PROVIDER_PRESETS.find((p) => p.id === config.provider) ?? PROVIDER_PRESETS[0];

  return (
    <LlmContext.Provider
      value={{
        mode,
        setMode,
        config,
        updateConfig,
        lastLatencyMs,
        setLastLatencyMs,
        isSettingsOpen,
        openSettings: () => setIsSettingsOpen(true),
        closeSettings: () => setIsSettingsOpen(false),
        providerShortName: providerPreset.shortName,
        hasValidCredentials,
        errorToast,
        dismissErrorToast,
        reportLiveError,
        switchToDemoFromError,
        completeLive,
      }}
    >
      {children}
    </LlmContext.Provider>
  );
}

export function useLlm() {
  const ctx = useContext(LlmContext);
  if (!ctx) throw new Error('useLlm must be used within LlmProvider');
  return ctx;
}
