import type { ReportDialogOptions } from './report-dialog';
import type { DsnComponents, DsnLike } from './types/dsn';
import type { SdkInfo } from './types/sdkinfo';
import { dsnToString, makeDsn } from './utils/dsn';

export const BUGTRACK_API_VERSION = '1';

function getOrigin(dsn: DsnComponents): string {
  const protocol = dsn.protocol ? `${dsn.protocol}:` : '';
  const port = dsn.port ? `:${dsn.port}` : '';
  const path = dsn.path ? `/${dsn.path}` : '';
  return `${protocol}//${dsn.host}${port}${path}`;
}

/** Returns the BugTrack batch ingest endpoint. */
export function getIngestEndpoint(dsn: DsnComponents): string {
  return `${getOrigin(dsn)}/api/v1/ingest/batch`;
}

/** Returns the BugTrack performance ingest endpoint. */
export function getPerformanceEndpoint(dsn: DsnComponents): string {
  return `${getOrigin(dsn)}/api/v1/performance/transactions`;
}

/**
 * Returns the ingest endpoint URL.
 *
 * BugTrack authenticates with the `X-BugTrack-Key` header, never with a query-string key.
 */
export function getEnvelopeEndpointWithUrlEncodedAuth(dsn: DsnComponents, tunnel?: string, _sdkInfo?: SdkInfo): string {
  return tunnel ? tunnel : getIngestEndpoint(dsn);
}

/** Returns the url to the report dialog endpoint. */
export function getReportDialogEndpoint(dsnLike: DsnLike, dialogOptions: ReportDialogOptions): string {
  const dsn = makeDsn(dsnLike);
  if (!dsn) {
    return '';
  }

  const endpoint = `${getOrigin(dsn)}/api/v1/ingest`;

  let encodedOptions = `dsn=${dsnToString(dsn)}`;
  for (const key in dialogOptions) {
    if (key === 'dsn') {
      continue;
    }

    if (key === 'onClose' || key === 'onError') {
      continue;
    }

    if (key === 'user') {
      const user = dialogOptions.user;
      if (!user) {
        continue;
      }
      if (user.name) {
        encodedOptions += `&name=${encodeURIComponent(user.name)}`;
      }
      if (user.email) {
        encodedOptions += `&email=${encodeURIComponent(user.email)}`;
      }
    } else {
      encodedOptions += `&${encodeURIComponent(key)}=${encodeURIComponent(dialogOptions[key] as string)}`;
    }
  }

  return `${endpoint}?${encodedOptions}`;
}
