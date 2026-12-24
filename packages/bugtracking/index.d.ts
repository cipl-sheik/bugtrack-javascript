import type { IncomingMessage } from 'http';

export * from '@bugtrack/node';

export interface BugTrackConfig {
  enabled?: boolean;
  url?: string;
  key?: string;
  dsn?: string;
  environment?: string;
  ignore?: Array<string | (new (...args: any[]) => Error)>;
  connectTimeoutMs?: number;
  timeoutMs?: number;
  rootPath?: string;
}

export interface BugTrackUser {
  id?: string | number;
  _id?: string | number;
  email?: string;
}

export interface ReportContext {
  req?: IncomingMessage;
  res?: { statusCode?: number; status?: number };
  user?: BugTrackUser | null;
  status?: number;
}

export declare const VERSION: string;

export declare function init(options?: BugTrackConfig): Required<BugTrackConfig>;
export declare function getConfig(): Required<BugTrackConfig>;
export declare function setConfig(patch?: BugTrackConfig): Required<BugTrackConfig>;
export declare function report(error: unknown, context?: ReportContext): Promise<void>;

export declare function errorHandler(options?: {
  getUser?: (req: IncomingMessage) => BugTrackUser | null | undefined;
}): (err: unknown, req: IncomingMessage, res: unknown, next: (err?: unknown) => void) => void;

export declare function requestHandler(): (req: IncomingMessage, res: unknown, next: () => void) => void;
export declare function captureProcessErrors(): void;
