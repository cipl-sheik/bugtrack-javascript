import type { LangGraphOptions } from '../ai/langgraph/types';
/**
 * Adds tracing for LangGraph (`@langchain/langgraph` <2) graphs and agents. Requires the BugTrack runtime hook
 * (`--import`) or a BugTrack bundler plugin.
 */
export declare const langGraphIntegration: (options?: LangGraphOptions | undefined) => import("@bugtrack/core").Integration & {
    name: "LangGraph";
};
//# sourceMappingURL=langgraph.d.ts.map