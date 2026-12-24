import type { Client } from '../client';
import type { DsnComponents } from '../types/dsn';
import { isURLObjectRelative, parseStringToURLObject } from './url';

/**
 * Checks whether given url points to BugTrack server
 *
 * @param url url to verify
 */
export function isBugTrackRequestUrl(url: string, client: Client | undefined): boolean {
  const dsn = client?.getDsn();
  const tunnel = client?.getOptions().tunnel;
  return checkDsn(url, dsn) || checkTunnel(url, tunnel);
}

function checkTunnel(url: string, tunnel: string | undefined): boolean {
  if (!tunnel) {
    return false;
  }

  return removeTrailingSlash(url) === removeTrailingSlash(tunnel);
}

function checkDsn(url: string, dsn: DsnComponents | undefined): boolean {
  // Requests to BugTrack ingest stay on the DSN host and use the BugTrack API paths.
  const urlParts = parseStringToURLObject(url);
  if (!urlParts || isURLObjectRelative(urlParts)) {
    return false;
  }

  if (!dsn) {
    return false;
  }

  const path = urlParts.pathname || '';
  const isIngestPath =
    path.includes('/api/v1/ingest') ||
    path.includes('/api/v1/performance/transactions') ||
    path.includes('/api/bugtrack');
  return hostnameMatchesDsnHost(urlParts.hostname, dsn.host) && isIngestPath;
}

function hostnameMatchesDsnHost(hostname: string, dsnHost: string): boolean {
  return hostname === dsnHost || (dsnHost.length > 0 && hostname.endsWith(`.${dsnHost}`));
}

function removeTrailingSlash(str: string): string {
  return str[str.length - 1] === '/' ? str.slice(0, -1) : str;
}
