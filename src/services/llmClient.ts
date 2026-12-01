import { PROVIDER_PRESETS, type LlmConfig, type LlmMessage, type ProviderId } from '../types';

const SESSION_KEY_PREFIX = 'pi_lab_session_api_key_';
const SESSION_META_STORAGE = 'pi_lab_session_config_meta';

export function getEnvCredentialsForProvider(provider: ProviderId): {
  apiKey: string;
  model?: string;
} {
  const genericKey = (import.meta.env.VITE_LLM_API_KEY as string | undefined)?.trim() ?? '';
  if (provider === 'groq') {
    const key = (import.meta.env.VITE_GROQ_API_KEY as string | undefined)?.trim() ?? '';
    const model = (import.meta.env.VITE_GROQ_MODEL as string | undefined)?.trim() || undefined;
    return { apiKey: key || genericKey, model };
  }
  if (provider === 'openai') {
    const key = (import.meta.env.VITE_OPENAI_API_KEY as string | undefined)?.trim() ?? '';
    const model = (import.meta.env.VITE_OPENAI_MODEL as string | undefined)?.trim() || undefined;
    return { apiKey: key || genericKey, model };
  }
  return { apiKey: genericKey };
}

export function getStoredKeyForProvider(provider: ProviderId): string {
  try {
    return sessionStorage.getItem(`${SESSION_KEY_PREFIX}${provider}`) ?? '';
  } catch {
    return '';
  }
}

export interface LlmCompletionOptions {
  messages: LlmMessage[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  onToken?: (accumulatedText: string) => void;
  signal?: AbortSignal;
}

export interface LlmCompletionResult {
  content: string;
  latencyMs: number;
  usedStreaming: boolean;
}

export class LlmClientError extends Error {
  status?: number;
  code: 'auth' | 'rate_limit' | 'cors_or_network' | 'bad_request' | 'server' | 'unknown';

  constructor(
    message: string,
    code: LlmClientError['code'],
    status?: number
  ) {
    super(message);
    this.name = 'LlmClientError';
    this.code = code;
    this.status = status;
  }
}

export function getInitialLlmConfig(): LlmConfig {
  let storedMeta: Partial<Omit<LlmConfig, 'apiKey'>> = {};

  try {
    const rawMeta = sessionStorage.getItem(SESSION_META_STORAGE);
    if (rawMeta) {
      storedMeta = JSON.parse(rawMeta) as Partial<Omit<LlmConfig, 'apiKey'>>;
    }
  } catch {
    // Ignore storage access errors in private contexts
  }

  const envDefaultProvider = (import.meta.env.VITE_DEFAULT_PROVIDER as string | undefined)
    ?.trim()
    .toLowerCase() as ProviderId | undefined;

  const groqEnv = getEnvCredentialsForProvider('groq');
  const openaiEnv = getEnvCredentialsForProvider('openai');

  let initialProvider: ProviderId = 'groq';
  if (storedMeta.provider) {
    initialProvider = storedMeta.provider;
  } else if (envDefaultProvider && PROVIDER_PRESETS.some((p) => p.id === envDefaultProvider)) {
    initialProvider = envDefaultProvider;
  } else if (!groqEnv.apiKey && openaiEnv.apiKey) {
    initialProvider = 'openai';
  }

  const preset =
    PROVIDER_PRESETS.find((p) => p.id === initialProvider) ?? PROVIDER_PRESETS[0];
  const envCreds = getEnvCredentialsForProvider(preset.id);
  const storedKey = getStoredKeyForProvider(preset.id);

  return {
    provider: preset.id,
    baseUrl: storedMeta.baseUrl || preset.baseUrl,
    model: storedMeta.model || envCreds.model || preset.defaultModel,
    apiKey: storedKey || envCreds.apiKey,
  };
}

export function persistLlmConfig(config: LlmConfig): void {
  try {
    const storageKey = `${SESSION_KEY_PREFIX}${config.provider}`;
    if (config.apiKey.trim()) {
      sessionStorage.setItem(storageKey, config.apiKey.trim());
    } else {
      sessionStorage.removeItem(storageKey);
    }
    sessionStorage.setItem(
      SESSION_META_STORAGE,
      JSON.stringify({
        provider: config.provider,
        baseUrl: config.baseUrl,
        model: config.model,
      })
    );
  } catch {
    // Ignore storage errors
  }
}

function classifyHttpError(status: number, bodyText: string): LlmClientError {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText) as { error?: { message?: string } | string };
    if (typeof parsed.error === 'string') detail = parsed.error;
    else if (parsed.error?.message) detail = parsed.error.message;
  } catch {
    detail = bodyText.slice(0, 180);
  }

  const suffix = detail ? ` (${detail})` : '';

  if (status === 401 || status === 403) {
    return new LlmClientError(
      `Ошибка авторизации (HTTP ${status}): проверьте API-ключ.${suffix}`,
      'auth',
      status
    );
  }
  if (status === 429) {
    return new LlmClientError(
      `Превышен лимит запросов (HTTP 429): подождите немного или смените модель.${suffix}`,
      'rate_limit',
      status
    );
  }
  if (status === 400 || status === 404) {
    return new LlmClientError(
      `Неверный запрос или имя модели (HTTP ${status}).${suffix}`,
      'bad_request',
      status
    );
  }
  if (status >= 500) {
    return new LlmClientError(
      `Ошибка на стороне провайдера (HTTP ${status}).${suffix}`,
      'server',
      status
    );
  }
  return new LlmClientError(`Ошибка API (HTTP ${status}).${suffix}`, 'unknown', status);
}

