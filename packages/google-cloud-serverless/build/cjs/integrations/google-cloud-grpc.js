let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_node = require("@bugtrack/node");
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
				const gaxModule = require("google-gax");
				(0, _bugtrack_core.fill)(gaxModule.GrpcClient.prototype, "createStub", wrapCreateStub);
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
const googleCloudGrpcIntegration = (0, _bugtrack_core.defineIntegration)(_googleCloudGrpcIntegration);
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
	(0, _bugtrack_core.fill)(stub, methodName, (orig) => (...args) => {
		const ret = orig.apply(stub, args);
		if (typeof ret?.on !== "function" || !SETUP_CLIENTS.has((0, _bugtrack_core.getClient)())) return ret;
		const span = (0, _bugtrack_node.startInactiveSpan)({
			name: `${callType} ${methodName}`,
			onlyIfParent: true,
			attributes: {
				[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.GRPC,
				[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.grpc.google_cloud",
				[_bugtrack_conventions_attributes.RPC_SYSTEM_NAME]: "grpc",
				[_bugtrack_conventions_attributes.RPC_SERVICE]: serviceIdentifier,
				[_bugtrack_conventions_attributes.RPC_METHOD]: methodName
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
exports.fillGrpcFunction = fillGrpcFunction;
exports.googleCloudGrpcIntegration = googleCloudGrpcIntegration;

//# sourceMappingURL=google-cloud-grpc.js.map