let rollup_parseAst = require("rollup/parseAst");
// src/config/loaders/defineIntegrationLoader.ts
const REWRITABLE_ARGUMENTS = /* @__PURE__ */ new Set([
	"Identifier",
	"ArrowFunctionExpression",
	"FunctionExpression"
]);
/**
* Moves the `defineIntegration(fn)` calls in the SDK's build output into an arrow,
* `(...args) => defineIntegration(fn)(...args)`, which records the options the same way.
*
* Turbopack's minifier cannot drop an unused `defineIntegration(fn)` call, so with `excludeTracing` it kept
* `browserTracingIntegration` and all the code it uses. It does drop an unused arrow.
*/
function defineIntegrationLoader(source) {
	if (!source.includes("defineIntegration")) return source;
	let ast;
	try {
		ast = (0, rollup_parseAst.parseAst)(source);
	} catch {
		return source;
	}
	const localNames = /* @__PURE__ */ new Set();
	for (const node of ast.body) {
		if (node.type !== "ImportDeclaration") continue;
		for (const specifier of node.specifiers) {
			const imported = specifier.imported;
			if (specifier.type === "ImportSpecifier" && imported?.name === "defineIntegration") localNames.add(specifier.local.name);
		}
	}
	if (localNames.size === 0) return source;
	const calls = [];
	const visit = (node) => {
		if (!isNode(node)) return;
		const callee = node.callee;
		if (node.type === "CallExpression" && callee?.type === "Identifier" && localNames.has(callee.name)) {
			if (REWRITABLE_ARGUMENTS.has(node.arguments[0]?.type ?? "")) calls.push(node);
			return;
		}
		for (const value of Object.values(node)) if (Array.isArray(value)) value.forEach(visit);
		else visit(value);
	};
	visit(ast);
	let result = source;
	for (const { start, end } of calls.sort((a, b) => b.start - a.start)) result = `${result.slice(0, start)}((...__bugtrackArgs) => ${source.slice(start, end)}(...__bugtrackArgs))${result.slice(end)}`;
	return result;
}
function isNode(value) {
	return typeof value === "object" && value !== null && typeof value.type === "string";
}
exports.default = defineIntegrationLoader;

//# sourceMappingURL=defineIntegrationLoader.js.map