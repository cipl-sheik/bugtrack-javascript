import type { ReportDialogOptions } from './report-dialog';
import type { DsnComponents, DsnLike } from './types/dsn';
import type { SdkInfo } from './types/sdkinfo';
export declare const BUGTRACK_API_VERSION = "1";
/** Returns the BugTrack batch ingest endpoint. */
export declare function getIngestEndpoint(dsn: DsnComponents): string;
/** Returns the BugTrack performance ingest endpoint. */
export declare function getPerformanceEndpoint(dsn: DsnComponents): string;
/**
 * Returns the ingest endpoint URL.
 *
 * BugTrack authenticates with the `X-BugTrack-Key` header, never with a query-string key.
 */
export declare function getEnvelopeEndpointWithUrlEncodedAuth(dsn: DsnComponents, tunnel?: string, _sdkInfo?: SdkInfo): string;
/** Returns the url to the report dialog endpoint. */
export declare function getReportDialogEndpoint(dsnLike: DsnLike, dialogOptions: ReportDialogOptions): string;
//# sourceMappingURL=api.d.ts.map