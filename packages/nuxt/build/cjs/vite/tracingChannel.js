let _nuxt_kit = require("@nuxt/kit");
// src/vite/tracingChannel.ts
const NITRO_CHANNEL_GROUPS_OFF = {
	srvx: false,
	h3: false,
	unstorage: false,
	db0: false
};
/**
* Turns on the `nuxt.*` tracing channels for `nuxtTracingChannelIntegration`.
* A `tracingChannel` value in the Nuxt config of the app wins.
*/
async function enableNuxtTracingChannels(nuxt, serverApi) {
	if (!await (0, _nuxt_kit.hasNuxtCompatibility)({ nuxt: ">=4.7.0" }, nuxt)) return;
	const layerConfigs = nuxt.options._layers.map((layer) => layer.config);
	const userValue = mergeLayerValues(layerConfigs.map((config) => config?.tracingChannel));
	const deprecatedUserValue = mergeLayerValues(layerConfigs.map((config) => config?.nitro?.tracingChannel));
	if (typeof userValue === "boolean" || typeof deprecatedUserValue === "boolean") return;
	if (!userValue && !deprecatedUserValue && nuxt.options.tracingChannel) return;
	nuxt.options.tracingChannel = {
		nuxt: true,
		...serverApi === "nitro3" && NITRO_CHANNEL_GROUPS_OFF,
		...userValue,
		...deprecatedUserValue
	};
}
/** Merges the layer values as Nuxt does. The first layer that sets a key wins, and the app is the first layer. */
function mergeLayerValues(values) {
	return values.reduce((merged, value) => {
		if (typeof merged === "object" && typeof value === "object") return {
			...value,
			...merged
		};
		return merged ?? value;
	}, void 0);
}
exports.enableNuxtTracingChannels = enableNuxtTracingChannels;

//# sourceMappingURL=tracingChannel.js.map