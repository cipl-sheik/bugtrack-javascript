interface FunctionComponent {
    (...args: unknown[]): unknown;
}
interface ClassComponent {
    new (...args: unknown[]): {
        props?: unknown;
        render(...args: unknown[]): unknown;
    };
}
/**
 * Wraps a page component with BugTrack error instrumentation.
 */
export declare function wrapPageComponentWithBugTrack(pageComponent: FunctionComponent | ClassComponent): unknown;
export {};
//# sourceMappingURL=wrapPageComponentWithBugTrack.d.ts.map