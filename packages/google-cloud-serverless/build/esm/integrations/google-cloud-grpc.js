import { __require } from "../_virtual/_rolldown/runtime.js";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, RPC_METHOD, RPC_SERVICE, RPC_SYSTEM_NAME } from "@bugtrack/conventions/attributes";
import { GRPC } from "@bugtrack/conventions/op";
import { defineIntegration, fill, getClient } from "@bugtrack/core";
import { startInactiveSpan } from "@bugtrack/node";
// src/integrations/google-cloud-grpc.ts
const SERVICE_PATH_REGEX = /^(\w+)\.googleapis.com$/;
const INTEGRATION_NAME = "GoogleCloudGrpc";
const SETUP_CLIENTS = /* @__PURE__ */ new WeakMap();
const _googleCloudGrpcIntegration = ((options = {}) => {
	const optional = options.optional || false;
	return {
		name: INTEGRATION_NAME,
		setupOnce() {
			try {
				const gaxModule = __require("google-gax");
				fill(gaxModule.GrpcClient.prototype, "createStub", wrapCreateStub);
			} catch (e) {
				if (!optional) throw e;
			}
		},
		setup(client) {
			SETUP_CLIENTS.set(client, true);
		}
	};
});
/**
* Adds tracing for requests to Google Cloud services made with gRPC-based Google Cloud client libraries.
*/
const googleCloudGrpcIntegration = defineIntegration(_googleCloudGrpcIntegration);
/** Returns a wrapped function that returns a stub with tracing enabled */
function wrapCreateStub(origCreate) {
	return async function(...args) {
		const servicePath = args[1]?.servicePath;
		if (servicePath == null || servicePath == void 0) return origCreate.apply(this, args);
		const serviceIdentifier = identifyService(servicePath);
		const stub = await origCreate.apply(this, args);
		for (const methodName of Object.keys(Object.getPrototypeOf(stub))) fillGrpcFunction(stub, serviceIdentifier, methodName);
		return stub;
	};
}
/** Patches the function in grpc stub to enable tracing */
function fillGrpcFunction(stub, serviceIdentifier, methodName) {
	const funcObj = stub[methodName];
	if (typeof funcObj !== "function") return;
	const callType = !funcObj.requestStream && !funcObj.responseStream ? "unary call" : funcObj.requestStream && !funcObj.responseStream ? "client stream" : !funcObj.requestStream && funcObj.responseStream ? "server stream" : "bidi stream";
	if (callType != "unary call") return;
	fill(stub, methodName, (orig) => (...args) => {
		const ret = orig.apply(stub, args);
		if (typeof ret?.on !== "function" || !SETUP_CLIENTS.has(getClient())) return ret;
		const span = startInactiveSpan({
			name: `${callType} ${methodName}`,
			onlyIfParent: true,
			attributes: {
				[BUGTRACK_OP]: GRPC,
				[BUGTRACK_ORIGIN]: "auto.grpc.google_cloud",
				[RPC_SYSTEM_NAME]: "grpc",
				[RPC_SERVICE]: serviceIdentifier,
				[RPC_METHOD]: methodName
			}
		});
		ret.on("status", () => {
			if (span) span.end();
		});
		return ret;
	});
}
/** Identifies service by its address */
function identifyService(servicePath) {
	return servicePath.match(SERVICE_PATH_REGEX)?.[1] || servicePath;
}
export { fillGrpcFunction, googleCloudGrpcIntegration };

//# sourceMappingURL=google-cloud-grpc.js.map