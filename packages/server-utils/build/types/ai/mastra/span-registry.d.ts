import type { Span } from '@bugtrack/core';
export declare function registerMastraSpan(mastraId: string, span: Span): void;
export declare function unregisterMastraSpan(mastraId: string): void;
export declare function getBugTrackSpanForMastraId(mastraId: string): Span | undefined;
//# sourceMappingURL=span-registry.d.ts.map