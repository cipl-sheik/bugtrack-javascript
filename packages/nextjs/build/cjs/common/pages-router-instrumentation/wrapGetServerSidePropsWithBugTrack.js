let _bugtrack_core = require("@bugtrack/core");
const require_isBuild = require("../utils/isBuild.js");
const require_wrapperUtils = require("../utils/wrapperUtils.js");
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
		if (require_isBuild.isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetServerSideProps = require_wrapperUtils.withErrorInstrumentation(wrappingTarget);
		const { data: serverSideProps, baggage, bugtrackTrace } = await require_wrapperUtils.withTracedServerSideDataFetcher(errorWrappedGetServerSideProps, req, res, {
			dataFetcherRouteName: parameterizedRoute,
			requestedRouteName: parameterizedRoute,
			dataFetchingMethodName: "getServerSideProps"
		}).apply(thisArg, args);
		if ((0, _bugtrack_core.isObjectLike)(serverSideProps) && "props" in serverSideProps) {
			if (bugtrackTrace) serverSideProps.props._bugtrackTraceData = bugtrackTrace;
			if (baggage) serverSideProps.props._bugtrackBaggage = baggage;
		}
		return serverSideProps;
	} });
}
exports.wrapGetServerSidePropsWithBugTrack = wrapGetServerSidePropsWithBugTrack;

//# sourceMappingURL=wrapGetServerSidePropsWithBugTrack.js.map