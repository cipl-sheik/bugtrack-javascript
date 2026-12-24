import { solidErrorsIntegration } from "./client/errors.js";
import { getDefaultIntegrations, init } from "./client/sdk.js";
import "./client/index.js";
import { solidServerErrorsIntegration } from "./server/errors.js";
import { solidServerTracePropagationIntegration } from "./server/tracePropagation.js";
import { solidServerObserveIntegration } from "./server/observe.js";
export * from "@bugtrack/browser";
export { getDefaultIntegrations, init, solidErrorsIntegration, solidServerErrorsIntegration, solidServerObserveIntegration, solidServerTracePropagationIntegration };
