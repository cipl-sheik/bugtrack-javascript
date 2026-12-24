let _bugtrack_browser = require("@bugtrack/browser");
// src/normalizeStringifyValue.ts
/**
* Checks whether the given value is a Vue ViewModel (Vue 2 / Vue 3 component
* instance) or a Vue 3 `VNode`.
*
* The check is structural (not `instanceof`) because in Vue 3 the toString tag
* would read a custom `Symbol.toStringTag`, and we want a cheap, runtime-safe
* probe that works on either Vue version.
*/
function isVueViewModel(wat) {
	return !!(typeof wat === "object" && wat && (wat.__isVue || wat._isVue));
}
/**
* Checks whether the given value is a Vue ViewModel (Vue 2 / Vue 3 component
* instance) or a Vue 3 `VNode`.
*
* The check is structural (not `instanceof`) because in Vue 3 the toString tag
* would read a custom `Symbol.toStringTag`, and we want a cheap, runtime-safe
* probe that works on either Vue version.
*/
function isVNode(wat) {
	return !!(typeof wat === "object" && wat?.__v_isVNode);
}
function normalizeStringifyValue(value) {
	if (isVueViewModel(value)) return "[VueViewModel]";
	if (isVNode(value)) return "[VueVNode]";
	return (0, _bugtrack_browser.normalizeStringifyValue)(value);
}
exports.normalizeStringifyValue = normalizeStringifyValue;

//# sourceMappingURL=normalizeStringifyValue.js.map