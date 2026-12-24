import type { WebFetchHeaders } from '@bugtrack/core';
export interface RequestAsyncStorage {
    getStore: () => {
        headers: WebFetchHeaders;
    } | undefined;
}
export declare const requestAsyncStorage: undefined;
export declare const workUnitAsyncStorage: undefined;
//# sourceMappingURL=requestAsyncStorageShim.d.ts.map