/**
 * Adds the release `<meta>` tag that the browser SDK reads to an HTML page. Bodies that are not HTML, or whose
 * `<head>` cannot be found, are returned as they are.
 *
 * @param contentType The response's content type. A `Response` body brings its own.
 */
export declare function addReleaseMetaTag(body: unknown, release: string, contentType: string | undefined): unknown;
//# sourceMappingURL=releaseMetaTag.d.ts.map