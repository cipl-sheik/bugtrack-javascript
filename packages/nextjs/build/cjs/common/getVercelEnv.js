// src/common/getVercelEnv.ts
/**
* Browser counterpart of `getVercelEnv` from `@bugtrack/core`, reading the `NEXT_PUBLIC_` variants that Next.js exposes
* to the client. The variables must be referenced statically so Next.js can inline them at build time.
*/
function getClientVercelEnv() {
	return process.env.NEXT_PUBLIC_VERCEL_TARGET_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV || void 0;
}
exports.getClientVercelEnv = getClientVercelEnv;

//# sourceMappingURL=getVercelEnv.js.map