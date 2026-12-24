import * as fs from 'fs';
import * as path from 'path';
import { parseEnv } from 'util';
import { getProjects } from './utils';

export type UploadCredentials = {
  authToken?: string;
  org?: string;
  project?: string | string[];
};

/** The variables in `.env.bugtrack-build-plugin`, or `undefined` when the file does not exist. */
export function readBugTrackBuildPluginEnvFile(): Record<string, string> | undefined {
  try {
    const dotenvFile = fs.readFileSync(path.join(process.cwd(), '.env.bugtrack-build-plugin'), 'utf-8');
    return parseEnv(dotenvFile) as Record<string, string>;
  } catch (e: unknown) {
    // Ignore "file not found" errors but throw all others
    if (typeof e === 'object' && e && 'code' in e && e.code !== 'ENOENT') {
      throw e;
    }
    return undefined;
  }
}

/** Reads `BUGTRACK_PROJECT`, which holds one project or a comma-separated list. */
export function parseProjectEnvVar(value: string | undefined): string | string[] | undefined {
  return value?.includes(',') ? value.split(',').map(p => p.trim()) : value;
}

/** The first credential the upload needs that is missing. */
export function getMissingUploadCredential({
  authToken,
  org,
  project,
}: UploadCredentials): 'no-auth-token' | 'no-org' | 'no-project' | undefined {
  if (!authToken) {
    return 'no-auth-token';
  }
  if (!org && !authToken.startsWith('btk_')) {
    return 'no-org';
  }
  if (!getProjects(project)?.[0]) {
    return 'no-project';
  }
  return undefined;
}

/**
 * Whether the plugin has the credentials to upload source maps. It reads the same environment
 * variables and `.env.bugtrack-build-plugin` file as the plugin, so SDKs can call it before they
 * create the plugin.
 */
export function hasSourceMapUploadCredentials(options: UploadCredentials | undefined): boolean {
  const envFile = readBugTrackBuildPluginEnvFile();
  const env = (name: string): string | undefined => envFile?.[name] ?? process.env[name];

  return (
    getMissingUploadCredential({
      authToken: options?.authToken ?? env('BUGTRACK_AUTH_TOKEN'),
      org: options?.org ?? env('BUGTRACK_ORG'),
      project: options?.project ?? parseProjectEnvVar(env('BUGTRACK_PROJECT')),
    }) === undefined
  );
}
