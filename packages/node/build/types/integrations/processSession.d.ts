/**
 * Records a session for the whole process to track release health. This is mainly useful for apps that don't handle
 * requests, such as CLIs or workers. In apps that handle requests, request-based sessions take over.
 */
export declare const processSessionIntegration: () => import("@bugtrack/core").Integration & {
    name: "ProcessSession";
};
//# sourceMappingURL=processSession.d.ts.map