export declare const piDurableConfig: ({
    channelName: string;
    module: {
        name: string;
        versionRange: string;
        filePath: string;
    };
    functionQuery: {
        methodName: string;
        kind: 'Async';
        className?: undefined;
    };
} | {
    channelName: string;
    module: {
        name: string;
        versionRange: string;
        filePath: string;
    };
    functionQuery: {
        functionName: string;
        kind: 'Sync';
    };
} | {
    channelName: string;
    module: {
        name: string;
        versionRange: string;
        filePath: string;
    };
    functionQuery: {
        methodName?: undefined;
        kind?: undefined;
        className: string;
    };
})[];
export declare const piDurableModuleNames: string[];
export declare const piDurableChannels: {
    readonly PI_DURABLE_HARNESS_OPEN: 'orchestrion:@earendil-works/pi-durable:harnessOpen';
    readonly PI_DURABLE_CODING_TOOL: 'orchestrion:@earendil-works/pi-durable:codingTool';
    readonly CLOUDFLARE_PI_HARNESS: 'orchestrion:agents:piHarness';
};
//# sourceMappingURL=pi-durable.d.ts.map