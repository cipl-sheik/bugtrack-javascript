import * as origModule from "__BUGTRACK_NEXTJS_REQUEST_ASYNC_STORAGE_SHIM__";
import * as BugTrack from "@bugtrack/nextjs";
import * as serverComponentModule from "__BUGTRACK_WRAPPING_TARGET_FILE__";
export * from "__BUGTRACK_WRAPPING_TARGET_FILE__";
// src/config/templates/serverComponentWrapperTemplate.ts
const asyncStorageModule = { ...origModule };
const requestAsyncStorage = "workUnitAsyncStorage" in asyncStorageModule ? asyncStorageModule.workUnitAsyncStorage : "requestAsyncStorage" in asyncStorageModule ? asyncStorageModule.requestAsyncStorage : void 0;
const serverComponent = serverComponentModule.default;
let wrappedServerComponent;
if (typeof serverComponent === "function") wrappedServerComponent = new Proxy(serverComponent, { apply: (originalFunction, thisArg, args) => {
	let bugtrackTraceHeader = void 0;
	let baggageHeader = void 0;
	let headers = void 0;
	try {
		const requestAsyncStore = requestAsyncStorage?.getStore();
		bugtrackTraceHeader = requestAsyncStore?.headers.get("bugtrack-trace") ?? void 0;
		baggageHeader = requestAsyncStore?.headers.get("baggage") ?? void 0;
		headers = requestAsyncStore?.headers;
	} catch {}
	return BugTrack.wrapServerComponentWithBugTrack(originalFunction, {
		componentRoute: "__ROUTE__",
		componentType: "__COMPONENT_TYPE__",
		bugtrackTraceHeader,
		baggageHeader,
		headers
	}).apply(thisArg, args);
} });
else wrappedServerComponent = serverComponent;
const generateMetadata = serverComponentModule.generateMetadata ? BugTrack.wrapGenerationFunctionWithBugTrack(serverComponentModule.generateMetadata, {
	componentRoute: "__ROUTE__",
	componentType: "__COMPONENT_TYPE__",
	generationFunctionIdentifier: "generateMetadata",
	requestAsyncStorage
}) : void 0;
const generateImageMetadata = serverComponentModule.generateImageMetadata ? BugTrack.wrapGenerationFunctionWithBugTrack(serverComponentModule.generateImageMetadata, {
	componentRoute: "__ROUTE__",
	componentType: "__COMPONENT_TYPE__",
	generationFunctionIdentifier: "generateImageMetadata",
	requestAsyncStorage
}) : void 0;
const generateViewport = serverComponentModule.generateViewport ? BugTrack.wrapGenerationFunctionWithBugTrack(serverComponentModule.generateViewport, {
	componentRoute: "__ROUTE__",
	componentType: "__COMPONENT_TYPE__",
	generationFunctionIdentifier: "generateViewport",
	requestAsyncStorage
}) : void 0;
var serverComponentWrapperTemplate_default = wrappedServerComponent;
export { serverComponentWrapperTemplate_default as default, generateImageMetadata, generateMetadata, generateViewport };
