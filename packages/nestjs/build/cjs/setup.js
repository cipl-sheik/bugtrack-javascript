Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
let _nestjs_common = require("@nestjs/common");
let _nestjs_core = require("@nestjs/core");
let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
const require_helpers = require("./helpers.js");
const require_observable = require("./observable.js");
// src/setup.ts
const GATEWAY_OPTIONS = "websockets:gateway_options";
/**
* Socket.IO resolves regex and function namespaces to the concrete child namespace (e.g. `/tenant-42`),
* which would make span names high cardinality.
*/
function hasDynamicNamespace(context) {
	const R = Reflect;
	if (typeof R.getMetadata !== "function") return false;
	const options = R.getMetadata(GATEWAY_OPTIONS, context.getClass());
	const namespace = (0, _bugtrack_core.isObjectLike)(options) ? options.namespace : void 0;
	return namespace instanceof RegExp || typeof namespace === "function";
}
/**
* Note: We cannot use @ syntax to add the decorators, so we add them directly below the classes as function wrappers.
*/
/**
* Interceptor to add BugTrack tracing capabilities to Nest.js applications.
*/
var BugTrackTracingInterceptor = class {
	constructor() {
		this.__BUGTRACK_INTERNAL__ = true;
	}
	/**
	* Intercepts HTTP requests to set the transaction name for BugTrack tracing.
	*/
	intercept(context, next) {
		if (context.getType() === "ws") {
			const wsHost = context.switchToWs();
			const client = wsHost.getClient();
			const pattern = wsHost.getPattern();
			if (!pattern) return next.handle();
			const namespace = hasDynamicNamespace(context) ? void 0 : client?.nsp?.name;
			const transactionName = namespace ? `WS ${namespace} ${pattern}` : `WS ${pattern}`;
			return (0, _bugtrack_core.withIsolationScope)((isolationScope) => {
				isolationScope.setTransactionName(transactionName);
				return (0, _bugtrack_core.startNewTrace)(() => (0, _bugtrack_core.startSpanManual)({
					name: transactionName,
					attributes: {
						[_bugtrack_conventions_attributes.BUGTRACK_OP]: _bugtrack_conventions_op.WEBSOCKET,
						[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: "auto.websocket.nestjs.interceptor",
						[_bugtrack_conventions_attributes.WEBSOCKET_EVENT_NAME]: pattern,
						[_bugtrack_conventions_attributes.WEBSOCKET_NAMESPACE]: namespace
					}
				}, (span) => {
					const markSpanAsFailed = (error) => {
						if (!require_helpers.isExpectedError(error)) span.setStatus({
							code: _bugtrack_core.SPAN_STATUS_ERROR,
							message: "internal_error"
						});
					};
					try {
						const observable = next.handle();
						const instrumentedObservable = observable;
						instrumentedObservable.subscribe = new Proxy(instrumentedObservable.subscribe, { apply: (originalSubscribe, thisArgSubscribe, argsSubscribe) => {
							return (0, _bugtrack_core.withIsolationScope)(isolationScope, () => originalSubscribe.apply(thisArgSubscribe, argsSubscribe));
						} });
						require_observable.instrumentObservable(instrumentedObservable, span, markSpanAsFailed);
						return observable;
					} catch (error) {
						markSpanAsFailed(error);
						span.end();
						throw error;
					}
				}));
			});
		}
		if ((0, _bugtrack_core.getIsolationScope)() === (0, _bugtrack_core.getDefaultIsolationScope)()) {
			_bugtrack_core.debug.warn("Isolation scope is still the default isolation scope, skipping setting transactionName.");
			return next.handle();
		}
		if (context.getType() === "http") {
			const req = context.switchToHttp().getRequest();
			if ("routeOptions" in req && req.routeOptions?.url) (0, _bugtrack_core.getIsolationScope)().setTransactionName(`${(req.method || "GET").toUpperCase()} ${req.routeOptions.url}`);
			else if ("route" in req && req.route?.path) (0, _bugtrack_core.getIsolationScope)().setTransactionName(`${(req.method || "GET").toUpperCase()} ${req.route.path}`);
		}
		return next.handle();
	}
};
(0, _nestjs_common.Injectable)()(BugTrackTracingInterceptor);
/**
* Global filter to handle exceptions and report them to BugTrack.
*/
var BugTrackGlobalFilter = class extends _nestjs_core.BaseExceptionFilter {
	constructor(..._args) {
		super(..._args);
		this.__BUGTRACK_INTERNAL__ = true;
		this._logger = new _nestjs_common.Logger("ExceptionsHandler");
	}
	/**
	* Catches exceptions and reports them to BugTrack unless they are expected errors.
	*/
	catch(exception, host) {
		const contextType = host.getType();
		if (contextType === "graphql" || contextType === "mcp") {
			if (exception instanceof _nestjs_common.HttpException) throw exception;
			if (exception instanceof Error) this._logger.error(exception.message, exception.stack);
			(0, _bugtrack_core.captureException)(exception, { mechanism: {
				handled: false,
				type: `auto.${contextType}.nestjs.global_filter`
			} });
			throw exception;
		}
		if (contextType === "rpc") {
			if (exception instanceof _nestjs_common.HttpException) throw exception;
			if (!(exception instanceof Error)) {
				if (!require_helpers.isExpectedError(exception)) (0, _bugtrack_core.captureException)(exception, { mechanism: {
					handled: false,
					type: "auto.rpc.nestjs.global_filter"
				} });
				throw exception;
			}
			if (!require_helpers.isExpectedError(exception)) (0, _bugtrack_core.captureException)(exception, { mechanism: {
				handled: false,
				type: "auto.rpc.nestjs.global_filter"
			} });
			this._logger.warn("IMPORTANT: RpcException should be handled with a dedicated Rpc exception filter, not the generic BugTrackGlobalFilter");
			this._logger.error(exception.message, exception.stack);
			return;
		}
		if (contextType === "ws") {
			if (!require_helpers.isExpectedError(exception)) (0, _bugtrack_core.captureException)(exception, { mechanism: {
				handled: false,
				type: "auto.ws.nestjs.global_filter"
			} });
			const client = host.switchToWs().getClient();
			if (require_helpers.isWsOrRpcException(exception)) {
				const result = exception.getError();
				const response = (0, _bugtrack_core.isObjectLike)(result) ? result : {
					status: "error",
					message: result
				};
				client.emit?.("exception", response);
				return;
			}
			if (exception instanceof Error) this._logger.error(exception.message, exception.stack);
			client.emit?.("exception", {
				status: "error",
				message: "Internal server error"
			});
			return;
		}
		if (!require_helpers.isExpectedError(exception)) (0, _bugtrack_core.captureException)(exception, { mechanism: {
			handled: false,
			type: "auto.http.nestjs.global_filter"
		} });
		return super.catch(exception, host);
	}
};
(0, _nestjs_common.Catch)()(BugTrackGlobalFilter);
/**
* Set up a root module that can be injected in nest applications.
*/
var BugTrackModule = class BugTrackModule {
	/**
	* Configures the module as the root module in a Nest.js application.
	*/
	static forRoot() {
		return { module: BugTrackModule };
	}
};
(0, _nestjs_common.Global)()(BugTrackModule);
(0, _nestjs_common.Module)({ providers: [{
	provide: _nestjs_core.APP_INTERCEPTOR,
	useClass: BugTrackTracingInterceptor
}] })(BugTrackModule);
exports.BugTrackGlobalFilter = BugTrackGlobalFilter;
exports.BugTrackModule = BugTrackModule;

//# sourceMappingURL=setup.js.map