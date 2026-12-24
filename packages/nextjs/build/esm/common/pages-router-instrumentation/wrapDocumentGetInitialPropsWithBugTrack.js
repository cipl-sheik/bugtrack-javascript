import { isBuild } from "../utils/isBuild.js";
import { withErrorInstrumentation, withTracedServerSideDataFetcher } from "../utils/wrapperUtils.js";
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
		if (isBuild()) return wrappingTarget.apply(thisArg, args);
		const [context] = args;
		const { req, res } = context;
		const errorWrappedGetInitialProps = withErrorInstrumentation(wrappingTarget);
		if (req && res) {
			const { data } = await withTracedServerSideDataFetcher(errorWrappedGetInitialProps, req, res, {
				dataFetcherRouteName: "/_document",
				requestedRouteName: context.pathname,
				dataFetchingMethodName: "getInitialProps"
			}).apply(thisArg, args);
			return data;
		} else return errorWrappedGetInitialProps.apply(thisArg, args);
	} });
}
export { wrapDocumentGetInitialPropsWithBugTrack };

//# sourceMappingURL=wrapDocumentGetInitialPropsWithBugTrack.js.map