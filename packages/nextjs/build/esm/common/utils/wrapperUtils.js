import { captureException, getActiveSpan, getCurrentScope, getIsolationScope, getRootSpan, getTraceData } from "@bugtrack/core";
import { TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL } from "../span-attributes-with-logic-attached.js";
import { pagesRouterRequestToRequestData } from "./pagesRouterRequestToRequestData.js";
// src/common/utils/wrapperUtils.ts
/**
* Wraps a function that potentially throws. If it does, the error is passed to `captureException` and rethrown.
*
* Note: This function turns the wrapped function into an asynchronous one.
*/
function withErrorInstrumentation(origFunction) {
	return async function(...origFunctionArguments) {
		try {
			return await origFunction.apply(this, origFunctionArguments);
		} catch (e) {
			captureException(e, { mechanism: {
				handled: false,
				type: "auto.function.nextjs.wrapped",
				data: { function: origFunction.name }
			} });
			throw e;
		}
	};
}
/**
* Calls a server-side data fetching function (that takes a `req` and `res` object in its context) with tracing
* instrumentation. A transaction will be created for the incoming request (if it doesn't already exist) in addition to
* a span for the wrapped data fetching function.
*
* All of the above happens in an isolated domain, meaning all thrown errors will be associated with the correct span.
*
* @param origDataFetcher The data fetching method to call.
* @param origFunctionArguments The arguments to call the data fetching method with.
* @param req The data fetching function's request object.
* @param res The data fetching function's response object.
* @param options Options providing details for the created transaction and span.
* @returns what the data fetching method call returned.
*/
function withTracedServerSideDataFetcher(origDataFetcher, req, res, options) {
	return async function(...args) {
		const normalizedRequest = pagesRouterRequestToRequestData(req);
		getCurrentScope().setTransactionName(`${options.dataFetchingMethodName} (${options.dataFetcherRouteName})`);
		getIsolationScope().setSDKProcessingMetadata({ normalizedRequest });
		const span = getActiveSpan();
		if (span && options.requestedRouteName !== "/_error") getRootSpan(span).setAttribute(TRANSACTION_ATTR_BUGTRACK_ROUTE_BACKFILL, options.requestedRouteName);
		const { "bugtrack-trace": bugtrackTrace, baggage } = getTraceData();
		return {
			bugtrackTrace,
			baggage,
			data: await origDataFetcher.apply(this, args)
		};
	};
}
/**
* Call a data fetcher and trace it. Only traces the function if there is an active transaction on the scope.
*
* We only do the following until we move transaction creation into this function: When called, the wrapped function
* will also update the name of the active transaction with a parameterized route provided via the `options` argument.
*/
async function callDataFetcherTraced(origFunction, origFunctionArgs) {
	try {
		return await origFunction(...origFunctionArgs);
	} catch (e) {
		captureException(e, { mechanism: {
			handled: false,
			type: "auto.function.nextjs.data_fetcher"
		} });
		throw e;
	}
}
export { callDataFetcherTraced, withErrorInstrumentation, withTracedServerSideDataFetcher };

//# sourceMappingURL=wrapperUtils.js.map