import { isBuild } from "../utils/isBuild.js";
import { callDataFetcherTraced, withErrorInstrumentation } from "../utils/wrapperUtils.js";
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
		if (isBuild()) return wrappingTarget.apply(thisArg, args);
		const errorWrappedGetStaticProps = withErrorInstrumentation(wrappingTarget);
		return callDataFetcherTraced(errorWrappedGetStaticProps, args);
	} });
}
export { wrapGetStaticPropsWithBugTrack };

//# sourceMappingURL=wrapGetStaticPropsWithBugTrack.js.map