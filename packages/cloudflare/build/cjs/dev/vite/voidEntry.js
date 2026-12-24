let _bugtrack_bundler_plugins_rewriter = require("@bugtrack/bundler-plugins/rewriter");
// src/vite/voidEntry.ts
const WORKFLOW_FACTORY = "__createWorkflowEntrypoint";
/** Names of the `export const X = __createWorkflowEntrypoint(...)` statements in the entry of a Void app. */
function voidWorkflowExports(ast) {
	const names = [];
	for (const node of ast.body) {
		if (node.type !== "ExportNamedDeclaration") continue;
		const { declaration } = node;
		for (const { id, init } of declaration?.declarations ?? []) if (id?.name && init && (0, _bugtrack_bundler_plugins_rewriter.isCallToMethod)(init, WORKFLOW_FACTORY)) names.push(id.name);
	}
	return names;
}
exports.voidWorkflowExports = voidWorkflowExports;

//# sourceMappingURL=voidEntry.js.map