const require_isBuild = require("../utils/isBuild.js");
const require_wrapperUtils = require("../utils/wrapperUtils.js");
// src/common/pages-router-instrumentation/wrapDocumentGetInitialPropsWithBugTrack.ts
/**
* Create a wrapped version of the user's exported `getInitialProps` function in
* a custom document ("_document.js").
*
* @param origDocumentGetInitialProps The user's `getInitialProps` function
* @param parameterizedRoute The page's parameterized route
* @returns A wrapped version of the function
*/
function wrapDocumentGetInitialPropsWithBugTrack(origDocumentGetInitialProps) {
	return new Proxy(origDocumentGetInitialProps, { apply: async (wrappingTarget, thisArg, args) => {
		if (require_isBuild.isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetInitialProps = require_wrapperUtils.withErrorInstrumentation(wrappingTarget);
		if (req && res) {
			const { data } = await require_wrapperUtils.withTracedServerSideDataFetcher(errorWrappedGetInitialProps, req, res, {
				dataFetcherRouteName: "/_document",
				requestedRouteName: context.pathname,
				dataFetchingMethodName: "getInitialProps"
			}).apply(thisArg, args);
			return data;
		} else return errorWrappedGetInitialProps.apply(thisArg, args);
	} });
}
exports.wrapDocumentGetInitialPropsWithBugTrack = wrapDocumentGetInitialPropsWithBugTrack;

//# sourceMappingURL=wrapDocumentGetInitialPropsWithBugTrack.js.map