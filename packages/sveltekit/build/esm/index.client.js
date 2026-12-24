import { browserTracingIntegration } from "./client/browserTracingIntegration.js";
import { init } from "./client/sdk.js";
import { handleErrorWithBugTrack } from "./client/handleError.js";
import { wrapLoadWithBugTrack } from "./client/load.js";
import "./client/index.js";
export * from "@bugtrack/svelte";
export { browserTracingIntegration, handleErrorWithBugTrack, init, wrapLoadWithBugTrack };
