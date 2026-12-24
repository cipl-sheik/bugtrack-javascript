import { isObjectLike } from "@bugtrack/core";
import { isBuild } from "../utils/isBuild.js";
import { withErrorInstrumentation, withTracedServerSideDataFetcher } from "../utils/wrapperUtils.js";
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
		if (isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetInitialProps = withErrorInstrumentation(wrappingTarget);
		if (req && res) {
			const { data: initialProps, baggage, bugtrackTrace } = await withTracedServerSideDataFetcher(errorWrappedGetInitialProps, req, res, {
				dataFetcherRouteName: context.pathname,
				requestedRouteName: context.pathname,
				dataFetchingMethodName: "getInitialProps"
			}).apply(thisArg, args) ?? {};
			if (isObjectLike(initialProps)) {
				if (bugtrackTrace) initialProps._bugtrackTraceData = bugtrackTrace;
				if (baggage) initialProps._bugtrackBaggage = baggage;
			}
			return initialProps;
		} else return errorWrappedGetInitialProps.apply(thisArg, args);
	} });
}
export { wrapGetInitialPropsWithBugTrack };

//# sourceMappingURL=wrapGetInitialPropsWithBugTrack.js.map