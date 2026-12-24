let _bugtrack_core = require("@bugtrack/core");
const require_isBuild = require("../utils/isBuild.js");
const require_wrapperUtils = require("../utils/wrapperUtils.js");
// src/common/pages-router-instrumentation/wrapGetInitialPropsWithBugTrack.ts
/**
* Create a wrapped version of the user's exported `getInitialProps` function
*
* @param origGetInitialProps The user's `getInitialProps` function
* @param parameterizedRoute The page's parameterized route
* @returns A wrapped version of the function
*/
function wrapGetInitialPropsWithBugTrack(origGetInitialProps) {
	return new Proxy(origGetInitialProps, { apply: async (wrappingTarget, thisArg, args) => {
		if (require_isBuild.isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetInitialProps = require_wrapperUtils.withErrorInstrumentation(wrappingTarget);
		if (req && res) {
			const { data: initialProps, baggage, bugtrackTrace } = await require_wrapperUtils.withTracedServerSideDataFetcher(errorWrappedGetInitialProps, req, res, {
				dataFetcherRouteName: context.pathname,
				requestedRouteName: context.pathname,
				dataFetchingMethodName: "getInitialProps"
			}).apply(thisArg, args) ?? {};
			if ((0, _bugtrack_core.isObjectLike)(initialProps)) {
				if (bugtrackTrace) initialProps._bugtrackTraceData = bugtrackTrace;
				if (baggage) initialProps._bugtrackBaggage = baggage;
			}
			return initialProps;
		} else return errorWrappedGetInitialProps.apply(thisArg, args);
	} });
}
exports.wrapGetInitialPropsWithBugTrack = wrapGetInitialPropsWithBugTrack;

//# sourceMappingURL=wrapGetInitialPropsWithBugTrack.js.map