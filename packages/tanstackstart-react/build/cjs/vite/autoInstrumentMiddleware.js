let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
let _bugtrack_bundler_plugins_core = require("@bugtrack/bundler-plugins/core");
// src/vite/autoInstrumentMiddleware.ts
const BUGTRACK_MODULE = "@bugtrack/tanstackstart-react";
const WRAPPER = "wrapMiddlewaresWithBugTrack";
const SOURCE_FILE_REGEX = /\.(ts|tsx|js|jsx|mjs|mts)(\?|$)/;
const GLOBAL_MIDDLEWARE_KEYS = ["requestMiddleware", "functionMiddleware"];
/** `requestMiddleware` and `functionMiddleware` properties inside a `createStart(...)` call. */
const findGlobalSites = (ast, onSite) => {
	(0, _bugtrack_bundler_plugins_rewriter.walk)(ast, (node) => {
		if (!(0, _bugtrack_bundler_plugins_rewriter.isCallToMethod)(node, "createStart")) return;
		(0, _bugtrack_bundler_plugins_rewriter.walk)(node.arguments, (inner) => {
			const key = propertyKey(inner);
			const value = inner.value;
			if (key && value && GLOBAL_MIDDLEWARE_KEYS.includes(key)) onSite(key, value);
		});
	});
};
/** `middleware` properties, as route and handler options declare them. */
const findRouteSites = (ast, onSite) => {
	(0, _bugtrack_bundler_plugins_rewriter.walk)(ast, (node) => {
		const value = node.value;
		if (value && propertyKey(node) === "middleware") onSite("middleware", value);
	});
};
/** The argument of `.middleware(...)` calls, as `createServerFn()` chains make them. */
const findServerFnSites = (ast, onSite) => {
	(0, _bugtrack_bundler_plugins_rewriter.walk)(ast, (node) => {
		const call = node;
		const argument = call.arguments?.[0];
		if (argument && call.callee?.type === "MemberExpression" && (0, _bugtrack_bundler_plugins_rewriter.isCallToMethod)(node, "middleware") && call.arguments?.length === 1) onSite(".middleware(", argument);
	});
};
function propertyKey(node) {
	if (node.type !== "Property") return void 0;
	const property = node;
	return property.computed || !property.value ? void 0 : (0, _bugtrack_bundler_plugins_rewriter.exportedName)(property.key);
}
const TYPE_ONLY_WRAPPERS = /* @__PURE__ */ new Set([
	"ParenthesizedExpression",
	"TSAsExpression",
	"TSSatisfiesExpression",
	"TSTypeAssertion",
	"TSNonNullExpression"
]);
/** The expression inside wrappers such as `as const` and `satisfies`, which leave the value as it is. */
function unwrapTypeOnly(node) {
	let current = node;
	while (TYPE_ONLY_WRAPPERS.has(current.type)) {
		const inner = current.expression;
		if (!inner) break;
		current = inner;
	}
	return current;
}
/** Wraps each middleware array the finder reports, skipping values already wrapped. */
function wrapSites({ ast, id, state }, findSites, debug) {
	findSites(ast, (label, site) => {
		const value = unwrapTypeOnly(site);
		if ((0, _bugtrack_bundler_plugins_rewriter.isCallToMethod)(value, WRAPPER)) {
			state.report.alreadyWrapped.push(label);
			return;
		}
		if (value.type !== "ArrayExpression") return;
		if ((0, _bugtrack_bundler_plugins_rewriter.wrapArrayLiteral)(state, value, label, (names) => `${WRAPPER}({ ${names.join(", ")} })`) && debug) console.log(`[BugTrack] Auto-wrapping ${label} in ${id}`);
	});
}
const MANUAL_HINT = "To instrument these middlewares, use wrapMiddlewaresWithBugTrack() manually.";
/**
* The transform plugin of the SDK. All rules run on a module in one pass:
*
* - `requestMiddleware` and `functionMiddleware` arrays in `createStart()`
* - `middleware` arrays in `createFileRoute()` route definitions
* - `middleware` arrays in `createServerFn().middleware()` calls
* - React component annotation
*
* Returns `undefined` when no option turns a rule on.
*/
function makeTransformPlugin(options = {}) {
	const { debug = false, reactComponentAnnotation: annotation } = options;
	const autoInstrument = options.autoInstrument === void 0 ? { middleware: options.autoInstrumentMiddleware ?? true } : (0, _bugtrack_bundler_plugins_core.resolveAutoInstrument)(options.autoInstrument, { middleware: true });
	const rule = (name, contains, findSites) => ({
		name,
		include: {
			id: SOURCE_FILE_REGEX,
			contains
		},
		apply: (ctx) => {
			wrapSites(ctx, findSites, debug);
			if (ctx.state.needsImport && !(0, _bugtrack_bundler_plugins_rewriter.collectDeclaringStatements)(ctx.ast).has(WRAPPER)) (0, _bugtrack_bundler_plugins_rewriter.addImport)(ctx.state, ctx.ast, `import { ${WRAPPER} } from '${BUGTRACK_MODULE}';`);
		}
	});
	const rules = [...autoInstrument.middleware ? [
		rule("global-middleware", ["createStart("], findGlobalSites),
		rule("route-middleware", ["createFileRoute(", "middleware"], findRouteSites),
		rule("server-fn-middleware", ["createServerFn", ".middleware"], findServerFnSites)
	] : [], ...annotation?.enabled ? [(0, _bugtrack_bundler_plugins_rewriter.componentAnnotationRule)({ ignoredComponents: annotation.ignoredComponents })] : []];
	return (0, _bugtrack_bundler_plugins_rewriter.createTransformPlugin)("vite", rules, {
		mapNames: !!annotation?.enabled,
		logger: { warn: (message) => console.warn(message.includes("Could not auto-instrument") ? `${message} ${MANUAL_HINT} ` : message) }
	});
}
exports.makeTransformPlugin = makeTransformPlugin;

//# sourceMappingURL=autoInstrumentMiddleware.js.map