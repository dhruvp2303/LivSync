type LogLevel = 'info' | 'warn' | 'error';

const SESSION_CORRELATION_ID =
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `sess-${Date.now()}`;

const SENSITIVE_KEY_PATTERN =
  /password|token|secret|apikey|api_key|authorization|cookie|privateaddress|exact_address|message|body/i;

function redactContext(context?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!context) return undefined;
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = redactContext(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

function emit(level: LogLevel, event: string, context?: Record<string, unknown>) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    correlationId: SESSION_CORRELATION_ID,
    env: import.meta.env.MODE,
    ...redactContext(context),
  };

  if (level === 'error') {
    console.error(JSON.stringify(payload));
  } else if (level === 'warn') {
    console.warn(JSON.stringify(payload));
  } else if (import.meta.env.DEV) {
    console.info(JSON.stringify(payload));
  }
}

export const logger = {
  info: (event: string, context?: Record<string, unknown>) => emit('info', event, context),
  warn: (event: string, context?: Record<string, unknown>) => emit('warn', event, context),
  error: (event: string, error?: unknown, context?: Record<string, unknown>) =>
    emit('error', event, {
      ...context,
      errorMessage: error instanceof Error ? error.message : String(error ?? 'Unknown error'),
    }),
};
