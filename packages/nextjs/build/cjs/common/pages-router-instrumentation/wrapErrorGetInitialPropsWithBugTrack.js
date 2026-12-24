let _bugtrack_core = require("@bugtrack/core");
const require_isBuild = require("../utils/isBuild.js");
const require_wrapperUtils = require("../utils/wrapperUtils.js");
// src/common/pages-router-instrumentation/wrapErrorGetInitialPropsWithBugTrack.ts
/**
* Create a wrapped version of the user's exported `getInitialProps` function in
* a custom error page ("_error.js").
*
* @param origErrorGetInitialProps The user's `getInitialProps` function
* @param parameterizedRoute The page's parameterized route
* @returns A wrapped version of the function
*/
function wrapErrorGetInitialPropsWithBugTrack(origErrorGetInitialProps) {
	return new Proxy(origErrorGetInitialProps, { apply: async (wrappingTarget, thisArg, args) => {
		if (require_isBuild.isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetInitialProps = require_wrapperUtils.withErrorInstrumentation(wrappingTarget);
		if (req && res) {
			const { data: errorGetInitialProps, baggage, bugtrackTrace } = await require_wrapperUtils.withTracedServerSideDataFetcher(errorWrappedGetInitialProps, req, res, {
				dataFetcherRouteName: "/_error",
				requestedRouteName: context.pathname,
				dataFetchingMethodName: "getInitialProps"
			}).apply(thisArg, args);
			if ((0, _bugtrack_core.isObjectLike)(errorGetInitialProps)) {
				if (bugtrackTrace) errorGetInitialProps._bugtrackTraceData = bugtrackTrace;
				if (baggage) errorGetInitialProps._bugtrackBaggage = baggage;
			}
			return errorGetInitialProps;
		} else return errorWrappedGetInitialProps.apply(thisArg, args);
	} });
}
exports.wrapErrorGetInitialPropsWithBugTrack = wrapErrorGetInitialPropsWithBugTrack;

//# sourceMappingURL=wrapErrorGetInitialPropsWithBugTrack.js.map