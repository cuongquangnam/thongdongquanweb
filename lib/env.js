const KNOWN = new Set(['local', 'preview', 'prod']);

function fromVercel() {
  if (process.env.VERCEL_ENV === 'production') return 'prod';
  if (process.env.VERCEL_ENV === 'preview') return 'preview';
  if (process.env.VERCEL_ENV === 'development') return 'local';
  return '';
}

/** @returns {'local' | 'preview' | 'prod'} */
export function appEnv() {
  const raw = String(process.env.ENV || '').trim().toLowerCase();
  if (KNOWN.has(raw)) return raw;
  const inferred = fromVercel();
  if (inferred) return inferred;
  // Vite / plain Node with no ENV set → local.
  if (!process.env.VERCEL) return 'local';
  return 'prod';
}

export function isLocal() {
  return appEnv() === 'local';
}

export function isPreview() {
  return appEnv() === 'preview';
}

export function isProd() {
  return appEnv() === 'prod';
}
