let _bugtrack_core = require("@bugtrack/core");
// src/helpers.ts
/**
* Determines if the exception is an expected NestJS control flow error.
* - HttpException have getStatus and getResponse methods: https://github.com/nestjs/nest/blob/master/packages/microservices/exceptions/rpc-exception.ts
* - RpcException have getError and initMessage methods: https://github.com/nestjs/nest/blob/master/packages/common/exceptions/http.exception.ts
*
* We cannot use `instanceof HttpException` here because this file is imported
* from the main entry point (via decorators.ts), and importing @nestjs/common at that
* point would load it before OpenTelemetry instrumentation can patch it, breaking instrumentations.
*
* @returns `true` if the exception is expected and should not be reported to BugTrack, otherwise `false`.
*/
function isExpectedError(exception) {
	if (!(0, _bugtrack_core.isObjectLike)(exception)) return false;
	if (typeof exception.getStatus === "function" && typeof exception.getResponse === "function" && typeof exception.initMessage === "function") return true;
	if (isWsOrRpcException(exception)) return true;
	return false;
}
/**
* Determines if the exception is a WsException or RpcException, which have the same shape.
* Both have `getError()` and `initMessage()` methods.
*
* We use duck-typing to avoid importing from `@nestjs/websockets` or `@nestjs/microservices`.
*/
function isWsOrRpcException(exception) {
	if (!(0, _bugtrack_core.isObjectLike)(exception)) return false;
	return typeof exception.getError === "function" && typeof exception.initMessage === "function";
}
const REPORTS_EXCEPTIONS = Symbol.for("bugtrack.nestjs.reports_exceptions");
/** Marks the `catch` method of an exception filter that reports each exception itself. */
function markCatchReportsExceptions(catchMethod) {
	(0, _bugtrack_core.addNonEnumerableProperty)(catchMethod, REPORTS_EXCEPTIONS, true);
}
/**
* Whether `filter` is the `BugTrackGlobalFilter` or has a `catch` method with `@BugTrackExceptionCaptured()`.
*
* When such a filter calls `super.catch()`, the exception is already reported. The SDK cannot see that on a thrown
* primitive, because it can only mark objects as captured.
*/
function filterReportsExceptions(filter) {
	if (!(0, _bugtrack_core.isObjectLike)(filter)) return false;
	return filter.__BUGTRACK_INTERNAL__ === true || typeof filter.catch === "function" && REPORTS_EXCEPTIONS in filter.catch;
}
exports.filterReportsExceptions = filterReportsExceptions;
exports.isExpectedError = isExpectedError;
exports.isWsOrRpcException = isWsOrRpcException;
exports.markCatchReportsExceptions = markCatchReportsExceptions;

//# sourceMappingURL=helpers.js.map