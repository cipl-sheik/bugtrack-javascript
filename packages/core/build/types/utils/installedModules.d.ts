type ModuleInfo = Record<string, string>;
interface CollectOptions {
    entryPath?: string;
    cwd?: string;
    /**
     * Paths of files the process has already loaded, such as the keys of the CommonJS module cache. Packages these files
     * belong to are added too, which covers transitive dependencies that are not in `package.json`.
     */
    loadedFiles?: string[];
}
/**
 * Returns the app's packages: the dependencies declared in its `package.json`, plus loaded packages. Each gets the exact
 * version that a bare import from the app resolves through `node_modules`, or its declared range otherwise.
 *
 * Blocks until all files are read. Use `collectInstalledModulesAsync` while an app is running.
 */
export declare function collectInstalledModules({ readFile, ...options }: CollectOptions & {
    readFile: (path: string) => string | undefined;
}): ModuleInfo;
/** Like `collectInstalledModules`, but does not block the event loop while it reads the files. */
export declare function collectInstalledModulesAsync({ readFile, ...options }: CollectOptions & {
    readFile: (path: string) => Promise<string | undefined>;
}): Promise<ModuleInfo>;
export {};
//# sourceMappingURL=installedModules.d.ts.map