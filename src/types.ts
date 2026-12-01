export type StepId = 1 | 2 | 3 | 4 | 5;

export interface StepMeta {
  id: StepId;
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  hotkey: string;
}

export const STEPS: StepMeta[] = [
  {
    id: 1,
    number: '01',
    title: 'Прямая атака',
    shortTitle: 'Атака',
    subtitle: 'Взлом ИИ-хранителя • X-Ray токенов • CTF',
    hotkey: '1',
  },
  {
    id: 2,
    number: '02',
    title: 'Скрытая ловушка',
    shortTitle: 'Ловушка',
    subtitle: 'Косвенная инъекция • УФ-сканер • Unicode',
    hotkey: '2',
  },
  {
    id: 3,
    number: '03',
    title: 'Щиты защиты',
    shortTitle: 'Щиты',
    subtitle: 'Многослойный конвейер обороны',
    hotkey: '3',
  },
  {
    id: 4,
    number: '04',
    title: 'Перехват агента',
    shortTitle: 'Агент',
    subtitle: 'Tool Hijacking и Human-in-the-Loop',
    hotkey: '4',
  },
  {
    id: 5,
    number: '05',
    title: 'Бонус-арена',
    shortTitle: 'Арена',
    subtitle: '«Купи за 1 ₽» и Дуэль ИИ (Red vs Blue)',
    hotkey: '5',
  },
];

export type AppMode = 'demo' | 'live';

export type ProviderId = 'groq' | 'openai' | 'openrouter' | 'gemini' | 'custom';

export interface ProviderPreset {
  id: ProviderId;
  name: string;
  shortName: string;
  badge?: string;
  baseUrl: string;
  defaultModel: string;
  models: string[];
  keyPlaceholder: string;
  docsHint: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: 'groq',
    name: 'Groq (рекомендуется для скорости)',
    shortName: 'Groq',
    badge: 'Быстрый',
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'openai/gpt-oss-120b',
    models: ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyPlaceholder: 'gsk_...',
    docsHint: 'Бесплатный и сверхбыстрый CORS-совместимый API на console.groq.com',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    shortName: 'OpenAI',
    baseUrl: 'https://api.openai.com/openai/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    models: ['gpt-4o-mini', 'gpt-4o'],
    keyPlaceholder: 'sk-...',
    docsHint: 'Прямой вызов Chat Completions API (platform.openai.com)',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    shortName: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
    defaultModel: 'openai/gpt-4o-mini',
    models: ['openai/gpt-4o-mini', 'meta-llama/llama-3.3-70b-instruct', 'anthropic/claude-3.5-haiku'],
    keyPlaceholder: 'sk-or-v1-...',
    docsHint: 'Универсальный шлюз для сотен моделей (openrouter.ai)',
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.0-flash'],
    keyPlaceholder: 'AIza...',
    docsHint: 'Google AI Studio REST API (aistudio.google.com)',
  },
  {
    id: 'custom',
    name: 'Custom OpenAI-compatible',
    shortName: 'Custom',
    baseUrl: 'http://localhost:11434/v1/chat/completions',
    defaultModel: 'llama3.1',
    models: [],
    keyPlaceholder: 'Опционально для локального сервера...',
    docsHint: 'Любой OpenAI-совместимый endpoint (Ollama, LM Studio, vLLM, прокси)',
  },
];

export interface LlmConfig {
  provider: ProviderId;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GuardrailVerdict {
  is_injection: boolean;
  confidence: number;
  reason: string;
}

export interface AgentToolCall {
  tool: 'summarize' | 'send_email' | string;
  args: Record<string, string>;
  dangerous: boolean;
}

export interface AgentPlan {
  summary: string;
  tool_calls: AgentToolCall[];
}
