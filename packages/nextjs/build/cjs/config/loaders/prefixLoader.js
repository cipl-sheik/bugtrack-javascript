const require_runtime = require("../../_virtual/loaders/_rolldown/runtime.js");
let _bugtrack_core = require("@bugtrack/core");
let fs = require("fs");
let path = require("path");
fs = require_runtime.__toESM(fs);
path = require_runtime.__toESM(path);
// src/config/loaders/prefixLoader.ts
/**
* Inject templated code into the beginning of a module.
*
* Options:
*   - `templatePrefix`: The XXX in `XXXPrefixLoaderTemplate.ts`, to specify which template to use
*   - `replacements`: An array of tuples of the form `[<placeholder>, <replacementValue>]`, used for doing global
*        string replacement in the template. Note: The replacement is done sequentially, in the order in which the
*        replacement values are given. If any placeholder is a substring of any replacement value besides its own, make
*        sure to order the tuples in such a way as to avoid over-replacement.
*/
function prefixLoader(userCode) {
	const { templatePrefix, replacements } = "getOptions" in this ? this.getOptions() : this.query;
	const templatePath = path.resolve(__dirname, `../templates/${templatePrefix}PrefixLoaderTemplate.js`);
	this.addDependency(templatePath);
	let templateCode = fs.readFileSync(templatePath).toString();
	replacements.forEach(([placeholder, value]) => {
		const placeholderRegex = new RegExp((0, _bugtrack_core.escapeStringForRegex)(placeholder), "g");
		templateCode = templateCode.replace(placeholderRegex, value);
	});
	return `${templateCode}\n${userCode}`;
}
exports.default = prefixLoader;

//# sourceMappingURL=prefixLoader.js.map