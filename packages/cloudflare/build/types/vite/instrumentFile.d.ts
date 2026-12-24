export declare const ENV_FALLBACK_OPTIONS_FN = "() => undefined";
/**
 * Locate the conventional `instrument.server.*` module in `dir`. Returns its
 * absolute path, or `undefined` when absent.
 */
export declare function resolveInstrumentFile(dir: string): string | undefined;
/**
 * Build the `optionsFn` reference and `import` statement for the instrument
 * module whose **default export** is the options callback
 * `(env) => CloudflareOptions`.
 *
 * The import is emitted relative to `entryFilePath` because it is injected into
 * the entry file's source, or as an absolute path with `absolute` when the entry is
 * a virtual module without a directory of its own. The file extension is kept: extensionless specifiers
 * only resolve for extensions in Vite's default `resolve.extensions` (which
 * excludes `.cjs`), and keeping it makes our probe order authoritative when
 * several `instrument.server.*` files coexist.
 */
export declare function buildOptionsImport(entryFilePath: string, instrumentFilePath: string, { absolute }?: {
    absolute?: boolean;
}): {
    optionsFn: string;
    importStmt: string;
};
//# sourceMappingURL=instrumentFile.d.ts.map