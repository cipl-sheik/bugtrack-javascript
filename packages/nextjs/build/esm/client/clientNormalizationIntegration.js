import { defineIntegration } from "@bugtrack/core";
import { rewriteFramesIntegration as rewriteFramesIntegration$1 } from "@bugtrack/react";
// src/client/clientNormalizationIntegration.ts
const NEXTJS_INTERNAL_CHUNK_REGEX = /\/_next\/static\/(?:immutable\/)?chunks\/(?:(?:main-|main-app-|polyfills-|webpack-|framework-|framework\.)[0-9a-f]+|[0-9a-f]{8}[-.][0-9a-f]+|turbopack-[\w.~-]+)\.js(?:\?[^:]*)?(:\d+)*$/;
/**
* Normalizes the stack frame paths of client-side errors, so they match your uploaded source maps.
*/
const nextjsClientStackFrameNormalizationIntegration = defineIntegration(({ assetPrefix, basePath, rewriteFramesAssetPrefixPath, experimentalThirdPartyOriginStackFrames }) => {
	return {
		...rewriteFramesIntegration$1({ iteratee: (frame) => {
			if (experimentalThirdPartyOriginStackFrames) {
				const windowOrigin = typeof window !== "undefined" && window.location ? window.location.origin : "";
				if (frame.filename?.startsWith(windowOrigin) && !frame.filename.endsWith(".js")) return frame;
				if (assetPrefix) {
					if (frame.filename?.startsWith(assetPrefix)) frame.filename = frame.filename.replace(assetPrefix, "app://");
				} else if (basePath) try {
					const { origin: frameOrigin } = new URL(frame.filename);
					if (frameOrigin === windowOrigin) frame.filename = frame.filename?.replace(frameOrigin, "app://").replace(basePath, "");
				} catch {}
			} else try {
				const { origin } = new URL(frame.filename);
				frame.filename = frame.filename?.replace(origin, "app://").replace(rewriteFramesAssetPrefixPath, "");
			} catch {}
			if (experimentalThirdPartyOriginStackFrames) {
				if (frame.filename?.includes("/_next")) frame.filename = decodeURI(frame.filename);
			} else if (frame.filename?.startsWith("app:///_next")) frame.filename = decodeURI(frame.filename);
			if (frame.filename?.match(NEXTJS_INTERNAL_CHUNK_REGEX)) frame.in_app = false;
			return frame;
		} }),
		name: "NextjsClientStackFrameNormalization"
	};
});
export { nextjsClientStackFrameNormalizationIntegration };

//# sourceMappingURL=clientNormalizationIntegration.js.map