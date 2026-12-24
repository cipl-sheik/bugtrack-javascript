/**
 * Lets `Bun.serve` (including a default-exported server) and `node:http` servers answer managed tunnel requests
 * before the app sees them. Nothing is answered unless the tunnel is on, through `serveTunnelIntegration` or a
 * framework SDK. A server started before `init` isn't covered.
 */
export declare function instrumentBunServers(): void;
//# sourceMappingURL=tunnelServer.d.ts.map