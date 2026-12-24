const require_isBuild = require("../utils/isBuild.js");
const require_wrapperUtils = require("../utils/wrapperUtils.js");
// src/common/pages-router-instrumentation/wrapGetStaticPropsWithBugTrack.ts
/**
* Create a wrapped version of the user's exported `getStaticProps` function
*
* @param origGetStaticProps The user's `getStaticProps` function
* @param parameterizedRoute The page's parameterized route
* @returns A wrapped version of the function
*/
function wrapGetStaticPropsWithBugTrack(origGetStaticPropsa, _parameterizedRoute) {
	return new Proxy(origGetStaticPropsa, { apply: async (wrappingTarget, thisArg, args) => {
		if (require_isBuild.isBuild()) return wrappingTarget.apply(thisArg, args);
		const errorWrappedGetStaticProps = require_wrapperUtils.withErrorInstrumentation(wrappingTarget);
		return require_wrapperUtils.callDataFetcherTraced(errorWrappedGetStaticProps, args);
	} });
}
exports.wrapGetStaticPropsWithBugTrack = wrapGetStaticPropsWithBugTrack;

//# sourceMappingURL=wrapGetStaticPropsWithBugTrack.js.map