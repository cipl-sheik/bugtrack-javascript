import { isObjectLike } from "@bugtrack/core";
import { isBuild } from "../utils/isBuild.js";
import { withErrorInstrumentation, withTracedServerSideDataFetcher } from "../utils/wrapperUtils.js";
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
		if (isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetInitialProps = withErrorInstrumentation(wrappingTarget);
		if (req && res) {
			const { data: errorGetInitialProps, baggage, bugtrackTrace } = await withTracedServerSideDataFetcher(errorWrappedGetInitialProps, req, res, {
				dataFetcherRouteName: "/_error",
				requestedRouteName: context.pathname,
				dataFetchingMethodName: "getInitialProps"
			}).apply(thisArg, args);
			if (isObjectLike(errorGetInitialProps)) {
				if (bugtrackTrace) errorGetInitialProps._bugtrackTraceData = bugtrackTrace;
				if (baggage) errorGetInitialProps._bugtrackBaggage = baggage;
			}
			return errorGetInitialProps;
		} else return errorWrappedGetInitialProps.apply(thisArg, args);
	} });
}
export { wrapErrorGetInitialPropsWithBugTrack };

//# sourceMappingURL=wrapErrorGetInitialPropsWithBugTrack.js.map