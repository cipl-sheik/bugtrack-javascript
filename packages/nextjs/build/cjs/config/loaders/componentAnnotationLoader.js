let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
// src/config/loaders/componentAnnotationLoader.ts
const rewriters = /* @__PURE__ */ new Map();
const transformLoader = (0, _bugtrack_bundler_plugins_rewriter.createTransformLoader)(({ ignoredComponents = [] }) => {
	const key = JSON.stringify(ignoredComponents);
	let rewriter = rewriters.get(key);
	if (!rewriter) {
		rewriter = (0, _bugtrack_bundler_plugins_rewriter.createCallSiteRewriter)([(0, _bugtrack_bundler_plugins_rewriter.componentAnnotationRule)({ ignoredComponents })], { mapNames: true });
		rewriters.set(key, rewriter);
	}
	return rewriter;
});
/**
* Turbopack loader that annotates React components with `data-bugtrack-component`,
* `data-bugtrack-element`, and `data-bugtrack-source-file` attributes.
*
* This is the Turbopack equivalent of what `@bugtrack/bundler-plugins/webpack` does
* via the `reactComponentAnnotation` option.
*
* Options:
*   - `ignoredComponents`: List of component names to exclude from annotation.
*/
function componentAnnotationLoader(userCode, inputMap) {
	this.cacheable(false);
	transformLoader.call(this, userCode, inputMap);
}
exports.default = componentAnnotationLoader;

//# sourceMappingURL=componentAnnotationLoader.js.map