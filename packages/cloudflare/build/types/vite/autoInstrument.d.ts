import { type PluginContextLike } from '@bugtrack/bundler-plugins/rewriter';
import { createIdResolver } from 'vite';
type PluginContext = PluginContextLike & {
    environment?: Parameters<ReturnType<typeof createIdResolver>>[0];
};
export declare function bugtrackCloudflareAutoInstrumentPlugin(options?: {
    wranglerConfigPath?: string;
}): {
    transform: ((this: PluginContextLike | void, code: string, id: string, meta?: import("@bugtrack/bundler-plugins/rewriter").TransformMeta) => import("@bugtrack/bundler-plugins/rewriter").RewriteOutput | null | Promise<import("@bugtrack/bundler-plugins/rewriter").RewriteOutput | null>) | {
        filter?: {
            id: RegExp[];
        };
        handler: (this: PluginContextLike | void, code: string, id: string, meta?: import("@bugtrack/bundler-plugins/rewriter").TransformMeta) => import("@bugtrack/bundler-plugins/rewriter").RewriteOutput | null | Promise<import("@bugtrack/bundler-plugins/rewriter").RewriteOutput | null>;
    };
    name: string;
    enforce: 'post';
    perEnvironmentStartEndDuringDev: boolean;
    configResolved(config: {
        root: string;
        mode?: string;
        plugins?: readonly {
            name?: string;
        }[];
        logger?: {
            warn(msg: string): void;
        };
    }): Promise<void>;
    buildStart(this: PluginContext): Promise<void>;
};
export {};
//# sourceMappingURL=autoInstrument.d.ts.map