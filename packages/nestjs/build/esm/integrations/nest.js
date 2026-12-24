import { SDK_VERSION, defineIntegration } from "@bugtrack/core";
import { setCronMonitoringOptions } from "./cron-monitoring.js";
import { subscribeToNestChannels } from "./orchestrion-subscriber.js";
// src/integrations/nest.ts
const INTEGRATION_NAME = "Nest";
const SDK_NAME = "bugtrack.javascript.nestjs";
/**
* Adds tracing for NestJS apps (`@nestjs/core` v8–v12), including scheduled jobs (`@nestjs/schedule`), events
* (`@nestjs/event-emitter`) and queues (`@nestjs/bullmq`).
*
* Also reports the errors in HTTP and microservice (`@nestjs/microservices` v8–v12) handlers that no exception filter of
* the app handles, except Nest's own exceptions (`HttpException`, `RpcException`) and errors with a 4xx response.
*/
const nestIntegration = defineIntegration((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			subscribeToNestChannels();
		},
		setup(client) {
			setCronMonitoringOptions(client, options);
			const sdk = client.getOptions()._metadata?.sdk;
			if (sdk && sdk.name !== SDK_NAME) {
				sdk.name = SDK_NAME;
				sdk.packages = [{
					name: "npm:@bugtrack/nestjs",
					version: SDK_VERSION
				}, ...sdk.packages || []];
			}
		}
	};
});
export { nestIntegration };

//# sourceMappingURL=nest.js.map