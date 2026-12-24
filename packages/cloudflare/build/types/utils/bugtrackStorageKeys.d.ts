import type { DurableObjectTransaction, SyncKvStorage } from '@cloudflare/workers-types';
type AsyncList = DurableObjectTransaction['list'];
export declare function hideBugTrackKeysFromList(list: AsyncList): AsyncList;
export declare function hideBugTrackKeysFromSyncList(list: SyncKvStorage['list']): SyncKvStorage['list'];
export declare function hideBugTrackKeysFromTransaction(transaction: DurableObjectTransaction): DurableObjectTransaction;
export {};
//# sourceMappingURL=bugtrackStorageKeys.d.ts.map