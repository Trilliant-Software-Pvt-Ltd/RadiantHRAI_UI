const ALLOWED_FIELDS = new Set(['code', 'status', 'correlationId', 'component', 'operation']);

export function sanitizeDiagnostic(value) {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(Object.entries(value).filter(([key]) => ALLOWED_FIELDS.has(key)));
}

export function logApplicationError(diagnostic) {
  if (import.meta.env.PROD) return;
  console.error('Application error', sanitizeDiagnostic(diagnostic));
}
