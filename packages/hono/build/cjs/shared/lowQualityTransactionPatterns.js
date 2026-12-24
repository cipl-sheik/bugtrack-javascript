// src/shared/lowQualityTransactionPatterns.ts
/**
* Patterns for low-quality transactions that should be filtered out.
* Covers e.g. browser noise (favicon) and Vite dev-server artifacts (`@hono/vite-dev-server`).
*/
const LOW_QUALITY_TRANSACTION_PATTERNS = [
	/\/node_modules\//,
	/\/favicon\.ico/,
	/\/@id\//,
	/\/@fs\//,
	/\/@vite\//
];
exports.LOW_QUALITY_TRANSACTION_PATTERNS = LOW_QUALITY_TRANSACTION_PATTERNS;

//# sourceMappingURL=lowQualityTransactionPatterns.js.map