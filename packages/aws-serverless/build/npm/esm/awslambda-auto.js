import { getDefaultIntegrations, init } from "./init.js";
import "./index.js";
// src/awslambda-auto.ts
const lambdaTaskRoot = process.env.LAMBDA_TASK_ROOT;
if (lambdaTaskRoot) {
	if (!process.env._HANDLER) throw Error(`LAMBDA_TASK_ROOT is non-empty(${lambdaTaskRoot}) but _HANDLER is not set`);
	init({ integrations: getDefaultIntegrations(process.env.BUGTRACK_TRACES_SAMPLE_RATE ? { tracesSampleRate: parseFloat(process.env.BUGTRACK_TRACES_SAMPLE_RATE) } : {}) });
} else throw Error("LAMBDA_TASK_ROOT environment variable is not set");

//# sourceMappingURL=awslambda-auto.js.map