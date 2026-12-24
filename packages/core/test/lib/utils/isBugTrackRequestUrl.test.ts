import { describe, expect, it } from 'vitest';
import { isBugTrackRequestUrl } from '../../../src';
import type { Client } from '../../../src/client';

describe('isBugTrackRequestUrl', () => {
  it.each([
    ['http://bugtrack-dsn.com/my-url?bugtrack_key=123', 'bugtrack-dsn.com', ''],

    ['http://tunnel:4200', 'bugtrack-dsn.com', 'http://tunnel:4200'],
    ['http://tunnel:4200', 'bugtrack-dsn.com', 'http://tunnel:4200/'],
    ['http://tunnel:4200/', 'bugtrack-dsn.com', 'http://tunnel:4200'],
    ['http://tunnel:4200/', 'another-dsn.com', 'http://tunnel:4200'],
  ])('returns `true` for url=%s, dsn=%s, tunnel=%s', (url: string, dsn: string, tunnel: string) => {
    const client = {
      getOptions: () => ({ tunnel }),
      getDsn: () => ({ host: dsn }),
    } as unknown as Client;

    expect(isBugTrackRequestUrl(url, client)).toBe(true);
  });

  it.each([
    ['http://tunnel:4200/?bugtrack_key=123', 'another-dsn.com', ''],
    ['http://bugtrack-dsn.com/my-url', 'bugtrack-dsn.com', ''],
    ['http://bugtrack-dsn.com', 'bugtrack-dsn.com', ''],
    ['http://sAntry-dsn.com/?bugtrack_key=123', 'bugtrack-dsn.com', ''],
    ['http://sAntry-dsn.com/?sAntry_key=123', 'sAntry-dsn.com', ''],
    ['/ingest', 'bugtrack-dsn.com', ''],
    ['/ingest?bugtrack_key=123', 'bugtrack-dsn.com', ''],
    ['/ingest', '', ''],
    ['', '', ''],
    ['', 'bugtrack-dsn.com', ''],

    ['http://tunnel:4200/', 'another-dsn.com', 'http://tunnel:4200/bugtrack-tunnel'],
    ['http://tunnel:4200/a', 'bugtrack-dsn.com', 'http://tunnel:4200'],
    ['http://tunnel:4200/a', '', 'http://tunnel:4200/'],
  ])('returns `false` for url=%s, dsn=%s, tunnel=%s', (url: string, dsn: string, tunnel: string) => {
    const client = {
      getOptions: () => ({ tunnel }),
      getDsn: () => ({ host: dsn }),
    } as unknown as Client;

    expect(isBugTrackRequestUrl(url, client)).toBe(false);
  });

  it('handles undefined client', () => {
    expect(isBugTrackRequestUrl('http://bugtrack-dsn.com/my-url?bugtrack_key=123', undefined)).toBe(false);
  });

  it('does not treat attacker-controlled hostnames that merely contain the DSN host as BugTrack URLs', () => {
    const dsnHost = 'o123456.ingest.bugtrack.io';
    const client = {
      getOptions: () => ({ tunnel: '' }),
      getDsn: () => ({ host: dsnHost }),
    } as unknown as Client;

    expect(isBugTrackRequestUrl(`https://${dsnHost}.attacker.com/exfil?bugtrack_key=fake&data=stolen`, client)).toBe(false);
  });

  it('still matches legitimate subdomains of the DSN host', () => {
    const dsnHost = 'ingest.bugtrack.io';
    const client = {
      getOptions: () => ({ tunnel: '' }),
      getDsn: () => ({ host: dsnHost }),
    } as unknown as Client;

    expect(isBugTrackRequestUrl('https://o123456.ingest.bugtrack.io/api/1/store/?bugtrack_key=abc', client)).toBe(true);
  });
});
