let _nuxt_kit = require("@nuxt/kit");
// src/vendor/server-template.ts
/**
* Adds a virtual file that can be used within the Nuxt Nitro server build.
* Available in NuxtKit v4, so we are porting it here.
* https://github.com/nuxt/nuxt/blob/d6df732eec1a3bd442bdb325b0335beb7e10cd64/packages/kit/src/template.ts#L55-L62
*/
function addServerTemplate(template) {
	const nuxt = (0, _nuxt_kit.useNuxt)();
	if (template.filename) {
		nuxt.options.nitro.virtual = nuxt.options.nitro.virtual || {};
		nuxt.options.nitro.virtual[template.filename] = template.getContents;
	}
	return template;
}
exports.addServerTemplate = addServerTemplate;

//# sourceMappingURL=server-template.js.map