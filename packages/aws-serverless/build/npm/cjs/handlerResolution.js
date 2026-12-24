const require_runtime = require("./_virtual/_rolldown/runtime.js");
let node_fs = require("node:fs");
let node_path = require("node:path");
node_fs = require_runtime.__toESM(node_fs);
node_path = require_runtime.__toESM(node_path);
// src/handlerResolution.ts
/**
* Parses a Lambda handler string (`<module-root>/<module>.<function-path>`) the same way
* the AWS Lambda runtime interface client does: the module name is the part of the
* basename up to the first dot, the function path is everything after it (and may itself
* contain dots for nested exports).
*
* @see https://github.com/aws/aws-lambda-nodejs-runtime-interface-client/blob/main/src/UserFunction.js
*/
function parseHandlerString(handlerString) {
	const basename = node_path.basename(handlerString);
	const moduleRoot = handlerString.substring(0, handlerString.length - basename.length);
	const match = basename.match(/^([^.]*)\.(.*)$/);
	if (!match?.[1] || !match[2]) return;
	return {
		moduleRoot,
		moduleName: match[1],
		functionPath: match[2]
	};
}
/**
* Resolves the handler module to a concrete file, mirroring the AWS Lambda runtime's
* probing order: extensionless file, then `.js` (ESM only when the nearest `package.json`
* declares `"type": "module"`), then `.mjs`, then `.cjs`.
*
* Extensionless files are always CJS: the runtime `require()`s them unconditionally,
* before its `"type": "module"` check (which only affects `.js` files), and Node cannot
* `import()` a file without an extension anyway.
*/
function resolveHandlerFile(taskRoot, moduleRoot, moduleName) {
	const basePath = node_path.resolve(taskRoot, moduleRoot, moduleName);
	if (isFile(basePath)) return {
		file: basePath,
		format: "cjs"
	};
	if (isFile(`${basePath}.js`)) return {
		file: `${basePath}.js`,
		format: hasTypeModulePackageJson(node_path.dirname(basePath)) ? "esm" : "cjs"
	};
	if (isFile(`${basePath}.mjs`)) return {
		file: `${basePath}.mjs`,
		format: "esm"
	};
	if (isFile(`${basePath}.cjs`)) return {
		file: `${basePath}.cjs`,
		format: "cjs"
	};
}
function isFile(filePath) {
	try {
		return node_fs.statSync(filePath).isFile();
	} catch {
		return false;
	}
}
/**
* Walks up from `dir` looking for the nearest `package.json`, mirroring the AWS runtime's
* ESM detection. The walk stops at the filesystem root or a `node_modules` boundary.
*/
function hasTypeModulePackageJson(dir) {
	let current = dir;
	while (true) {
		const packageJsonPath = node_path.join(current, "package.json");
		if (isFile(packageJsonPath)) try {
			return JSON.parse(node_fs.readFileSync(packageJsonPath, "utf-8")).type === "module";
		} catch {
			return false;
		}
		const parent = node_path.dirname(current);
		if (parent === current || node_path.basename(current) === "node_modules") return false;
		current = parent;
	}
}
exports.parseHandlerString = parseHandlerString;
exports.resolveHandlerFile = resolveHandlerFile;

//# sourceMappingURL=handlerResolution.js.map