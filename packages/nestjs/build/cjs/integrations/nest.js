let _bugtrack_core = require("@bugtrack/core");
const require_cron_monitoring = require("./cron-monitoring.js");
const require_orchestrion_subscriber = require("./orchestrion-subscriber.js");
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
const nestIntegration = (0, _bugtrack_core.defineIntegration)((options = {}) => {
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			require_orchestrion_subscriber.subscribeToNestChannels();
		},
		setup(client) {
			require_cron_monitoring.setCronMonitoringOptions(client, options);
			const sdk = client.getOptions()._metadata?.sdk;
			if (sdk && sdk.name !== SDK_NAME) {
				sdk.name = SDK_NAME;
				sdk.packages = [{
					name: "npm:@bugtrack/nestjs",
					version: _bugtrack_core.SDK_VERSION
				}, ...sdk.packages || []];
			}
		}
	};
});
exports.nestIntegration = nestIntegration;

//# sourceMappingURL=nest.js.map