let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
// src/server/integration/lowQualityTransactionsFilterIntegration.ts
const LOW_QUALITY_TRANSACTIONS_FILTERS = [
	/GET \/node_modules\//,
	/GET \/favicon\.ico/,
	/GET \/@id\//,
	{ attributes: { [_bugtrack_conventions_attributes.URL_PATH]: /\/__manifest/ } }
];
const _lowQualityTransactionsFilterIntegration = (() => ({
	name: "LowQualityTransactionsFilter",
	beforeSetup(client) {
		const opts = client.getOptions();
		opts.ignoreSpans = [...opts.ignoreSpans || [], ...LOW_QUALITY_TRANSACTIONS_FILTERS];
	}
}));
/**
* Integration that filters out noisy http transactions such as requests to node_modules, favicon.ico, @id/, __manifest.
* Adds entries to `ignoreSpans` so the filter applies in both static and streaming trace lifecycles.
*/
const lowQualityTransactionsFilterIntegration = (0, _bugtrack_core.defineIntegration)(_lowQualityTransactionsFilterIntegration);
exports.lowQualityTransactionsFilterIntegration = lowQualityTransactionsFilterIntegration;

//# sourceMappingURL=lowQualityTransactionsFilterIntegration.js.map