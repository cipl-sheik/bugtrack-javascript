import { isObjectLike } from "@bugtrack/core";
import { isBuild } from "../utils/isBuild.js";
import { withErrorInstrumentation, withTracedServerSideDataFetcher } from "../utils/wrapperUtils.js";
// src/common/pages-router-instrumentation/wrapAppGetInitialPropsWithBugTrack.ts
/**
* Create a wrapped version of the user's exported `getInitialProps` function in
* a custom app ("_app.js").
*
* @param origAppGetInitialProps The user's `getInitialProps` function
* @param parameterizedRoute The page's parameterized route
* @returns A wrapped version of the function
*/
function wrapAppGetInitialPropsWithBugTrack(origAppGetInitialProps) {
	return new Proxy(origAppGetInitialProps, { apply: async (wrappingTarget, thisArg, args) => {
		if (isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context.ctx;
		const errorWrappedAppGetInitialProps = withErrorInstrumentation(wrappingTarget);
		if (req && res) {
			const { data: appGetInitialProps, bugtrackTrace, baggage } = await withTracedServerSideDataFetcher(errorWrappedAppGetInitialProps, req, res, {
				dataFetcherRouteName: "/_app",
				requestedRouteName: context.ctx.pathname,
				dataFetchingMethodName: "getInitialProps"
			}).apply(thisArg, args);
			if (isObjectLike(appGetInitialProps)) {
				if (!appGetInitialProps.pageProps) appGetInitialProps.pageProps = {};
				if (bugtrackTrace) appGetInitialProps.pageProps._bugtrackTraceData = bugtrackTrace;
				if (baggage) appGetInitialProps.pageProps._bugtrackBaggage = baggage;
			}
			return appGetInitialProps;
		} else return errorWrappedAppGetInitialProps.apply(thisArg, args);
	} });
}
export { wrapAppGetInitialPropsWithBugTrack };

//# sourceMappingURL=wrapAppGetInitialPropsWithBugTrack.js.map