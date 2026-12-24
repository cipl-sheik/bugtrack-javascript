let node_fs = require("node:fs");
let node_path = require("node:path");
// src/vite/instrumentFile.ts
const ENV_FALLBACK_OPTIONS_FN = "() => undefined";
const OPTIONS_IMPORT_IDENTIFIER = "__BUGTRACK_OPTIONS_CALLBACK__";
const INSTRUMENT_FILE_BASENAME = "instrument.server";
const INSTRUMENT_FILE_EXTENSIONS = [
	"ts",
	"mts",
	"js",
	"mjs",
	"cjs"
];
/**
* Locate the conventional `instrument.server.*` module in `dir`. Returns its
* absolute path, or `undefined` when absent.
*/
function resolveInstrumentFile(dir) {
	for (const ext of INSTRUMENT_FILE_EXTENSIONS) {
		const candidate = (0, node_path.resolve)(dir, `${INSTRUMENT_FILE_BASENAME}.${ext}`);
		if ((0, node_fs.existsSync)(candidate)) return candidate;
	}
}
/**
* Build the `optionsFn` reference and `import` statement for the instrument
* module whose **default export** is the options callback
* `(env) => CloudflareOptions`.
*
* The import is emitted relative to `entryFilePath` because it is injected into
* the entry file's source, or as an absolute path with `absolute` when the entry is
* a virtual module without a directory of its own. The file extension is kept: extensionless specifiers
* only resolve for extensions in Vite's default `resolve.extensions` (which
* excludes `.cjs`), and keeping it makes our probe order authoritative when
* several `instrument.server.*` files coexist.
*/
function buildOptionsImport(entryFilePath, instrumentFilePath, { absolute = false } = {}) {
	let relativePath = absolute ? instrumentFilePath.replace(/\\/g, "/") : (0, node_path.relative)((0, node_path.dirname)(entryFilePath), instrumentFilePath).replace(/\\/g, "/");
	if (!absolute && !relativePath.startsWith(".")) relativePath = `./${relativePath}`;
	return {
		optionsFn: OPTIONS_IMPORT_IDENTIFIER,
		importStmt: `import ${OPTIONS_IMPORT_IDENTIFIER} from '${relativePath}';\n`
	};
}
exports.ENV_FALLBACK_OPTIONS_FN = ENV_FALLBACK_OPTIONS_FN;
exports.buildOptionsImport = buildOptionsImport;
exports.resolveInstrumentFile = resolveInstrumentFile;

//# sourceMappingURL=instrumentFile.js.map