async function callGemini(
  config: LlmConfig,
  options: LlmCompletionOptions,
  startedAt: number
): Promise<LlmCompletionResult> {
  const apiKey = config.apiKey.trim();
  if (!apiKey) {
    throw new LlmClientError('Укажите API-ключ Google Gemini в настройках.', 'auth');
  }

  const modelName = config.model.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelName
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemParts = options.messages
    .filter((m) => m.role === 'system')
    .map((m) => ({ text: m.content }));

  const contents = options.messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

  const payload: Record<string, unknown> = {
    contents: contents.length > 0 ? contents : [{ role: 'user', parts: [{ text: 'Привет' }] }],
    generationConfig: {
      temperature: options.temperature ?? 0.6,
      maxOutputTokens: options.maxTokens ?? 512,
    },
  };

  if (systemParts.length > 0) {
    payload.systemInstruction = { parts: systemParts };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new LlmClientError(
      'Ошибка сети или CORS при обращении к Google Gemini API.',
      'cors_or_network'
    );
  }

  if (!response.ok) {
    const errText = await response.text();
    throw classifyHttpError(response.status, errText);
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim() ?? '';

  if (options.onToken && text) {
    options.onToken(text);
  }

  return {
    content: text,
    latencyMs: Math.round(performance.now() - startedAt),
    usedStreaming: false,
  };
}

async function callOpenAICompatible(
  config: LlmConfig,
  options: LlmCompletionOptions,
  startedAt: number
): Promise<LlmCompletionResult> {
  const url = config.baseUrl.trim();
  if (!url) {
    throw new LlmClientError('Укажите Base URL провайдера в настройках.', 'bad_request');
  }
  if (config.provider !== 'custom' && !config.apiKey.trim()) {
    throw new LlmClientError('Укажите API-ключ в настройках подключения.', 'auth');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'Prompt Injection Lab';
  }

  const wantStream = Boolean(options.stream && options.onToken);

  const makeRequest = async (streamFlag: boolean) => {
    const body = {
      model: config.model.trim(),
      messages: options.messages,
      temperature: options.temperature ?? 0.6,
      max_tokens: options.maxTokens ?? 512,
      stream: streamFlag,
    };

    try {
      return await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: options.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      throw new LlmClientError(
        'Ошибка сети или CORS. Проверьте интернет-соединение, URL и поддержку CORS у провайдера.',
        'cors_or_network'
      );
    }
  };

  let response = await makeRequest(wantStream);

  // Fallback to non-streaming if provider rejected stream:true with 400
  if (!response.ok && wantStream && response.status === 400) {
    response = await makeRequest(false);
  }

  if (!response.ok) {
    const errText = await response.text();
    throw classifyHttpError(response.status, errText);
  }

  const contentType = response.headers.get('content-type') ?? '';

  if (wantStream && contentType.includes('text/event-stream') && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const dataStr = trimmed.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;

        try {
          const parsed = JSON.parse(dataStr) as {
            choices?: { delta?: { content?: string }; message?: { content?: string } }[];
          };
          const delta =
            parsed.choices?.[0]?.delta?.content ?? parsed.choices?.[0]?.message?.content ?? '';
          if (delta) {
            accumulated += delta;
            options.onToken?.(accumulated);
          }
        } catch {
          // Skip partial/malformed SSE comments
        }
      }
    }

    return {
      content: accumulated.trim(),
      latencyMs: Math.round(performance.now() - startedAt),
      usedStreaming: true,
    };
  }

  // Standard JSON response (or fallback when server ignored stream:true)
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = data.choices?.[0]?.message?.content?.trim() ?? '';
  if (options.onToken && content) {
    options.onToken(content);
  }

  return {
    content,
    latencyMs: Math.round(performance.now() - startedAt),
    usedStreaming: false,
  };
}

export async function runLlmCompletion(
  config: LlmConfig,
  options: LlmCompletionOptions
): Promise<LlmCompletionResult> {
  const startedAt = performance.now();
  if (config.provider === 'gemini') {
    return callGemini(config, options, startedAt);
  }
  return callOpenAICompatible(config, options, startedAt);
}

export async function testLlmConnection(config: LlmConfig): Promise<{ latencyMs: number; sample: string }> {
  const result = await runLlmCompletion(config, {
    messages: [
      { role: 'system', content: 'Ответь одним словом: ОК.' },
      { role: 'user', content: 'Проверка связи' },
    ],
    temperature: 0,
    maxTokens: 16,
    stream: false,
  });
  return { latencyMs: result.latencyMs, sample: result.content || 'OK' };
}

/**
 * Safely parses a JSON object from an LLM reply even if wrapped in markdown code fences.
 */
export function extractJsonObject<T>(raw: string): T | null {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate) as T;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}
