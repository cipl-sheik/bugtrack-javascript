import { URL_PATH } from "@bugtrack/conventions/attributes";
import { defineIntegration } from "@bugtrack/core";
// src/server/integration/lowQualityTransactionsFilterIntegration.ts
const LOW_QUALITY_TRANSACTIONS_FILTERS = [
	/GET \/node_modules\//,
	/GET \/favicon\.ico/,
	/GET \/@id\//,
	{ attributes: { [URL_PATH]: /\/__manifest/ } }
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
const lowQualityTransactionsFilterIntegration = defineIntegration(_lowQualityTransactionsFilterIntegration);
export { lowQualityTransactionsFilterIntegration };

//# sourceMappingURL=lowQualityTransactionsFilterIntegration.js.map