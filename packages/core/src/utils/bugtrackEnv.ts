/**
 * Builds a BugTrack DSN from the project ingest URL and API key.
 *
 * Example:
 *   BUGTRACK_URL=https://appradar.example/api/v1/ingest
 *   BUGTRACK_KEY=btk_prefix_secret
 * becomes:
 *   https://btk_prefix_secret@appradar.example/1
 */
export function dsnFromBugTrackUrlAndKey(url: string | undefined, key: string | undefined): string | undefined {
  const ingestUrl = url?.trim();
  const apiKey = key?.trim();
  if (!ingestUrl || !apiKey) {
    return undefined;
  }

  try {
    const parsed = new URL(ingestUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return undefined;
    }

    // Keep a reverse-proxy prefix such as `/bugtrack` from `https://host/bugtrack/api/v1/ingest`.
    let prefix = parsed.pathname.replace(/\/+$/, '');
    prefix = prefix.replace(/\/api\/v1\/ingest(?:\/batch)?$/i, '');
    prefix = prefix.replace(/\/api\/v1\/performance\/transactions$/i, '');
    prefix = prefix.replace(/\/api\/bugtrack\/?$/i, '');
    const path = prefix && prefix !== '/' ? `${prefix}/1` : '/1';

    return `${parsed.protocol}//${apiKey}@${parsed.host}${path.startsWith('/') ? path : `/${path}`}`;
  } catch {
    return undefined;
  }
}

/** Reads BUGTRACK_DSN, or BUGTRACK_URL + BUGTRACK_KEY, from the environment. */
export function dsnFromBugTrackEnv(
  env: Record<string, string | undefined> | undefined = typeof process !== 'undefined' ? process.env : undefined,
): string | undefined {
  if (!env) {
    return undefined;
  }
  if (env.BUGTRACK_DSN?.trim()) {
    return env.BUGTRACK_DSN.trim();
  }
  return dsnFromBugTrackUrlAndKey(env.BUGTRACK_URL, env.BUGTRACK_KEY);
}

export function bugTrackAuthHeaders(apiKey: string | undefined): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (apiKey) {
    headers['X-BugTrack-Key'] = apiKey;
  }
  return headers;
}
