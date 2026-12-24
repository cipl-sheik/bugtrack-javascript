import { Catch, Global, HttpException, Injectable, Logger, Module } from "@nestjs/common";
import { APP_INTERCEPTOR, BaseExceptionFilter } from "@nestjs/core";
import { BUGTRACK_OP, BUGTRACK_ORIGIN, WEBSOCKET_EVENT_NAME, WEBSOCKET_NAMESPACE } from "@bugtrack/conventions/attributes";
import { WEBSOCKET } from "@bugtrack/conventions/op";
import { SPAN_STATUS_ERROR, captureException, debug, getDefaultIsolationScope, getIsolationScope, isObjectLike, startNewTrace, startSpanManual, withIsolationScope } from "@bugtrack/core";
import { isExpectedError, isWsOrRpcException } from "./helpers.js";
import { instrumentObservable } from "./observable.js";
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
	const namespace = isObjectLike(options) ? options.namespace : void 0;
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
			return withIsolationScope((isolationScope) => {
				isolationScope.setTransactionName(transactionName);
				return startNewTrace(() => startSpanManual({
					name: transactionName,
					attributes: {
						[BUGTRACK_OP]: WEBSOCKET,
						[BUGTRACK_ORIGIN]: "auto.websocket.nestjs.interceptor",
						[WEBSOCKET_EVENT_NAME]: pattern,
						[WEBSOCKET_NAMESPACE]: namespace
					}
				}, (span) => {
					const markSpanAsFailed = (error) => {
						if (!isExpectedError(error)) span.setStatus({
							code: SPAN_STATUS_ERROR,
							message: "internal_error"
						});
					};
					try {
						const observable = next.handle();
						const instrumentedObservable = observable;
						instrumentedObservable.subscribe = new Proxy(instrumentedObservable.subscribe, { apply: (originalSubscribe, thisArgSubscribe, argsSubscribe) => {
							return withIsolationScope(isolationScope, () => originalSubscribe.apply(thisArgSubscribe, argsSubscribe));
						} });
						instrumentObservable(instrumentedObservable, span, markSpanAsFailed);
						return observable;
					} catch (error) {
						markSpanAsFailed(error);
						span.end();
						throw error;
					}
				}));
			});
		}
		if (getIsolationScope() === getDefaultIsolationScope()) {
			debug.warn("Isolation scope is still the default isolation scope, skipping setting transactionName.");
			return next.handle();
		}
		if (context.getType() === "http") {
			const req = context.switchToHttp().getRequest();
			if ("routeOptions" in req && req.routeOptions?.url) getIsolationScope().setTransactionName(`${(req.method || "GET").toUpperCase()} ${req.routeOptions.url}`);
			else if ("route" in req && req.route?.path) getIsolationScope().setTransactionName(`${(req.method || "GET").toUpperCase()} ${req.route.path}`);
		}
		return next.handle();
	}
};
Injectable()(BugTrackTracingInterceptor);
/**
* Global filter to handle exceptions and report them to BugTrack.
*/
var BugTrackGlobalFilter = class extends BaseExceptionFilter {
	constructor(..._args) {
		super(..._args);
		this.__BUGTRACK_INTERNAL__ = true;
		this._logger = new Logger("ExceptionsHandler");
	}
	/**
	* Catches exceptions and reports them to BugTrack unless they are expected errors.
	*/
	catch(exception, host) {
		const contextType = host.getType();
		if (contextType === "graphql" || contextType === "mcp") {
			if (exception instanceof HttpException) throw exception;
			if (exception instanceof Error) this._logger.error(exception.message, exception.stack);
			captureException(exception, { mechanism: {
				handled: false,
				type: `auto.${contextType}.nestjs.global_filter`
			} });
			throw exception;
		}
		if (contextType === "rpc") {
			if (exception instanceof HttpException) throw exception;
			if (!(exception instanceof Error)) {
				if (!isExpectedError(exception)) captureException(exception, { mechanism: {
					handled: false,
					type: "auto.rpc.nestjs.global_filter"
				} });
				throw exception;
			}
			if (!isExpectedError(exception)) captureException(exception, { mechanism: {
				handled: false,
				type: "auto.rpc.nestjs.global_filter"
			} });
			this._logger.warn("IMPORTANT: RpcException should be handled with a dedicated Rpc exception filter, not the generic BugTrackGlobalFilter");
			this._logger.error(exception.message, exception.stack);
			return;
		}
		if (contextType === "ws") {
			if (!isExpectedError(exception)) captureException(exception, { mechanism: {
				handled: false,
				type: "auto.ws.nestjs.global_filter"
			} });
			const client = host.switchToWs().getClient();
			if (isWsOrRpcException(exception)) {
				const result = exception.getError();
				const response = isObjectLike(result) ? result : {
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
		if (!isExpectedError(exception)) captureException(exception, { mechanism: {
			handled: false,
			type: "auto.http.nestjs.global_filter"
		} });
		return super.catch(exception, host);
	}
};
Catch()(BugTrackGlobalFilter);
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
Global()(BugTrackModule);
Module({ providers: [{
	provide: APP_INTERCEPTOR,
	useClass: BugTrackTracingInterceptor
}] })(BugTrackModule);
export { BugTrackGlobalFilter, BugTrackModule };

//# sourceMappingURL=setup.js.map