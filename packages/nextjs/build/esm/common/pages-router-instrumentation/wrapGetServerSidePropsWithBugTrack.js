import { isObjectLike } from "@bugtrack/core";
import { isBuild } from "../utils/isBuild.js";
import { withErrorInstrumentation, withTracedServerSideDataFetcher } from "../utils/wrapperUtils.js";
// src/common/pages-router-instrumentation/wrapGetServerSidePropsWithBugTrack.ts
/**
* Create a wrapped version of the user's exported `getServerSideProps` function
*
* @param origGetServerSideProps The user's `getServerSideProps` function
* @param parameterizedRoute The page's parameterized route
* @returns A wrapped version of the function
*/
function wrapGetServerSidePropsWithBugTrack(origGetServerSideProps, parameterizedRoute) {
	return new Proxy(origGetServerSideProps, { apply: async (wrappingTarget, thisArg, args) => {
		if (isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetServerSideProps = withErrorInstrumentation(wrappingTarget);
		const { data: serverSideProps, baggage, bugtrackTrace } = await withTracedServerSideDataFetcher(errorWrappedGetServerSideProps, req, res, {
			dataFetcherRouteName: parameterizedRoute,
			requestedRouteName: parameterizedRoute,
			dataFetchingMethodName: "getServerSideProps"
		}).apply(thisArg, args);
		if (isObjectLike(serverSideProps) && "props" in serverSideProps) {
			if (bugtrackTrace) serverSideProps.props._bugtrackTraceData = bugtrackTrace;
			if (baggage) serverSideProps.props._bugtrackBaggage = baggage;
		}
		return serverSideProps;
	} });
}
export { wrapGetServerSidePropsWithBugTrack };

//# sourceMappingURL=wrapGetServerSidePropsWithBugTrack.js.map