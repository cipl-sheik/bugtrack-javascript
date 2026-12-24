export interface BugTrackCliOptions {
  token?: string;
  org?: string;
  project?: string;
  url?: string;
  headers?: Record<string, string>;
}

export interface BugTrackCliSdk {
  release: {
    create(options?: Record<string, unknown>): Promise<unknown>;
    finalize(options?: Record<string, unknown>): Promise<void>;
    'set-commits'(options?: Record<string, unknown>): Promise<void>;
    deploy(options?: Record<string, unknown>): Promise<void>;
    'propose-version'(options?: Record<string, unknown>): Promise<{ version: string }>;
  };
  sourcemap: {
    upload(options?: Record<string, unknown>): Promise<{ filesUploaded?: number }>;
    inject(options?: Record<string, unknown>): Promise<void>;
  };
  run(command: string, options?: Record<string, unknown>): Promise<{ config?: { url?: string } }>;
}

export declare function createBugTrackSDK(options?: BugTrackCliOptions): BugTrackCliSdk;
export default createBugTrackSDK;
