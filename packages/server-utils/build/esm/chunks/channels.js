import { t as DEBUG_BUILD } from "./shared-ai~index~index.no-diagnostic-channels~index.request-handler~integrations/nitro/runtimePlugin.js";
import { a as isDeno, i as isCloudflareWorkers, n as getOrchestrionInjectedModules, r as isBun } from "./runtime-detection.js";
import { i as getModuleNames, n as piAiConfig, t as piAiChannels } from "./shared-ai~index~index.no-diagnostic-channels~orchestrion/config/index~orchestrion/bundler/v~lgc3eia0.js";
import { ERROR_TYPE } from "@bugtrack/conventions/attributes";
import { GLOBAL_OBJ, SPAN_STATUS_ERROR, addNonEnumerableProperty, captureException, debug, getAsyncContextStrategy, getMainCarrier, hasTracingChannelBinding, isObjectLike, uniq, withActiveSpan } from "@bugtrack/core";
import * as nodeDiagnosticsChannel from "node:diagnostics_channel";
// src/tracing-channel.ts
const NOOP = () => {};
/** Runs a span-building callback so a throw inside it can never break the user's traced call. */
function safeChannelCallback(fn) {
	try {
		return fn();
	} catch (error) {
		DEBUG_BUILD && debug.warn("[instrumentation] error handling channel event", error);
		return;
	}
}
/**
* Bind a span and its lifecycle to a tracing channel so the span becomes the active async context
* for the traced operation and is ended when the operation completes.
*
* `getSpan` may return `undefined` to opt a payload out entirely: nothing is bound, no span is
* tracked, and the active context is left untouched. Use it for events that ride the same channel
* but should reuse the enclosing span instead of opening (and ending) their own — e.g. an agent
* loop's per-step events, where ending a freshly opened span would close the parent prematurely.
*
* A throw in `getSpan` or in a lifecycle option is caught and logged, so it cannot break the traced call,
* and the span still ends.
*
* Does nothing when the async context strategy has no tracing channel binding, because the span could
* not become the active context.
*/
function bindTracingChannelToSpan(channel, getSpan, opts) {
	if (!hasTracingChannelBinding()) {
		DEBUG_BUILD && debug.log("[TracingChannel] Could not access async context binding, not subscribing.");
		return {
			channel,
			unbind: NOOP
		};
	}
	const handle = bindSpanToChannelStore(channel, getSpan);
	const beforeSpanEnd = opts?.beforeSpanEnd;
	const deferSpanEnd = opts?.deferSpanEnd;
	const getErrorHint = (e) => {
		const captureError = opts?.captureError;
		return (typeof captureError === "function" ? safeChannelCallback(() => captureError(e)) : void 0) ?? { mechanism: {
			type: "auto.diagnostic_channels.bind_span",
			handled: false
		} };
	};
	const annotateSpanError = (span, error) => {
		if (opts?.captureError) captureException(error, getErrorHint(error));
		const { message, attributes } = getErrorInfo(error);
		span.setStatus({
			code: SPAN_STATUS_ERROR,
			message
		});
		span.setAttributes(attributes);
	};
	const makeDeferredEnd = (span, data) => {
		let ended = false;
		return (error) => {
			if (ended) return;
			ended = true;
			if (error !== void 0) {
				annotateSpanError(span, error);
				data.error = error;
			}
			endBoundSpan(data, beforeSpanEnd);
		};
	};
	const deferEnd = (data) => {
		const span = data._bugtrackSpan;
		return !!span && !!safeChannelCallback(() => deferSpanEnd?.({
			span,
			data,
			end: makeDeferredEnd(span, data)
		}));
	};
	const subscribers = {
		start: NOOP,
		asyncStart: NOOP,
		end(data) {
			if ("error" in data || "result" in data) {
				if (deferEnd(data)) return;
				endBoundSpan(data, beforeSpanEnd);
			}
		},
		error(data) {
			const span = data._bugtrackSpan;
			if (!span) return;
			annotateSpanError(span, data.error);
		},
		asyncEnd(data) {
			if (deferEnd(data)) return;
			endBoundSpan(data, beforeSpanEnd);
		}
	};
	handle.channel.subscribe(subscribers);
	return {
		channel: handle.channel,
		unbind: () => {
			handle.channel.unsubscribe(subscribers);
			handle.unbind();
		}
	};
}
/**
* Bind a span into the channel's async context so it becomes active for the traced operation,
* without managing its lifecycle. The primitive behind {@link bindTracingChannelToSpan}, which
* layers span-ending and error handling on top.
*
* `getSpan` may return `undefined` to leave the active context untouched for that payload.
*/
function bindSpanToChannelStore(channel, getSpan) {
	const binding = getAsyncContextStrategy(getMainCarrier()).getTracingChannelBinding?.();
	if (!binding) {
		DEBUG_BUILD && debug.log("[TracingChannel] Could not access async context binding.");
		return {
			channel,
			unbind: NOOP
		};
	}
	const asyncLocalStorage = binding.asyncLocalStorage;
	channel.start.bindStore(asyncLocalStorage, (data) => {
		data._bugtrackCallerStore = asyncLocalStorage.getStore();
		const span = safeChannelCallback(() => getSpan(data));
		if (!span) return data._bugtrackCallerStore;
		data._bugtrackSpan = span;
		return getStoreWithActiveSpan(asyncLocalStorage, span);
	});
	channel.asyncStart.bindStore(asyncLocalStorage, (data) => {
		return data._bugtrackCallerStore;
	});
	return {
		channel,
		unbind: () => {
			channel.start.unbindStore(asyncLocalStorage);
			channel.asyncStart.unbindStore(asyncLocalStorage);
		}
	};
}
function endBoundSpan(data, beforeSpanEnd) {
	const span = data._bugtrackSpan;
	if (!span) return;
	safeChannelCallback(() => beforeSpanEnd?.(span, data));
	span.end();
}
/**
* Best-effort message and attribute extraction for thrown/rejected values.
*/
function getErrorInfo(error) {
	const errorIsObject = isObjectLike(error);
	const raw = errorIsObject ? "message" in error ? error.message : void 0 : error;
	const message = raw ? String(raw) : void 0;
	const type = errorIsObject && "name" in error ? String(error.name) : "unknown";
	return {
		message,
		attributes: { [ERROR_TYPE]: type }
	};
}
function getStoreWithActiveSpan(asyncLocalStorage, span) {
	return withActiveSpan(span, () => {
		return asyncLocalStorage.getStore();
	});
}
// src/utils/diagnosticsChannel.ts
const keepChannelsReferenced = /* @__PURE__ */ isBun();
const channelsByName = /* @__PURE__ */ new Map();
const tracingChannelsByName = /* @__PURE__ */ new Map();
/** `diagnostics_channel.channel()`, with the returned channel kept referenced on Bun. */
const channel = /* @__PURE__ */ (() => keepChannelsReferenced ? (name) => {
	let result = channelsByName.get(name);
	if (!result) {
		result = nodeDiagnosticsChannel.channel(name);
		channelsByName.set(name, result);
	}
	return result;
} : nodeDiagnosticsChannel.channel)();
/** `diagnostics_channel.subscribe()`, on Bun on a channel kept referenced by {@link channel}. */
const subscribe = /* @__PURE__ */ (() => keepChannelsReferenced ? (name, onMessage) => {
	channel(name).subscribe(onMessage);
} : nodeDiagnosticsChannel.subscribe)();
/**
* `diagnostics_channel.tracingChannel()`, with the returned tracing channel (and so its five
* channels) kept referenced on Bun when it is created by name. `undefined` where the runtime has
* no `tracingChannel` (Node < 18.19), like the original export.
*/
const tracingChannel = /* @__PURE__ */ (() => keepChannelsReferenced && nodeDiagnosticsChannel.tracingChannel ? ((nameOrChannels) => {
	if (typeof nameOrChannels !== "string") return nodeDiagnosticsChannel.tracingChannel(nameOrChannels);
	let result = tracingChannelsByName.get(nameOrChannels);
	if (!result) {
		result = nodeDiagnosticsChannel.tracingChannel(nameOrChannels);
		tracingChannelsByName.set(nameOrChannels, result);
	}
	return result;
}) : nodeDiagnosticsChannel.tracingChannel)();
// src/orchestrion/config/aws-sdk.ts
const awsSdkConfig = [
	{
		channelName: "send",
		module: {
			name: "@smithy/core",
			versionRange: ">=3.24.0 <4",
			filePath: "dist-cjs/submodules/client/index.js"
		},
		functionQuery: {
			className: "Client",
			methodName: "send",
			kind: "Async"
		}
	},
	{
		channelName: "send",
		module: {
			name: "@smithy/smithy-client",
			versionRange: ">=1.0.3 <5",
			filePath: "dist-cjs/index.js"
		},
		functionQuery: {
			className: "Client",
			methodName: "send",
			kind: "Async"
		}
	},
	{
		channelName: "send",
		module: {
			name: "@aws-sdk/smithy-client",
			versionRange: "^3.1.0",
			filePath: "dist-cjs/index.js"
		},
		functionQuery: {
			className: "Client",
			methodName: "send",
			kind: "Async"
		}
	}
];
const awsSdkModuleNames = /* @__PURE__ */ getModuleNames(awsSdkConfig);
const awsSdkChannels = {
	AWS_SMITHY_CORE_SEND: "orchestrion:@smithy/core:send",
	AWS_SMITHY_CLIENT_SEND: "orchestrion:@smithy/smithy-client:send",
	AWS_SDK_SMITHY_CLIENT_SEND: "orchestrion:@aws-sdk/smithy-client:send"
};
// src/orchestrion/config/amqplib.ts
const module$6 = {
	name: "amqplib",
	versionRange: ">=0.5.5 <3"
};
const amqplibConfig = /* @__PURE__ */ (() => [
	...["lib/channel_model.js", "lib/callback_model.js"].flatMap((filePath) => [
		{
			channelName: "publish",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "Channel",
				methodName: "publish",
				kind: "Sync"
			}
		},
		{
			channelName: "confirmPublish",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "ConfirmChannel",
				methodName: "publish",
				kind: "Callback"
			}
		},
		{
			channelName: "consume",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "Channel",
				methodName: "consume",
				kind: "Sync"
			}
		},
		{
			channelName: "ack",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "Channel",
				methodName: "ack",
				kind: "Sync"
			}
		},
		{
			channelName: "nack",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "Channel",
				methodName: "nack",
				kind: "Sync"
			}
		},
		{
			channelName: "reject",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "Channel",
				methodName: "reject",
				kind: "Sync"
			}
		},
		{
			channelName: "ackAll",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "Channel",
				methodName: "ackAll",
				kind: "Sync"
			}
		},
		{
			channelName: "nackAll",
			module: {
				...module$6,
				filePath
			},
			functionQuery: {
				className: "Channel",
				methodName: "nackAll",
				kind: "Sync"
			}
		}
	]),
	{
		channelName: "registerConsumer",
		module: {
			...module$6,
			filePath: "lib/channel.js"
		},
		functionQuery: {
			className: "BaseChannel",
			methodName: "registerConsumer",
			kind: "Sync"
		}
	},
	{
		channelName: "dispatch",
		module: {
			...module$6,
			filePath: "lib/channel.js"
		},
		functionQuery: {
			className: "BaseChannel",
			methodName: "dispatchMessage",
			kind: "Sync"
		}
	},
	{
		channelName: "connect",
		module: {
			...module$6,
			filePath: "lib/connect.js"
		},
		functionQuery: {
			functionName: "connect",
			kind: "Callback"
		}
	}
])();
const amqplibModuleNames = /* @__PURE__ */ getModuleNames(amqplibConfig);
const amqplibChannels = {
	AMQPLIB_PUBLISH: "orchestrion:amqplib:publish",
	AMQPLIB_CONFIRM_PUBLISH: "orchestrion:amqplib:confirmPublish",
	AMQPLIB_CONSUME: "orchestrion:amqplib:consume",
	AMQPLIB_REGISTER_CONSUMER: "orchestrion:amqplib:registerConsumer",
	AMQPLIB_DISPATCH: "orchestrion:amqplib:dispatch",
	AMQPLIB_ACK: "orchestrion:amqplib:ack",
	AMQPLIB_NACK: "orchestrion:amqplib:nack",
	AMQPLIB_REJECT: "orchestrion:amqplib:reject",
	AMQPLIB_ACK_ALL: "orchestrion:amqplib:ackAll",
	AMQPLIB_NACK_ALL: "orchestrion:amqplib:nackAll",
	AMQPLIB_CONNECT: "orchestrion:amqplib:connect"
};
// src/orchestrion/config/anthropic-ai.ts
const anthropicAiConfig = /* @__PURE__ */ (() => [
	...["resources/messages/messages.js", "resources/messages/messages.mjs"].map((filePath) => ({
		channelName: "chat",
		module: {
			name: "@anthropic-ai/sdk",
			versionRange: ">=0.19.2 <2",
			filePath
		},
		functionQuery: {
			className: "Messages",
			methodName: "create",
			kind: "Sync"
		}
	})),
	...["resources/completions.js", "resources/completions.mjs"].map((filePath) => ({
		channelName: "chat",
		module: {
			name: "@anthropic-ai/sdk",
			versionRange: ">=0.19.2 <1",
			filePath
		},
		functionQuery: {
			className: "Completions",
			methodName: "create",
			kind: "Sync"
		}
	})),
	...["resources/beta/messages/messages.js", "resources/beta/messages/messages.mjs"].map((filePath) => ({
		channelName: "chat",
		module: {
			name: "@anthropic-ai/sdk",
			versionRange: ">=0.19.2 <2",
			filePath
		},
		functionQuery: {
			className: "Messages",
			methodName: "create",
			kind: "Sync"
		}
	})),
	...["resources/messages/messages.js", "resources/messages/messages.mjs"].map((filePath) => ({
		channelName: "messages-stream",
		module: {
			name: "@anthropic-ai/sdk",
			versionRange: ">=0.19.2 <2",
			filePath
		},
		functionQuery: {
			className: "Messages",
			methodName: "stream",
			kind: "Sync"
		}
	})),
	...["resources/beta/messages/messages.js", "resources/beta/messages/messages.mjs"].map((filePath) => ({
		channelName: "tool-runner",
		module: {
			name: "@anthropic-ai/sdk",
			versionRange: ">=0.63.0 <2",
			filePath
		},
		functionQuery: {
			className: "Messages",
			methodName: "toolRunner",
			kind: "Sync"
		}
	})),
	...["lib/tools/SessionToolRunner.js", "lib/tools/SessionToolRunner.mjs"].map((filePath) => ({
		channelName: "session-tool-runner",
		module: {
			name: "@anthropic-ai/sdk",
			versionRange: ">=0.97.0 <2",
			filePath
		},
		functionQuery: { className: "SessionToolRunner" }
	})),
	...["lib/BetaMessageStream.js", "lib/BetaMessageStream.mjs"].map((filePath) => ({
		channelName: "thread-stream",
		module: {
			name: "@anthropic-ai/sdk",
			versionRange: ">=1.2.0 <2",
			filePath
		},
		functionQuery: {
			className: "BetaMessageStream",
			methodName: "_start",
			kind: "Sync"
		}
	}))
])();
const anthropicAiModuleNames = /* @__PURE__ */ getModuleNames(anthropicAiConfig);
const anthropicAiChannels = {
	ANTHROPIC_CHAT: "orchestrion:@anthropic-ai/sdk:chat",
	ANTHROPIC_MESSAGES_STREAM: "orchestrion:@anthropic-ai/sdk:messages-stream",
	ANTHROPIC_TOOL_RUNNER: "orchestrion:@anthropic-ai/sdk:tool-runner",
	ANTHROPIC_SESSION_TOOL_RUNNER: "orchestrion:@anthropic-ai/sdk:session-tool-runner",
	ANTHROPIC_THREAD_STREAM: "orchestrion:@anthropic-ai/sdk:thread-stream"
};
// src/orchestrion/config/clickhouse.ts
const METHODS$1 = [
	"query",
	"command",
	"exec",
	"insert"
];
const MODULES = [
	{
		name: "@clickhouse/client-common",
		versionRange: ">=1.1.0 <1.23.0",
		filePath: "dist/client.js"
	},
	{
		name: "@clickhouse/client",
		versionRange: ">=1.23.0 <2",
		filePath: "dist/common/client.js"
	},
	{
		name: "@clickhouse/client-web",
		versionRange: ">=1.23.0 <2",
		filePath: "dist/common/client.js"
	}
];
const clickhouseConfig = /* @__PURE__ */ (() => MODULES.flatMap((module) => METHODS$1.map((methodName) => ({
	channelName: methodName,
	module,
	functionQuery: {
		className: "ClickHouseClient",
		methodName,
		kind: "Async"
	}
}))))();
const clickhouseModuleNames = /* @__PURE__ */ getModuleNames(clickhouseConfig);
const clickhouseChannels = {
	CLICKHOUSE_QUERY: "orchestrion:@clickhouse/client:query",
	CLICKHOUSE_COMMAND: "orchestrion:@clickhouse/client:command",
	CLICKHOUSE_EXEC: "orchestrion:@clickhouse/client:exec",
	CLICKHOUSE_INSERT: "orchestrion:@clickhouse/client:insert",
	CLICKHOUSE_WEB_QUERY: "orchestrion:@clickhouse/client-web:query",
	CLICKHOUSE_WEB_COMMAND: "orchestrion:@clickhouse/client-web:command",
	CLICKHOUSE_WEB_EXEC: "orchestrion:@clickhouse/client-web:exec",
	CLICKHOUSE_WEB_INSERT: "orchestrion:@clickhouse/client-web:insert",
	CLICKHOUSE_COMMON_QUERY: "orchestrion:@clickhouse/client-common:query",
	CLICKHOUSE_COMMON_COMMAND: "orchestrion:@clickhouse/client-common:command",
	CLICKHOUSE_COMMON_EXEC: "orchestrion:@clickhouse/client-common:exec",
	CLICKHOUSE_COMMON_INSERT: "orchestrion:@clickhouse/client-common:insert"
};
// src/orchestrion/config/cron.ts
const cronConfig = [{
	channelName: "cronJobConstructor",
	module: {
		name: "cron",
		versionRange: ">=4.3.0 <6",
		filePath: "dist/job.js"
	},
	functionQuery: { className: "CronJob" }
}, {
	channelName: "cronJobSetTime",
	module: {
		name: "cron",
		versionRange: ">=4.3.0 <6",
		filePath: "dist/job.js"
	},
	functionQuery: {
		className: "CronJob",
		methodName: "setTime",
		kind: "Sync"
	}
}];
const cronModuleNames = /* @__PURE__ */ getModuleNames(cronConfig);
const cronChannels = {
	CRON_JOB_CONSTRUCTOR: "orchestrion:cron:cronJobConstructor",
	CRON_JOB_SET_TIME: "orchestrion:cron:cronJobSetTime"
};
// src/orchestrion/config/dataloader.ts
const module$5 = {
	name: "dataloader",
	versionRange: ">=2.0.0 <3",
	filePath: "index.js"
};
const dataloaderConfig = [
	{
		channelName: "construct",
		module: module$5,
		functionQuery: {
			functionName: "DataLoader",
			kind: "Sync"
		}
	},
	{
		channelName: "load",
		module: module$5,
		functionQuery: {
			expressionName: "load",
			kind: "Async"
		}
	},
	{
		channelName: "loadMany",
		module: module$5,
		functionQuery: {
			expressionName: "loadMany",
			kind: "Async"
		}
	},
	{
		channelName: "prime",
		module: module$5,
		functionQuery: {
			expressionName: "prime",
			kind: "Sync"
		}
	},
	{
		channelName: "clear",
		module: module$5,
		functionQuery: {
			expressionName: "clear",
			kind: "Sync"
		}
	},
	{
		channelName: "clearAll",
		module: module$5,
		functionQuery: {
			expressionName: "clearAll",
			kind: "Sync"
		}
	}
];
const dataloaderChannels = {
	DATALOADER_CONSTRUCT: "orchestrion:dataloader:construct",
	DATALOADER_LOAD: "orchestrion:dataloader:load",
	DATALOADER_LOAD_MANY: "orchestrion:dataloader:loadMany",
	DATALOADER_PRIME: "orchestrion:dataloader:prime",
	DATALOADER_CLEAR: "orchestrion:dataloader:clear",
	DATALOADER_CLEAR_ALL: "orchestrion:dataloader:clearAll"
};
// src/orchestrion/config/express.ts
const expressConfig = [
	{
		channelName: "handle",
		module: {
			name: "express",
			versionRange: ">=4.0.0 <5",
			filePath: "lib/router/layer.js"
		},
		functionQuery: {
			expressionName: "handle_request",
			kind: "Callback"
		}
	},
	{
		channelName: "handle",
		module: {
			name: "router",
			versionRange: ">=2.0.0 <3",
			filePath: "lib/layer.js"
		},
		functionQuery: {
			expressionName: "handleRequest",
			kind: "Callback"
		}
	},
	{
		channelName: "register",
		module: {
			name: "express",
			versionRange: ">=4.0.0 <5",
			filePath: "lib/router/index.js"
		},
		functionQuery: {
			expressionName: "route",
			kind: "Sync"
		}
	},
	{
		channelName: "register",
		module: {
			name: "express",
			versionRange: ">=4.0.0 <5",
			filePath: "lib/router/index.js"
		},
		functionQuery: {
			expressionName: "use",
			kind: "Sync"
		}
	},
	{
		channelName: "register",
		module: {
			name: "router",
			versionRange: ">=2.0.0 <3",
			filePath: "index.js"
		},
		functionQuery: {
			expressionName: "route",
			kind: "Sync"
		}
	},
	{
		channelName: "register",
		module: {
			name: "router",
			versionRange: ">=2.0.0 <3",
			filePath: "index.js"
		},
		functionQuery: {
			expressionName: "use",
			kind: "Sync"
		}
	}
];
const expressModuleNames = /* @__PURE__ */ getModuleNames(expressConfig);
const expressChannels = {
	EXPRESS_HANDLE: "orchestrion:express:handle",
	ROUTER_HANDLE: "orchestrion:router:handle",
	EXPRESS_REGISTER: "orchestrion:express:register",
	ROUTER_REGISTER: "orchestrion:router:register"
};
// src/orchestrion/config/firebase.ts
const FIRESTORE_VERSION_RANGE = ">=3.0.0 <5";
const FIRESTORE_FILE = /dist\/lite\/(index|common-[^/]+)\.node\.(cjs\.js|mjs)$/;
const FIRESTORE_OPERATIONS = [
	{
		functionName: "addDoc",
		channelName: "add-doc"
	},
	{
		functionName: "getDocs",
		channelName: "get-docs"
	},
	{
		functionName: "setDoc",
		channelName: "set-doc"
	},
	{
		functionName: "deleteDoc",
		channelName: "delete-doc"
	}
];
const FUNCTIONS_VERSION_RANGE = ">=6.0.0 <7";
const FUNCTIONS_TRIGGERS = [
	{
		file: "lib/v2/providers/https.js",
		functionName: "onRequest",
		channelName: "http-request"
	},
	{
		file: "lib/v2/providers/https.js",
		functionName: "onCall",
		channelName: "http-call"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentCreated",
		channelName: "firestore-created"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentCreatedWithAuthContext",
		channelName: "firestore-created"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentUpdated",
		channelName: "firestore-updated"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentUpdatedWithAuthContext",
		channelName: "firestore-updated"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentDeleted",
		channelName: "firestore-deleted"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentDeletedWithAuthContext",
		channelName: "firestore-deleted"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentWritten",
		channelName: "firestore-written"
	},
	{
		file: "lib/v2/providers/firestore.js",
		functionName: "onDocumentWrittenWithAuthContext",
		channelName: "firestore-written"
	},
	{
		file: "lib/v2/providers/scheduler.js",
		functionName: "onSchedule",
		channelName: "scheduler"
	},
	{
		file: "lib/v2/providers/storage.js",
		functionName: "onObjectFinalized",
		channelName: "storage-finalized"
	},
	{
		file: "lib/v2/providers/storage.js",
		functionName: "onObjectArchived",
		channelName: "storage-archived"
	},
	{
		file: "lib/v2/providers/storage.js",
		functionName: "onObjectDeleted",
		channelName: "storage-deleted"
	},
	{
		file: "lib/v2/providers/storage.js",
		functionName: "onObjectMetadataUpdated",
		channelName: "storage-metadata-updated"
	}
];
const firebaseConfig = /* @__PURE__ */ (() => [...FIRESTORE_OPERATIONS.map(({ functionName, channelName }) => ({
	channelName,
	module: {
		name: "@firebase/firestore",
		versionRange: FIRESTORE_VERSION_RANGE,
		filePath: FIRESTORE_FILE
	},
	functionQuery: {
		functionName,
		kind: "Auto"
	}
})), ...FUNCTIONS_TRIGGERS.map(({ file, functionName, channelName }) => ({
	channelName,
	module: {
		name: "firebase-functions",
		versionRange: FUNCTIONS_VERSION_RANGE,
		filePath: file
	},
	functionQuery: {
		functionName,
		kind: "Sync"
	}
}))])();
const firebaseModuleNames = /* @__PURE__ */ getModuleNames(firebaseConfig);
const firebaseChannels = {
	FIREBASE_FIRESTORE_ADD_DOC: "orchestrion:@firebase/firestore:add-doc",
	FIREBASE_FIRESTORE_GET_DOCS: "orchestrion:@firebase/firestore:get-docs",
	FIREBASE_FIRESTORE_SET_DOC: "orchestrion:@firebase/firestore:set-doc",
	FIREBASE_FIRESTORE_DELETE_DOC: "orchestrion:@firebase/firestore:delete-doc",
	FIREBASE_FUNCTIONS_HTTP_REQUEST: "orchestrion:firebase-functions:http-request",
	FIREBASE_FUNCTIONS_HTTP_CALL: "orchestrion:firebase-functions:http-call",
	FIREBASE_FUNCTIONS_FIRESTORE_CREATED: "orchestrion:firebase-functions:firestore-created",
	FIREBASE_FUNCTIONS_FIRESTORE_UPDATED: "orchestrion:firebase-functions:firestore-updated",
	FIREBASE_FUNCTIONS_FIRESTORE_DELETED: "orchestrion:firebase-functions:firestore-deleted",
	FIREBASE_FUNCTIONS_FIRESTORE_WRITTEN: "orchestrion:firebase-functions:firestore-written",
	FIREBASE_FUNCTIONS_SCHEDULER: "orchestrion:firebase-functions:scheduler",
	FIREBASE_FUNCTIONS_STORAGE_FINALIZED: "orchestrion:firebase-functions:storage-finalized",
	FIREBASE_FUNCTIONS_STORAGE_ARCHIVED: "orchestrion:firebase-functions:storage-archived",
	FIREBASE_FUNCTIONS_STORAGE_DELETED: "orchestrion:firebase-functions:storage-deleted",
	FIREBASE_FUNCTIONS_STORAGE_METADATA_UPDATED: "orchestrion:firebase-functions:storage-metadata-updated"
};
// src/orchestrion/config/generic-pool.ts
const genericPoolConfig = [{
	channelName: "acquire",
	module: {
		name: "generic-pool",
		versionRange: ">=3.0.0 <4",
		filePath: "lib/Pool.js"
	},
	functionQuery: {
		className: "Pool",
		methodName: "acquire",
		kind: "Auto"
	}
}, {
	channelName: "acquire",
	module: {
		name: "generic-pool",
		versionRange: ">=2.4.0 <3",
		filePath: "lib/generic-pool.js"
	},
	functionQuery: {
		expressionName: "acquire",
		kind: "Callback"
	}
}];
const genericPoolModuleNames = /* @__PURE__ */ getModuleNames(genericPoolConfig);
const genericPoolChannels = { GENERIC_POOL_ACQUIRE: "orchestrion:generic-pool:acquire" };
// src/orchestrion/config/google-genai.ts
const NODE_DIST_FILES = [
	"dist/node/index.js",
	"dist/node/index.mjs",
	"dist/node/index.cjs"
];
const googleGenAiConfig = /* @__PURE__ */ (() => [
	...NODE_DIST_FILES.flatMap((filePath) => ["generateContent", "generateContentStream"].map((expressionName) => ({
		channelName: "generate-content",
		module: {
			name: "@google/genai",
			versionRange: ">=0.10.0 <4",
			filePath
		},
		functionQuery: {
			expressionName,
			kind: "Auto"
		}
	}))),
	...NODE_DIST_FILES.map((filePath) => ({
		channelName: "embed-content",
		module: {
			name: "@google/genai",
			versionRange: ">=0.10.0 <4",
			filePath
		},
		functionQuery: {
			className: "Models",
			methodName: "embedContent",
			kind: "Auto"
		}
	})),
	...NODE_DIST_FILES.flatMap((filePath) => ["sendMessage", "sendMessageStream"].map((methodName) => ({
		channelName: "chat",
		module: {
			name: "@google/genai",
			versionRange: ">=0.10.0 <4",
			filePath
		},
		functionQuery: {
			className: "Chat",
			methodName,
			kind: "Auto"
		}
	}))),
	...NODE_DIST_FILES.map((filePath) => ({
		channelName: "decide",
		module: {
			name: "@google/genai",
			versionRange: ">=3.2.0 <4",
			filePath
		},
		functionQuery: {
			className: "GeminiNextGenDecisions",
			methodName: "create",
			kind: "Async"
		}
	})),
	...NODE_DIST_FILES.flatMap((filePath) => [{
		channelName: "interactions",
		module: {
			name: "@google/genai",
			versionRange: ">=1.33.0 <4",
			filePath
		},
		functionQuery: {
			className: "BaseInteractions",
			methodName: "create",
			kind: "Sync"
		}
	}, {
		channelName: "interactions",
		module: {
			name: "@google/genai",
			versionRange: ">=1.33.0 <4",
			filePath
		},
		functionQuery: {
			className: "GeminiNextGenInteractions",
			methodName: "create",
			kind: "Async"
		}
	}])
])();
const googleGenAiModuleNames = /* @__PURE__ */ getModuleNames(googleGenAiConfig);
const googleGenAiChannels = {
	GOOGLE_GENAI_GENERATE_CONTENT: "orchestrion:@google/genai:generate-content",
	GOOGLE_GENAI_EMBED_CONTENT: "orchestrion:@google/genai:embed-content",
	GOOGLE_GENAI_CHAT: "orchestrion:@google/genai:chat",
	GOOGLE_GENAI_DECIDE: "orchestrion:@google/genai:decide",
	GOOGLE_GENAI_INTERACTIONS: "orchestrion:@google/genai:interactions"
};
// src/orchestrion/config/graphql.ts
const graphqlConfig = /* @__PURE__ */ (() => [
	...["language/parser.js", "language/parser.mjs"].map((filePath) => ({
		channelName: "parse",
		module: {
			name: "graphql",
			versionRange: ">=14.0.0 <17",
			filePath
		},
		functionQuery: {
			functionName: "parse",
			kind: "Sync"
		}
	})),
	...["validation/validate.js", "validation/validate.mjs"].map((filePath) => ({
		channelName: "validate",
		module: {
			name: "graphql",
			versionRange: ">=14.0.0 <17",
			filePath
		},
		functionQuery: {
			functionName: "validate",
			kind: "Sync"
		}
	})),
	...["execution/execute.js", "execution/execute.mjs"].map((filePath) => ({
		channelName: "execute",
		module: {
			name: "graphql",
			versionRange: ">=14.0.0 <17",
			filePath
		},
		functionQuery: {
			functionName: "execute",
			kind: "Auto"
		}
	}))
])();
const graphqlChannels = {
	GRAPHQL_PARSE: "orchestrion:graphql:parse",
	GRAPHQL_VALIDATE: "orchestrion:graphql:validate",
	GRAPHQL_EXECUTE: "orchestrion:graphql:execute"
};
const graphqlModuleNames = /* @__PURE__ */ getModuleNames(graphqlConfig);
// src/orchestrion/config/openai-compatible.ts
/**
* Many providers (Groq, Together, ...) ship a Stainless-generated SDK that mirrors the classic `openai`
* file layout: `resources/chat/completions.{js,mjs}` (class `Completions`) and
* `resources/embeddings.{js,mjs}` (class `Embeddings`), each with a `create(body, options)` that returns
* a thenable `APIPromise`. Sync tracing preserves its lazy body parsing; Auto would trigger it via `.then()`.
* A streaming call resolves to the same OpenAI-style async-iterable `Stream` the openai integration consumes. These
* SDKs ship dual CJS/ESM and the matcher compares `filePath` exactly, hence one entry per built file.
* `classNames` covers SDKs that moved `create` onto a base class while keeping this layout.
*
* Because the wire format is OpenAI-compatible, the span building, streaming and response parsing are all
* reused from `ai/openai`; only the module name, channels and `gen_ai.provider.name` differ per provider.
*/
function openAiCompatibleConfig(module, classNames = {
	chat: "Completions",
	embeddings: "Embeddings"
}) {
	return [...["resources/chat/completions.js", "resources/chat/completions.mjs"].map((filePath) => ({
		channelName: "chat",
		module: {
			...module,
			filePath
		},
		functionQuery: {
			className: classNames.chat,
			methodName: "create",
			kind: "Sync"
		}
	})), ...["resources/embeddings.js", "resources/embeddings.mjs"].map((filePath) => ({
		channelName: "embeddings",
		module: {
			...module,
			filePath
		},
		functionQuery: {
			className: classNames.embeddings,
			methodName: "create",
			kind: "Sync"
		}
	}))];
}
// src/orchestrion/config/groq.ts
const groqConfig = /* @__PURE__ */ (() => openAiCompatibleConfig({
	name: "groq-sdk",
	versionRange: ">=0.3.0 <2"
}))();
const groqModuleNames = /* @__PURE__ */ getModuleNames(groqConfig);
const groqChannels = {
	GROQ_CHAT: "orchestrion:groq-sdk:chat",
	GROQ_EMBEDDINGS: "orchestrion:groq-sdk:embeddings"
};
// src/orchestrion/config/hapi.ts
const hapiConfig = [
	{
		channelName: "route",
		module: {
			name: "@hapi/hapi",
			versionRange: ">=17.0.0 <22.0.0",
			filePath: "lib/server.js"
		},
		functionQuery: {
			methodName: "route",
			kind: "Sync"
		}
	},
	{
		channelName: "ext",
		module: {
			name: "@hapi/hapi",
			versionRange: ">=17.0.0 <22.0.0",
			filePath: "lib/server.js"
		},
		functionQuery: {
			methodName: "ext",
			kind: "Sync"
		}
	},
	{
		channelName: "start",
		module: {
			name: "@hapi/hapi",
			versionRange: ">=17.0.0 <22.0.0",
			filePath: "lib/server.js"
		},
		functionQuery: {
			methodName: "start",
			kind: "Sync"
		}
	},
	{
		channelName: "initialize",
		module: {
			name: "@hapi/hapi",
			versionRange: ">=17.0.0 <22.0.0",
			filePath: "lib/server.js"
		},
		functionQuery: {
			methodName: "initialize",
			kind: "Sync"
		}
	}
];
const hapiModuleNames = /* @__PURE__ */ getModuleNames(hapiConfig);
const hapiChannels = {
	HAPI_ROUTE: "orchestrion:@hapi/hapi:route",
	HAPI_EXT: "orchestrion:@hapi/hapi:ext",
	HAPI_START: "orchestrion:@hapi/hapi:start",
	HAPI_INITIALIZE: "orchestrion:@hapi/hapi:initialize"
};
const honoConfig = [{
	channelName: "context",
	module: {
		name: "hono",
		versionRange: ">=4.0.0 <6",
		filePath: /^dist\/(?:cjs\/)?context\.js$/
	},
	functionQuery: { className: "Context" }
}, {
	channelName: "request",
	module: {
		name: "hono",
		versionRange: ">=4.0.0 <6",
		filePath: /^dist\/(?:cjs\/)?hono-base\.js$/
	},
	astQuery: "PropertyDefinition[key.name='request'] > ArrowFunctionExpression",
	functionQuery: { kind: "Auto" }
}];
const honoModuleNames = /* @__PURE__ */ getModuleNames(honoConfig);
const honoChannels = {
	HONO_CONTEXT: "orchestrion:hono:context",
	HONO_REQUEST: "orchestrion:hono:request"
};
// src/orchestrion/config/registration-only.ts
/**
* Name of the custom transform (see `bundler/moduleInjectedTransform.ts`) that
* splices only the module-injected registration snippet — no channel machinery.
* Prefixed so it can never shadow a built-in operator (`traceSync`,
* `tracingChannelImport`, ...), which the custom-transforms map overrides by
* name.
*/
const MODULE_REGISTRATION_TRANSFORM = "bugtrackModuleRegistration";
/**
* Build a registration-only config for one file of a library whose tracing
* channels are native (published by the library itself): no channels are
* injected, but transforming the file registers the module's channel-subscriber
* integration at evaluation time. `astQuery: 'Program'` matches the file root
* unconditionally, so no anchor function inside the library needs to exist.
*/
function registrationOnly(module) {
	return {
		channelName: "module-registration",
		module,
		astQuery: "Program",
		transform: MODULE_REGISTRATION_TRANSFORM
	};
}
// src/orchestrion/config/ioredis.ts
const ioredisConfig = /* @__PURE__ */ (() => [
	registrationOnly({
		name: "ioredis",
		versionRange: ">=5.11.0",
		filePath: "built/Redis.js"
	}),
	...[
		"lib/redis.js",
		"built/redis.js",
		"built/redis/index.js"
	].flatMap((filePath) => [{
		channelName: "command",
		module: {
			name: "ioredis",
			versionRange: ">=2.0.0 <5.0.0",
			filePath
		},
		functionQuery: {
			expressionName: "sendCommand",
			kind: "Async"
		}
	}, {
		channelName: "connect",
		module: {
			name: "ioredis",
			versionRange: ">=2.0.0 <5.0.0",
			filePath
		},
		functionQuery: {
			expressionName: "connect",
			kind: "Async"
		}
	}]),
	{
		channelName: "command",
		module: {
			name: "ioredis",
			versionRange: ">=5.0.0 <5.11.0",
			filePath: "built/Redis.js"
		},
		functionQuery: {
			className: "Redis",
			methodName: "sendCommand",
			kind: "Async"
		}
	},
	{
		channelName: "connect",
		module: {
			name: "ioredis",
			versionRange: ">=5.0.0 <5.11.0",
			filePath: "built/Redis.js"
		},
		functionQuery: {
			className: "Redis",
			methodName: "connect",
			kind: "Async"
		}
	}
])();
const ioredisModuleNames = /* @__PURE__ */ getModuleNames(ioredisConfig);
const ioredisChannels = {
	IOREDIS_COMMAND: "orchestrion:ioredis:command",
	IOREDIS_CONNECT: "orchestrion:ioredis:connect"
};
// src/orchestrion/config/kafkajs.ts
const kafkajsConfig = [{
	channelName: "send_batch",
	module: {
		name: "kafkajs",
		versionRange: ">=2.0.0 <3",
		filePath: "src/producer/messageProducer.js"
	},
	functionQuery: {
		expressionName: "sendBatch",
		kind: "Async"
	}
}, {
	channelName: "consumer_run",
	module: {
		name: "kafkajs",
		versionRange: ">=2.0.0 <3",
		filePath: "src/consumer/index.js"
	},
	functionQuery: {
		expressionName: "run",
		kind: "Async"
	}
}];
const kafkajsModuleNames = /* @__PURE__ */ getModuleNames(kafkajsConfig);
const kafkajsChannels = {
	KAFKAJS_SEND_BATCH: "orchestrion:kafkajs:send_batch",
	KAFKAJS_CONSUMER_RUN: "orchestrion:kafkajs:consumer_run"
};
// src/orchestrion/config/knex.ts
const MODULE_NAME$2 = "knex";
const RUNNER_FILES = [
	{
		filePath: "lib/execution/runner.js",
		versionRange: ">=0.22.0 <4"
	},
	{
		filePath: "lib/runner.js",
		versionRange: ">=0.10.0 <0.22.0"
	},
	{
		filePath: "src/runner.js",
		versionRange: ">=0.18.0 <0.19.0"
	}
];
const CLIENT_FILES = [{
	filePath: "lib/client.js",
	versionRange: ">=0.10.0 <4"
}, {
	filePath: "src/client.js",
	versionRange: ">=0.18.0 <0.19.0"
}];
const CLIENT_METHODS = [
	"queryBuilder",
	"schemaBuilder",
	"raw"
];
function runnerQuery(filePath, versionRange) {
	return {
		channelName: "query",
		module: {
			name: MODULE_NAME$2,
			versionRange,
			filePath
		},
		functionQuery: {
			className: "Runner",
			methodName: "query",
			kind: "Async"
		}
	};
}
function clientMethod(methodName, filePath, versionRange) {
	return {
		channelName: methodName,
		module: {
			name: MODULE_NAME$2,
			versionRange,
			filePath
		},
		functionQuery: {
			className: "Client",
			methodName,
			kind: "Sync"
		}
	};
}
const knexConfig = /* @__PURE__ */ (() => [...RUNNER_FILES.map(({ filePath, versionRange }) => runnerQuery(filePath, versionRange)), ...CLIENT_FILES.flatMap(({ filePath, versionRange }) => CLIENT_METHODS.map((methodName) => clientMethod(methodName, filePath, versionRange)))])();
const knexChannels = {
	KNEX_QUERY: "orchestrion:knex:query",
	KNEX_QUERY_BUILDER: "orchestrion:knex:queryBuilder",
	KNEX_SCHEMA_BUILDER: "orchestrion:knex:schemaBuilder",
	KNEX_RAW: "orchestrion:knex:raw"
};
// src/orchestrion/config/koa.ts
const koaConfig = [{
	channelName: "use",
	module: {
		name: "koa",
		versionRange: ">=2.0.0 <4",
		filePath: "lib/application.js"
	},
	functionQuery: {
		className: "Application",
		methodName: "use",
		kind: "Sync"
	}
}, {
	channelName: "callback",
	module: {
		name: "koa",
		versionRange: ">=2.0.0 <4",
		filePath: "lib/application.js"
	},
	functionQuery: {
		className: "Application",
		methodName: "callback",
		kind: "Sync"
	}
}];
const koaModuleNames = /* @__PURE__ */ getModuleNames(koaConfig);
const koaChannels = {
	KOA_USE: "orchestrion:koa:use",
	KOA_CALLBACK: "orchestrion:koa:callback"
};
// src/orchestrion/config/langchain.ts
const chatModelConfig = /* @__PURE__ */ (() => ["dist/language_models/chat_models.cjs", "dist/language_models/chat_models.js"].flatMap((filePath) => {
	const module = {
		name: "@langchain/core",
		versionRange: ">=0.1.0 <2.0.0",
		filePath
	};
	return [{
		channelName: "chatModelInvoke",
		module,
		functionQuery: {
			className: "BaseChatModel",
			methodName: "invoke",
			kind: "Async"
		}
	}, {
		channelName: "chatModelStream",
		module,
		functionQuery: {
			className: "BaseChatModel",
			methodName: "_streamIterator",
			kind: "Async"
		}
	}];
}))();
const EMBED_QUERY = "embedQuery";
const EMBED_DOCUMENTS = "embedDocuments";
const EMBEDDINGS_PROVIDERS = [
	{
		name: "@langchain/openai",
		versionRange: ">=0.1.0 <2.0.0",
		methods: [EMBED_QUERY, EMBED_DOCUMENTS]
	},
	{
		name: "@langchain/google-genai",
		versionRange: ">=0.1.0 <3.0.0",
		methods: [EMBED_QUERY, EMBED_DOCUMENTS]
	},
	{
		name: "@langchain/mistralai",
		versionRange: ">=0.1.0 <2.0.0",
		methods: [EMBED_QUERY, EMBED_DOCUMENTS]
	},
	{
		name: "@langchain/google-common",
		versionRange: ">=0.1.0 <3.0.0",
		methods: [EMBED_DOCUMENTS]
	}
];
const embeddingsConfig = /* @__PURE__ */ (() => EMBEDDINGS_PROVIDERS.flatMap(({ name, versionRange, methods }) => ["dist/embeddings.cjs", "dist/embeddings.js"].flatMap((filePath) => methods.map((method) => ({
	channelName: method,
	module: {
		name,
		versionRange,
		filePath
	},
	functionQuery: {
		methodName: method,
		kind: "Async"
	}
})))))();
const typesafeClassifierConfig = /* @__PURE__ */ (() => ["dist/classifier.cjs", "dist/classifier.js"].map((filePath) => ({
	channelName: "typesafeClassifierInvoke",
	module: {
		name: "@langchain/typesafe",
		versionRange: ">=0.0.1 <1.0.0",
		filePath
	},
	functionQuery: {
		className: "TypeSafeClassifier",
		methodName: "invoke",
		kind: "Async"
	}
})))();
const langchainConfig = /* @__PURE__ */ (() => [
	...chatModelConfig,
	...embeddingsConfig,
	...typesafeClassifierConfig
])();
const langchainEmbeddingsChannels = /* @__PURE__ */ (() => EMBEDDINGS_PROVIDERS.flatMap(({ name, methods }) => methods.map((method) => `orchestrion:${name}:${method}`)))();
const langchainModuleNames = /* @__PURE__ */ getModuleNames(langchainConfig);
const langchainChannels = {
	LANGCHAIN_CHAT_MODEL_INVOKE: "orchestrion:@langchain/core:chatModelInvoke",
	LANGCHAIN_CHAT_MODEL_STREAM: "orchestrion:@langchain/core:chatModelStream",
	LANGCHAIN_TYPESAFE_CLASSIFIER_INVOKE: "orchestrion:@langchain/typesafe:typesafeClassifierInvoke"
};
// src/orchestrion/config/langgraph.ts
const module$4 = (filePath) => ({
	name: "@langchain/langgraph",
	versionRange: ">=0.0.0 <2.0.0",
	filePath
});
const compileConfig = /* @__PURE__ */ (() => ["dist/graph/state.cjs", "dist/graph/state.js"].map((filePath) => ({
	channelName: "stateGraphCompile",
	module: module$4(filePath),
	functionQuery: {
		className: "StateGraph",
		methodName: "compile",
		kind: "Sync"
	}
})))();
const createReactAgentConfig = /* @__PURE__ */ (() => ["dist/prebuilt/react_agent_executor.cjs", "dist/prebuilt/react_agent_executor.js"].map((filePath) => ({
	channelName: "createReactAgent",
	module: module$4(filePath),
	functionQuery: {
		functionName: "createReactAgent",
		kind: "Sync"
	}
})))();
const langgraphConfig = /* @__PURE__ */ (() => [...compileConfig, ...createReactAgentConfig])();
const langgraphModuleNames = /* @__PURE__ */ getModuleNames(langgraphConfig);
const langgraphChannels = {
	LANGGRAPH_STATE_GRAPH_COMPILE: "orchestrion:@langchain/langgraph:stateGraphCompile",
	LANGGRAPH_CREATE_REACT_AGENT: "orchestrion:@langchain/langgraph:createReactAgent"
};
// src/orchestrion/config/lru-memoizer.ts
const lruMemoizerConfig = [{
	channelName: "load",
	module: {
		name: "lru-memoizer",
		versionRange: ">=2.1.0 <4",
		filePath: "lib/async.js"
	},
	functionQuery: {
		functionName: "memoizedFunction",
		kind: "Callback"
	}
}];
const lruMemoizerModuleNames = /* @__PURE__ */ getModuleNames(lruMemoizerConfig);
const lruMemoizerChannels = { LRU_MEMOIZER_LOAD: "orchestrion:lru-memoizer:load" };
// src/orchestrion/config/flue.ts
/**
* Flue publishes no diagnostics channels and needs none: it is instrumented by registering with
* `instrument()`, not by patching call sites. Transforming the entry is only how the module's
* integration gets registered at evaluation time, which is what installs it on a bundler-only SDK
* like `@bugtrack/cloudflare`. With `selfProvidedModules`, the entry also publishes its namespace.
*/
const flueConfig = /* @__PURE__ */ (() => [registrationOnly({
	name: "@flue/runtime",
	versionRange: ">=2.0.0 <3.0.0",
	filePath: "dist/index.mjs"
})])();
// src/orchestrion/config/mastra.ts
const mastraConstructorConfig = [{
	channelName: "mastraConstructor",
	module: {
		name: "@mastra/core",
		versionRange: ">=1.63.2 <2.0.0",
		filePath: /^dist\/(?:[\w.-]+\/)?mastra[\w.-]*\.(?:cjs|mjs|js)$/
	},
	functionQuery: { className: "Mastra" }
}];
const mastraContextConfig = /* @__PURE__ */ (() => ["executeWithContext", "executeWithContextSync"].map((functionName) => ({
	channelName: "mastraExecuteWithContext",
	module: {
		name: "@mastra/core",
		versionRange: ">=1.63.2 <2.0.0",
		filePath: /^dist\/observability\/context-storage\.(?:cjs|mjs|js)$/
	},
	functionQuery: {
		functionName,
		kind: "Auto"
	}
})))();
const mastraClassifierConfig = [{
	channelName: "mastraClassifierEvaluate",
	module: {
		name: "@mastra/core",
		versionRange: ">=1.63.2 <2.0.0",
		filePath: /^dist\/classifier\/index\.(?:cjs|mjs|js)$/
	},
	functionQuery: {
		className: "Classifier",
		methodName: "evaluate",
		kind: "Async"
	}
}];
const mastraConfig = /* @__PURE__ */ (() => [
	...mastraConstructorConfig,
	...mastraContextConfig,
	...mastraClassifierConfig
])();
const mastraModuleNames = /* @__PURE__ */ getModuleNames(mastraConfig);
const mastraChannels = {
	MASTRA_CONSTRUCTOR: "orchestrion:@mastra/core:mastraConstructor",
	MASTRA_EXECUTE_WITH_CONTEXT: "orchestrion:@mastra/core:mastraExecuteWithContext",
	MASTRA_CLASSIFIER_EVALUATE: "orchestrion:@mastra/core:mastraClassifierEvaluate"
};
// src/orchestrion/config/pi-durable.ts
const module$3 = {
	name: "@earendil-works/pi-durable",
	versionRange: ">=1.0.0 <2.0.0"
};
const piDurableConfig = /* @__PURE__ */ (() => [
	{
		channelName: "harnessOpen",
		module: {
			...module$3,
			filePath: "dist/harness/harness.js"
		},
		functionQuery: {
			methodName: "open",
			kind: "Async"
		}
	},
	...[
		["bash", "createBashTool"],
		["read", "createReadTool"],
		["edit", "createEditTool"],
		["write", "createWriteTool"]
	].map(([file, functionName]) => ({
		channelName: "codingTool",
		module: {
			...module$3,
			filePath: `dist/tools/${file}.js`
		},
		functionQuery: {
			functionName,
			kind: "Sync"
		}
	})),
	{
		channelName: "piHarness",
		module: {
			name: "agents",
			versionRange: ">=0.35.0 <1.0.0",
			filePath: "dist/harness/pi/index.js"
		},
		functionQuery: { className: "PiHarness" }
	}
])();
const piDurableModuleNames = /* @__PURE__ */ getModuleNames(piDurableConfig);
const piDurableChannels = {
	PI_DURABLE_HARNESS_OPEN: "orchestrion:@earendil-works/pi-durable:harnessOpen",
	PI_DURABLE_CODING_TOOL: "orchestrion:@earendil-works/pi-durable:codingTool",
	CLOUDFLARE_PI_HARNESS: "orchestrion:agents:piHarness"
};
// src/orchestrion/config/mcp-server.ts
const mcpServerV2Config = [{
	channelName: "mcpServerConstructor",
	module: {
		name: "@modelcontextprotocol/server",
		versionRange: ">=2.0.0 <3",
		filePath: /^dist\/mcp-[\w-]+\.(?:cjs|mjs)$/
	},
	functionQuery: { className: "McpServer" }
}];
const mcpServerV1Config = [{
	channelName: "mcpServerConstructor",
	module: {
		name: "@modelcontextprotocol/sdk",
		versionRange: ">=1.9.0 <2",
		filePath: /(?:^|\/)server\/mcp\.js$/
	},
	functionQuery: { className: "McpServer" }
}];
const mcpServerConfig = /* @__PURE__ */ (() => [...mcpServerV2Config, ...mcpServerV1Config])();
const mcpServerModuleNames = /* @__PURE__ */ getModuleNames(mcpServerConfig);
const mcpServerChannels = {
	MCP_SERVER_V2_CONSTRUCTOR: "orchestrion:@modelcontextprotocol/server:mcpServerConstructor",
	MCP_SERVER_V1_CONSTRUCTOR: "orchestrion:@modelcontextprotocol/sdk:mcpServerConstructor"
};
// src/orchestrion/config/mistral.ts
const MODULE$1 = {
	name: "@mistralai/mistralai",
	versionRange: ">=2.0.0 <5"
};
const CHAT_FILE = /* @__PURE__ */ (() => ({
	...MODULE$1,
	filePath: "esm/sdk/chat.js"
}))();
const AGENTS_FILE = /* @__PURE__ */ (() => ({
	...MODULE$1,
	filePath: "esm/sdk/agents.js"
}))();
const mistralConfig = /* @__PURE__ */ (() => [
	{
		channelName: "chat",
		module: CHAT_FILE,
		functionQuery: {
			className: "Chat",
			methodName: "complete",
			kind: "Auto"
		}
	},
	{
		channelName: "chat",
		module: CHAT_FILE,
		functionQuery: {
			className: "Chat",
			methodName: "parse",
			kind: "Auto"
		}
	},
	{
		channelName: "chat-stream",
		module: CHAT_FILE,
		functionQuery: {
			className: "Chat",
			methodName: "stream",
			kind: "Auto"
		}
	},
	{
		channelName: "chat-stream",
		module: CHAT_FILE,
		functionQuery: {
			className: "Chat",
			methodName: "parseStream",
			kind: "Auto"
		}
	},
	{
		channelName: "embeddings",
		module: {
			...MODULE$1,
			filePath: "esm/sdk/embeddings.js"
		},
		functionQuery: {
			className: "Embeddings",
			methodName: "create",
			kind: "Auto"
		}
	},
	{
		channelName: "agents",
		module: AGENTS_FILE,
		functionQuery: {
			className: "Agents",
			methodName: "complete",
			kind: "Auto"
		}
	},
	{
		channelName: "agents-stream",
		module: AGENTS_FILE,
		functionQuery: {
			className: "Agents",
			methodName: "stream",
			kind: "Auto"
		}
	}
])();
const mistralModuleNames = /* @__PURE__ */ getModuleNames(mistralConfig);
const mistralChannels = {
	MISTRAL_CHAT: "orchestrion:@mistralai/mistralai:chat",
	MISTRAL_CHAT_STREAM: "orchestrion:@mistralai/mistralai:chat-stream",
	MISTRAL_EMBEDDINGS: "orchestrion:@mistralai/mistralai:embeddings",
	MISTRAL_AGENTS: "orchestrion:@mistralai/mistralai:agents",
	MISTRAL_AGENTS_STREAM: "orchestrion:@mistralai/mistralai:agents-stream"
};
// src/orchestrion/config/openrouter.ts
const MODULE = {
	name: "@openrouter/sdk",
	versionRange: ">=0.11.2 <2"
};
const openRouterConfig = /* @__PURE__ */ (() => [{
	channelName: "chat",
	module: {
		...MODULE,
		filePath: "esm/sdk/chat.js"
	},
	functionQuery: {
		className: "Chat",
		methodName: "send",
		kind: "Auto"
	}
}])();
const openRouterModuleNames = /* @__PURE__ */ getModuleNames(openRouterConfig);
const openRouterChannels = { OPENROUTER_CHAT: "orchestrion:@openrouter/sdk:chat" };
// src/orchestrion/config/mongodb.ts
const module$2 = { name: "mongodb" };
const mongodbConfig = /* @__PURE__ */ (() => [
	{
		channelName: "command",
		module: {
			...module$2,
			versionRange: ">=6.4.0 <9",
			filePath: "lib/cmap/connection.js"
		},
		functionQuery: {
			methodName: "command",
			kind: "Async"
		}
	},
	{
		channelName: "command",
		module: {
			...module$2,
			versionRange: ">=4.0.0 <6.4",
			filePath: "lib/cmap/connection.js"
		},
		functionQuery: {
			methodName: "command",
			kind: "Callback"
		}
	},
	{
		channelName: "checkout",
		module: {
			...module$2,
			versionRange: ">=4.0.0 <6.4",
			filePath: "lib/cmap/connection_pool.js"
		},
		functionQuery: {
			methodName: "checkOut",
			kind: "Callback"
		}
	},
	...[
		"insert",
		"update",
		"remove"
	].map((op) => ({
		channelName: `v3_${op}`,
		module: {
			...module$2,
			versionRange: ">=3.3.0 <4",
			filePath: "lib/core/wireprotocol/index.js"
		},
		functionQuery: {
			expressionName: op,
			kind: "Callback"
		}
	})),
	{
		channelName: "v3_command",
		module: {
			...module$2,
			versionRange: ">=3.3.0 <4",
			filePath: "lib/core/wireprotocol/command.js"
		},
		functionQuery: {
			functionName: "command",
			kind: "Callback"
		}
	},
	{
		channelName: "v3_query",
		module: {
			...module$2,
			versionRange: ">=3.3.0 <4",
			filePath: "lib/core/wireprotocol/query.js"
		},
		functionQuery: {
			functionName: "query",
			kind: "Callback"
		}
	},
	{
		channelName: "v3_get_more",
		module: {
			...module$2,
			versionRange: ">=3.3.0 <4",
			filePath: "lib/core/wireprotocol/get_more.js"
		},
		functionQuery: {
			functionName: "getMore",
			kind: "Callback"
		}
	}
])();
const mongodbModuleNames = /* @__PURE__ */ getModuleNames(mongodbConfig);
const mongodbChannels = {
	MONGODB_COMMAND: "orchestrion:mongodb:command",
	MONGODB_CHECKOUT: "orchestrion:mongodb:checkout",
	MONGODB_V3_INSERT: "orchestrion:mongodb:v3_insert",
	MONGODB_V3_UPDATE: "orchestrion:mongodb:v3_update",
	MONGODB_V3_REMOVE: "orchestrion:mongodb:v3_remove",
	MONGODB_V3_COMMAND: "orchestrion:mongodb:v3_command",
	MONGODB_V3_QUERY: "orchestrion:mongodb:v3_query",
	MONGODB_V3_GET_MORE: "orchestrion:mongodb:v3_get_more"
};
// src/orchestrion/config/mongoose.ts
const module$1 = {
	name: "mongoose",
	versionRange: ">=5.9.7 <9.7.0"
};
const CONTEXT_CAPTURE_QUERY_METHODS = [
	"find",
	"findOne",
	"deleteOne",
	"deleteMany",
	"estimatedDocumentCount",
	"countDocuments",
	"distinct",
	"where",
	"$where",
	"findOneAndUpdate",
	"findOneAndDelete",
	"findOneAndReplace",
	"remove",
	"count",
	"findOneAndRemove"
];
const mongooseConfig = /* @__PURE__ */ (() => [
	registrationOnly({
		name: "mongoose",
		versionRange: ">=9.7.0",
		filePath: "lib/query.js"
	}),
	{
		channelName: "query_exec",
		module: {
			...module$1,
			filePath: "lib/query.js"
		},
		functionQuery: {
			expressionName: "exec",
			kind: "Auto"
		}
	},
	{
		channelName: "aggregate_exec",
		module: {
			...module$1,
			filePath: "lib/aggregate.js"
		},
		functionQuery: {
			expressionName: "exec",
			kind: "Auto"
		}
	},
	{
		channelName: "model_save",
		module: {
			...module$1,
			filePath: "lib/model.js"
		},
		functionQuery: {
			expressionName: "save",
			kind: "Auto"
		}
	},
	{
		channelName: "model_insert_many",
		module: {
			...module$1,
			filePath: "lib/model.js"
		},
		functionQuery: {
			expressionName: "insertMany",
			kind: "Auto"
		}
	},
	{
		channelName: "model_bulk_write",
		module: {
			...module$1,
			filePath: "lib/model.js"
		},
		functionQuery: {
			expressionName: "bulkWrite",
			kind: "Auto"
		}
	},
	{
		channelName: "model_remove",
		module: {
			...module$1,
			filePath: "lib/model.js"
		},
		functionQuery: {
			expressionName: "remove",
			kind: "Auto"
		}
	},
	{
		channelName: "model_aggregate",
		module: {
			...module$1,
			filePath: "lib/model.js"
		},
		functionQuery: {
			expressionName: "aggregate",
			kind: "Sync"
		}
	},
	...CONTEXT_CAPTURE_QUERY_METHODS.map((methodName) => ({
		channelName: `ctx_${methodName}`,
		module: {
			...module$1,
			filePath: "lib/query.js"
		},
		functionQuery: {
			expressionName: methodName,
			kind: "Sync"
		}
	}))
])();
const mongooseModuleNames = /* @__PURE__ */ getModuleNames(mongooseConfig);
const mongooseChannels = {
	MONGOOSE_QUERY_EXEC: "orchestrion:mongoose:query_exec",
	MONGOOSE_AGGREGATE_EXEC: "orchestrion:mongoose:aggregate_exec",
	MONGOOSE_MODEL_SAVE: "orchestrion:mongoose:model_save",
	MONGOOSE_MODEL_INSERT_MANY: "orchestrion:mongoose:model_insert_many",
	MONGOOSE_MODEL_BULK_WRITE: "orchestrion:mongoose:model_bulk_write",
	MONGOOSE_MODEL_REMOVE: "orchestrion:mongoose:model_remove",
	MONGOOSE_MODEL_AGGREGATE: "orchestrion:mongoose:model_aggregate"
};
/**
* Fully-qualified names of the context-capture channels, derived from the
* same method list the transform config uses so the two can't drift. The
* subscriber subscribes to all of them uniformly to stash the build-time
* parent span (see `mongooseChannels` for the span-creating channels).
*/
const MONGOOSE_CONTEXT_CAPTURE_CHANNELS = /* @__PURE__ */ (() => CONTEXT_CAPTURE_QUERY_METHODS.map((methodName) => `orchestrion:mongoose:ctx_${methodName}`))();
// src/orchestrion/config/mysql2.ts
const mysql2Config = /* @__PURE__ */ (() => [
	registrationOnly({
		name: "mysql2",
		versionRange: ">=3.20.0",
		filePath: "lib/base/connection.js"
	}),
	{
		channelName: "query",
		module: {
			name: "mysql2",
			versionRange: ">=1.4.2 <3.11.5",
			filePath: "lib/connection.js"
		},
		functionQuery: {
			className: "Connection",
			methodName: "query",
			kind: "Callback"
		}
	},
	{
		channelName: "execute",
		module: {
			name: "mysql2",
			versionRange: ">=1.4.2 <3.11.5",
			filePath: "lib/connection.js"
		},
		functionQuery: {
			className: "Connection",
			methodName: "execute",
			kind: "Callback"
		}
	},
	{
		channelName: "query",
		module: {
			name: "mysql2",
			versionRange: ">=3.11.5 <3.20.0",
			filePath: "lib/base/connection.js"
		},
		functionQuery: {
			className: "BaseConnection",
			methodName: "query",
			kind: "Callback"
		}
	},
	{
		channelName: "execute",
		module: {
			name: "mysql2",
			versionRange: ">=3.11.5 <3.20.0",
			filePath: "lib/base/connection.js"
		},
		functionQuery: {
			className: "BaseConnection",
			methodName: "execute",
			kind: "Callback"
		}
	}
])();
const mysql2ModuleNames = /* @__PURE__ */ getModuleNames(mysql2Config);
const mysql2Channels = {
	MYSQL2_QUERY: "orchestrion:mysql2:query",
	MYSQL2_EXECUTE: "orchestrion:mysql2:execute"
};
// src/orchestrion/config/mysql.ts
const mysqlConfig = [{
	channelName: "query",
	module: {
		name: "mysql",
		versionRange: ">=2.0.0 <3",
		filePath: "lib/Connection.js"
	},
	functionQuery: {
		expressionName: "query",
		kind: "Auto"
	}
}];
const mysqlModuleNames = /* @__PURE__ */ getModuleNames(mysqlConfig);
const mysqlChannels = { MYSQL_QUERY: "orchestrion:mysql:query" };
// src/orchestrion/config/neon.ts
const module = {
	name: "@neondatabase/serverless",
	versionRange: ">=1.0.0 <2",
	filePath: /^index\.m?js$/
};
const neonConfig = [
	{
		channelName: "query",
		module,
		astQuery: "ClassBody:has(MethodDefinition[key.name=\"_pulseQueryQueue\"]) > MethodDefinition[key.name=\"query\"] > FunctionExpression",
		functionQuery: {
			methodName: "query",
			kind: "Auto"
		}
	},
	{
		channelName: "http-query",
		module,
		astQuery: "FunctionDeclaration[async=true]:has(Literal[value=\"Neon-Connection-String\"])",
		functionQuery: { kind: "Async" }
	},
	{
		channelName: "resolve-connection",
		module,
		astQuery: "FunctionDeclaration[async=true]:has(ReturnStatement > ObjectExpression > Property[key.name=\"resolvedURL\"])",
		functionQuery: { kind: "Async" }
	}
];
const neonModuleNames = /* @__PURE__ */ getModuleNames(neonConfig);
const neonChannels = {
	NEON_QUERY: "orchestrion:@neondatabase/serverless:query",
	NEON_HTTP_QUERY: "orchestrion:@neondatabase/serverless:http-query",
	NEON_RESOLVE_CONNECTION: "orchestrion:@neondatabase/serverless:resolve-connection"
};
// src/orchestrion/config/nestjs.ts
/**
* Wrap an instrumentation that targets nodes via a raw esquery selector
* (`NstQuery`) rather than the structured `functionQuery`. Needed when the
* target can't be named, e.g. the anonymous arrow a decorator factory returns
* The transformer supports `astQuery` at runtime (it takes precedence over
* `functionQuery`, which then only supplies `kind`), but it isn't in the
* published `InstrumentationConfig` type. Hence the cast.
*/
function astQueryInstrumentation(config) {
	return config;
}
/**
* NestJS is different from the other instrumentations here. It's a standalone
* metaframework SDK (`@bugtrack/nestjs`), so its channel LISTENER lives in that
* package rather than in `server-utils`. Only the code-transform config (and
* the channel names below) live here, so `@nestjs/*` is transformed whenever
* orchestrion is enabled, same as every other library.
*
* `@bugtrack/nestjs` imports {@link nestjsChannels} to subscribe, and picks the
* channel-vs-OTel path based on the global injection flag.
*/
const nestjsConfig = /* @__PURE__ */ (() => [
	{
		channelName: "nestFactoryCreate",
		module: {
			name: "@nestjs/core",
			versionRange: ">=8.0.0 <13",
			filePath: "nest-factory.js"
		},
		functionQuery: {
			className: "NestFactoryStatic",
			methodName: "create",
			kind: "Async"
		}
	},
	{
		channelName: "routerExecutionContextCreate",
		module: {
			name: "@nestjs/core",
			versionRange: ">=8.0.0 <13",
			filePath: "router/router-execution-context.js"
		},
		functionQuery: {
			className: "RouterExecutionContext",
			methodName: "create",
			kind: "Sync"
		}
	},
	{
		channelName: "handleUnknownHttpError",
		module: {
			name: "@nestjs/core",
			versionRange: ">=8.0.0 <13",
			filePath: "exceptions/base-exception-filter.js"
		},
		functionQuery: {
			className: "BaseExceptionFilter",
			methodName: "handleUnknownError",
			kind: "Sync"
		}
	},
	{
		channelName: "rpcExceptionFilterCatch",
		module: {
			name: "@nestjs/microservices",
			versionRange: ">=8.0.0 <13",
			filePath: "exceptions/base-rpc-exception-filter.js"
		},
		functionQuery: {
			className: "BaseRpcExceptionFilter",
			methodName: "catch",
			kind: "Sync"
		}
	},
	astQueryInstrumentation({
		channelName: "injectableDecorator",
		module: {
			name: "@nestjs/common",
			versionRange: ">=8.0.0 <13",
			filePath: "decorators/core/injectable.decorator.js"
		},
		astQuery: "FunctionDeclaration[id.name=\"Injectable\"] ReturnStatement > ArrowFunctionExpression",
		functionQuery: { kind: "Sync" }
	}),
	astQueryInstrumentation({
		channelName: "catchDecorator",
		module: {
			name: "@nestjs/common",
			versionRange: ">=8.0.0 <13",
			filePath: "decorators/core/catch.decorator.js"
		},
		astQuery: "FunctionDeclaration[id.name=\"Catch\"] ReturnStatement > ArrowFunctionExpression",
		functionQuery: { kind: "Sync" }
	}),
	{
		channelName: "cronDecorator",
		module: {
			name: "@nestjs/schedule",
			versionRange: ">=2.0.0",
			filePath: "dist/decorators/cron.decorator.js"
		},
		functionQuery: {
			functionName: "Cron",
			kind: "Sync"
		}
	},
	{
		channelName: "intervalDecorator",
		module: {
			name: "@nestjs/schedule",
			versionRange: ">=2.0.0",
			filePath: "dist/decorators/interval.decorator.js"
		},
		functionQuery: {
			functionName: "Interval",
			kind: "Sync"
		}
	},
	{
		channelName: "timeoutDecorator",
		module: {
			name: "@nestjs/schedule",
			versionRange: ">=2.0.0",
			filePath: "dist/decorators/timeout.decorator.js"
		},
		functionQuery: {
			functionName: "Timeout",
			kind: "Sync"
		}
	},
	{
		channelName: "scheduleExplorerWrap",
		module: {
			name: "@nestjs/schedule",
			versionRange: ">=6.0.0",
			filePath: "dist/schedule.explorer.js"
		},
		functionQuery: {
			className: "ScheduleExplorer",
			methodName: "wrapFunctionInTryCatchBlocks",
			kind: "Sync"
		}
	},
	{
		channelName: "onEventDecorator",
		module: {
			name: "@nestjs/event-emitter",
			versionRange: ">=2.0.0",
			filePath: "dist/decorators/on-event.decorator.js"
		},
		functionQuery: {
			expressionName: "OnEvent",
			kind: "Sync"
		}
	},
	{
		channelName: "processorDecorator",
		module: {
			name: "@nestjs/bullmq",
			versionRange: ">=10.0.0",
			filePath: "dist/decorators/processor.decorator.js"
		},
		functionQuery: {
			functionName: "Processor",
			kind: "Sync"
		}
	}
])();
const nestjsChannels = {
	NESTJS_APP_CREATION: "orchestrion:@nestjs/core:nestFactoryCreate",
	NESTJS_ROUTER_CONTEXT: "orchestrion:@nestjs/core:routerExecutionContextCreate",
	NESTJS_HTTP_UNKNOWN_ERROR: "orchestrion:@nestjs/core:handleUnknownHttpError",
	NESTJS_RPC_EXCEPTION: "orchestrion:@nestjs/microservices:rpcExceptionFilterCatch",
	NESTJS_INJECTABLE: "orchestrion:@nestjs/common:injectableDecorator",
	NESTJS_CATCH: "orchestrion:@nestjs/common:catchDecorator",
	NESTJS_SCHEDULE_CRON: "orchestrion:@nestjs/schedule:cronDecorator",
	NESTJS_SCHEDULE_INTERVAL: "orchestrion:@nestjs/schedule:intervalDecorator",
	NESTJS_SCHEDULE_TIMEOUT: "orchestrion:@nestjs/schedule:timeoutDecorator",
	NESTJS_SCHEDULE_EXPLORER_WRAP: "orchestrion:@nestjs/schedule:scheduleExplorerWrap",
	NESTJS_ONEVENT: "orchestrion:@nestjs/event-emitter:onEventDecorator",
	NESTJS_PROCESSOR: "orchestrion:@nestjs/bullmq:processorDecorator"
};
// src/orchestrion/config/nitro.ts
/**
* Nitro's instrumentation consumes tracing channels that h3, srvx and unstorage publish natively, so
* no channels are injected: transforming h3's entry file only registers `nitroIntegration` at
* evaluation time, which is what installs it on a bundler-only SDK like `@bugtrack/cloudflare`. On
* `@bugtrack/node` (and deno/bun) the integration is registered statically, so this is a no-op there.
*
* Anchored on `h3` because every HTTP-serving Nitro app loads it. The anchor only triggers
* registration; the integration then subscribes to all of its channels (including unstorage's),
* independent of which module loaded it.
*
* The `-0` in the version range matters: h3 ships the version Nitro 3 uses as a prerelease
* (`2.0.1-rc.*`). The orchestrion matcher is the vendored `semifies` (used by both the runtime loader
* and the bundler plugins), where a range carrying a prerelease tag enables prerelease matching
* across patch tuples — so `>=2.0.0-0` matches `2.0.1-rc.*`. (Plain node-semver would not: it drops
* prereleases of a higher patch tuple.)
*/
const nitroConfig = /* @__PURE__ */ (() => [registrationOnly({
	name: "h3",
	versionRange: ">=2.0.0-0",
	filePath: "dist/h3.mjs"
})])();
// src/orchestrion/config/node-cron.ts
const createTask = {
	functionName: "createTask",
	kind: "Sync"
};
const nodeCronConfig = [
	{
		channelName: "createTask",
		module: {
			name: "node-cron",
			versionRange: ">=4.6.0 <5",
			filePath: "dist/node-cron.cjs"
		},
		functionQuery: createTask
	},
	{
		channelName: "createTask",
		module: {
			name: "node-cron",
			versionRange: ">=4.6.0 <5",
			filePath: "dist/node-cron.js"
		},
		functionQuery: createTask
	},
	{
		channelName: "v4_createTask",
		module: {
			name: "node-cron",
			versionRange: ">=4.3.0 <4.6.0",
			filePath: "dist/node-cron.cjs"
		},
		functionQuery: createTask
	},
	{
		channelName: "v4_createTask",
		module: {
			name: "node-cron",
			versionRange: ">=4.0.0 <4.6.0",
			filePath: "dist/node-cron.js"
		},
		functionQuery: createTask
	},
	{
		channelName: "v4_createTask",
		module: {
			name: "node-cron",
			versionRange: ">=4.0.0 <4.3.0",
			filePath: "dist/cjs/node-cron.js"
		},
		functionQuery: createTask
	},
	{
		channelName: "v4_createTask",
		module: {
			name: "node-cron",
			versionRange: ">=4.0.0 <4.3.0",
			filePath: "dist/esm/node-cron.js"
		},
		functionQuery: createTask
	},
	{
		channelName: "v3_createTask",
		module: {
			name: "node-cron",
			versionRange: ">=3.0.0 <4",
			filePath: "src/node-cron.js"
		},
		functionQuery: createTask
	}
];
const nodeCronModuleNames = /* @__PURE__ */ getModuleNames(nodeCronConfig);
const nodeCronChannels = {
	NODE_CRON_CREATE_TASK: "orchestrion:node-cron:createTask",
	NODE_CRON_V4_CREATE_TASK: "orchestrion:node-cron:v4_createTask",
	NODE_CRON_V3_CREATE_TASK: "orchestrion:node-cron:v3_createTask"
};
// src/orchestrion/config/node-schedule.ts
const schedule = {
	channelName: "schedule",
	astQuery: "AssignmentExpression[left.object.property.name='prototype'][left.property.name='schedule'] > FunctionExpression",
	functionQuery: {
		methodName: "schedule",
		kind: "Sync"
	}
};
const nodeScheduleConfig = /* @__PURE__ */ (() => [{
	...schedule,
	module: {
		name: "node-schedule",
		versionRange: ">=1.3.0 <2",
		filePath: "lib/schedule.js"
	}
}, {
	...schedule,
	module: {
		name: "node-schedule",
		versionRange: ">=2.0.0 <3",
		filePath: "lib/Job.js"
	}
}])();
const nodeScheduleModuleNames = /* @__PURE__ */ getModuleNames(nodeScheduleConfig);
const nodeScheduleChannels = { NODE_SCHEDULE_SCHEDULE: "orchestrion:node-schedule:schedule" };
// src/orchestrion/config/openai.ts
const openaiConfig = /* @__PURE__ */ (() => [
	...["resources/chat/completions/completions.js", "resources/chat/completions/completions.mjs"].map((filePath) => ({
		channelName: "chat",
		module: {
			name: "openai",
			versionRange: ">=4.0.0 <8",
			filePath
		},
		functionQuery: {
			className: "Completions",
			methodName: "create",
			kind: "Sync"
		}
	})),
	...["resources/responses/responses.js", "resources/responses/responses.mjs"].map((filePath) => ({
		channelName: "chat",
		module: {
			name: "openai",
			versionRange: ">=4.0.0 <8",
			filePath
		},
		functionQuery: {
			className: "Responses",
			methodName: "create",
			kind: "Sync"
		}
	})),
	...["resources/embeddings.js", "resources/embeddings.mjs"].map((filePath) => ({
		channelName: "embeddings",
		module: {
			name: "openai",
			versionRange: ">=4.0.0 <8",
			filePath
		},
		functionQuery: {
			className: "Embeddings",
			methodName: "create",
			kind: "Sync"
		}
	})),
	...["resources/conversations/conversations.js", "resources/conversations/conversations.mjs"].map((filePath) => ({
		channelName: "chat",
		module: {
			name: "openai",
			versionRange: ">=4.0.0 <8",
			filePath
		},
		functionQuery: {
			className: "Conversations",
			methodName: "create",
			kind: "Sync"
		}
	})),
	...["resources/decisions.js", "resources/decisions.mjs"].map((filePath) => ({
		channelName: "decide",
		module: {
			name: "openai",
			versionRange: ">=7.30.0 <8",
			filePath
		},
		functionQuery: {
			className: "Decisions",
			methodName: "create",
			kind: "Sync"
		}
	}))
])();
const openaiModuleNames = /* @__PURE__ */ getModuleNames(openaiConfig);
const openaiChannels = {
	OPENAI_CHAT: "orchestrion:openai:chat",
	OPENAI_EMBEDDINGS: "orchestrion:openai:embeddings",
	OPENAI_DECIDE: "orchestrion:openai:decide"
};
// src/orchestrion/config/orpc.ts
const rpcHandlerCodecModule = {
	name: "@orpc/server",
	versionRange: ">=2.0.0-0 <3",
	filePath: "dist/adapters/standard/rpc-handler-codec.js"
};
const orpcConfig = [
	{
		channelName: "executeProcedure",
		module: {
			name: "@orpc/server",
			versionRange: ">=2.0.0-0 <3",
			filePath: "dist/procedure-client.js"
		},
		functionQuery: {
			functionName: "executeProcedureInternal",
			kind: "Async"
		}
	},
	{
		channelName: "encodeOutput",
		module: rpcHandlerCodecModule,
		functionQuery: {
			className: "RPCHandlerCodec",
			methodName: "encodeOutput",
			kind: "Sync"
		}
	},
	{
		channelName: "encodeError",
		module: rpcHandlerCodecModule,
		functionQuery: {
			className: "RPCHandlerCodec",
			methodName: "encodeError",
			kind: "Sync"
		}
	}
];
const orpcModuleNames = /* @__PURE__ */ getModuleNames(orpcConfig);
const orpcChannels = {
	ORPC_EXECUTE_PROCEDURE: "orchestrion:@orpc/server:executeProcedure",
	ORPC_ENCODE_OUTPUT: "orchestrion:@orpc/server:encodeOutput",
	ORPC_ENCODE_ERROR: "orchestrion:@orpc/server:encodeError"
};
// src/orchestrion/config/pg.ts
const pgConfig = [
	{
		channelName: "query",
		module: {
			name: "pg",
			versionRange: ">=8.0.3 <9",
			filePath: "lib/client.js"
		},
		functionQuery: {
			className: "Client",
			methodName: "query",
			kind: "Auto"
		}
	},
	{
		channelName: "connect",
		module: {
			name: "pg",
			versionRange: ">=8.0.3 <9",
			filePath: "lib/client.js"
		},
		functionQuery: {
			className: "Client",
			methodName: "connect",
			kind: "Auto"
		}
	},
	{
		channelName: "query",
		module: {
			name: "pg",
			versionRange: ">=8.0.3 <9",
			filePath: "lib/native/client.js"
		},
		functionQuery: {
			expressionName: "query",
			kind: "Auto"
		}
	},
	{
		channelName: "connect",
		module: {
			name: "pg",
			versionRange: ">=8.0.3 <9",
			filePath: "lib/native/client.js"
		},
		functionQuery: {
			expressionName: "connect",
			kind: "Auto"
		}
	},
	{
		channelName: "connect",
		module: {
			name: "pg-pool",
			versionRange: ">=2.0.0 <4",
			filePath: "index.js"
		},
		functionQuery: {
			className: "Pool",
			methodName: "connect",
			kind: "Auto"
		}
	}
];
const pgModuleNames = /* @__PURE__ */ getModuleNames(pgConfig);
const pgChannels = {
	PG_QUERY: "orchestrion:pg:query",
	PG_CONNECT: "orchestrion:pg:connect",
	PGPOOL_CONNECT: "orchestrion:pg-pool:connect"
};
// src/orchestrion/config/postgres.ts
const postgresJsInstrumentationConfig = (dir) => [
	{
		channelName: "handle",
		module: {
			name: "postgres",
			versionRange: ">=3.0.0 <4",
			filePath: `${dir}/query.js`
		},
		functionQuery: {
			className: "Query",
			methodName: "handle",
			kind: "Async"
		}
	},
	{
		channelName: "connection",
		module: {
			name: "postgres",
			versionRange: ">=3.0.0 <4",
			filePath: `${dir}/connection.js`
		},
		functionQuery: {
			functionName: "Connection",
			kind: "Sync"
		}
	},
	{
		channelName: "execute",
		module: {
			name: "postgres",
			versionRange: ">=3.0.0 <4",
			filePath: `${dir}/connection.js`
		},
		functionQuery: {
			functionName: "execute",
			kind: "Sync"
		}
	},
	{
		channelName: "connect",
		module: {
			name: "postgres",
			versionRange: ">=3.0.0 <4",
			filePath: `${dir}/connection.js`
		},
		functionQuery: {
			methodName: "connect",
			kind: "Sync"
		}
	}
];
const postgresJsConfig = /* @__PURE__ */ (() => [registrationOnly({
	name: "postgres",
	versionRange: ">=4.0.0",
	filePath: "src/query.js"
}), ...["src", "cjs/src"].flatMap(postgresJsInstrumentationConfig)])();
const postgresJsModuleNames = /* @__PURE__ */ getModuleNames(postgresJsConfig);
const postgresJsChannels = {
	POSTGRESJS_HANDLE: "orchestrion:postgres:handle",
	POSTGRESJS_CONNECTION: "orchestrion:postgres:connection",
	POSTGRESJS_EXECUTE: "orchestrion:postgres:execute",
	POSTGRESJS_CONNECT: "orchestrion:postgres:connect"
};
// src/orchestrion/config/prisma.ts
const MODULE_NAME$1 = "@prisma/orm-family-sql";
const ORM_CLIENT_FILE = "dist/orm-client.mjs";
const VERSION_RANGE$1 = ">=8.0.0-rc.15 <9";
const PRISMA_ASYNC_TERMINALS = [
	"aggregate",
	"first",
	"firstOrThrow",
	"create",
	"createAndCount",
	"upsert",
	"updateFirst",
	"updateAndCount",
	"deleteFirst",
	"deleteAndCount"
];
const PRISMA_LAZY_TERMINALS = [
	"all",
	"createAll",
	"updateAll",
	"deleteAll"
];
function terminalConfig(methodName, kind) {
	return {
		channelName: methodName,
		module: {
			name: MODULE_NAME$1,
			versionRange: VERSION_RANGE$1,
			filePath: ORM_CLIENT_FILE
		},
		functionQuery: {
			className: "CollectionBase",
			methodName,
			kind
		}
	};
}
const prismaConfig = /* @__PURE__ */ (() => [...PRISMA_ASYNC_TERMINALS.map((methodName) => terminalConfig(methodName, "Async")), ...PRISMA_LAZY_TERMINALS.map((methodName) => terminalConfig(methodName, "Sync"))])();
const prismaModuleNames = /* @__PURE__ */ getModuleNames(prismaConfig);
const prismaChannels = {
	PRISMA_AGGREGATE: "orchestrion:@prisma/orm-family-sql:aggregate",
	PRISMA_FIRST: "orchestrion:@prisma/orm-family-sql:first",
	PRISMA_FIRST_OR_THROW: "orchestrion:@prisma/orm-family-sql:firstOrThrow",
	PRISMA_CREATE: "orchestrion:@prisma/orm-family-sql:create",
	PRISMA_CREATE_AND_COUNT: "orchestrion:@prisma/orm-family-sql:createAndCount",
	PRISMA_UPSERT: "orchestrion:@prisma/orm-family-sql:upsert",
	PRISMA_UPDATE_FIRST: "orchestrion:@prisma/orm-family-sql:updateFirst",
	PRISMA_UPDATE_AND_COUNT: "orchestrion:@prisma/orm-family-sql:updateAndCount",
	PRISMA_DELETE_FIRST: "orchestrion:@prisma/orm-family-sql:deleteFirst",
	PRISMA_DELETE_AND_COUNT: "orchestrion:@prisma/orm-family-sql:deleteAndCount",
	PRISMA_ALL: "orchestrion:@prisma/orm-family-sql:all",
	PRISMA_CREATE_ALL: "orchestrion:@prisma/orm-family-sql:createAll",
	PRISMA_UPDATE_ALL: "orchestrion:@prisma/orm-family-sql:updateAll",
	PRISMA_DELETE_ALL: "orchestrion:@prisma/orm-family-sql:deleteAll"
};
// src/orchestrion/config/redis.ts
const redisConfig = /* @__PURE__ */ (() => [
	registrationOnly({
		name: "@redis/client",
		versionRange: ">=5.12.0",
		filePath: "dist/lib/client/index.js"
	}),
	{
		channelName: "command",
		module: {
			name: "redis",
			versionRange: ">=2.6.0 <4",
			filePath: "index.js"
		},
		functionQuery: {
			expressionName: "internal_send_command",
			kind: "Sync"
		}
	},
	{
		channelName: "executor",
		module: {
			name: "@redis/client",
			versionRange: "^1.0.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "commandsExecutor",
			kind: "Async"
		}
	},
	{
		channelName: "command",
		module: {
			name: "@redis/client",
			versionRange: "^1.0.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "sendCommand",
			kind: "Async"
		}
	},
	{
		channelName: "connect",
		module: {
			name: "@redis/client",
			versionRange: "^1.0.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "connect",
			kind: "Async"
		}
	},
	{
		channelName: "command",
		module: {
			name: "@redis/client",
			versionRange: ">=5.0.0 <5.12.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "sendCommand",
			kind: "Async"
		}
	},
	{
		channelName: "connect",
		module: {
			name: "@redis/client",
			versionRange: ">=5.0.0 <5.12.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "connect",
			kind: "Async"
		}
	},
	{
		channelName: "multi",
		module: {
			name: "@redis/client",
			versionRange: ">=5.0.0 <5.12.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "_executeMulti",
			kind: "Async"
		}
	},
	{
		channelName: "pipeline",
		module: {
			name: "@redis/client",
			versionRange: ">=5.0.0 <5.12.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "_executePipeline",
			kind: "Async"
		}
	},
	{
		channelName: "batch",
		module: {
			name: "@redis/client",
			versionRange: "^1.0.0",
			filePath: "dist/lib/client/index.js"
		},
		functionQuery: {
			className: "RedisClient",
			methodName: "multiExecutor",
			kind: "Async"
		}
	}
])();
const redisModuleNames = /* @__PURE__ */ getModuleNames(redisConfig);
const redisChannels = {
	REDIS_COMMAND: "orchestrion:redis:command",
	NODE_REDIS_COMMAND: "orchestrion:@redis/client:command",
	NODE_REDIS_EXECUTOR: "orchestrion:@redis/client:executor",
	NODE_REDIS_CONNECT: "orchestrion:@redis/client:connect",
	NODE_REDIS_MULTI: "orchestrion:@redis/client:multi",
	NODE_REDIS_PIPELINE: "orchestrion:@redis/client:pipeline",
	NODE_REDIS_BATCH: "orchestrion:@redis/client:batch"
};
// src/orchestrion/config/remix.ts
const remixInstrumentationConfig = (dir) => [
	{
		channelName: "requestHandler",
		module: {
			name: "@remix-run/server-runtime",
			versionRange: ">=2.0.0 <3",
			filePath: `${dir}/server.js`
		},
		astQuery: "FunctionExpression[id.name=\"requestHandler\"]",
		functionQuery: { kind: "Async" }
	},
	{
		channelName: "matchServerRoutes",
		module: {
			name: "@remix-run/server-runtime",
			versionRange: ">=2.0.0 <3",
			filePath: `${dir}/routeMatching.js`
		},
		functionQuery: {
			functionName: "matchServerRoutes",
			kind: "Sync"
		}
	},
	{
		channelName: "callRouteLoader",
		module: {
			name: "@remix-run/server-runtime",
			versionRange: ">=2.9.0 <3",
			filePath: `${dir}/data.js`
		},
		functionQuery: {
			functionName: "callRouteLoader",
			kind: "Async"
		}
	},
	{
		channelName: "callRouteAction",
		module: {
			name: "@remix-run/server-runtime",
			versionRange: ">=2.9.0 <3",
			filePath: `${dir}/data.js`
		},
		functionQuery: {
			functionName: "callRouteAction",
			kind: "Async"
		}
	},
	{
		channelName: "callRouteLoader",
		module: {
			name: "@remix-run/server-runtime",
			versionRange: ">=2.0.0 <2.9.0",
			filePath: `${dir}/data.js`
		},
		functionQuery: {
			functionName: "callRouteLoaderRR",
			kind: "Async"
		}
	},
	{
		channelName: "callRouteAction",
		module: {
			name: "@remix-run/server-runtime",
			versionRange: ">=2.0.0 <2.9.0",
			filePath: `${dir}/data.js`
		},
		functionQuery: {
			functionName: "callRouteActionRR",
			kind: "Async"
		}
	}
];
const remixConfig = /* @__PURE__ */ (() => ["dist", "dist/esm"].flatMap(remixInstrumentationConfig))();
const remixChannels = {
	REMIX_REQUEST_HANDLER: "orchestrion:@remix-run/server-runtime:requestHandler",
	REMIX_MATCH_SERVER_ROUTES: "orchestrion:@remix-run/server-runtime:matchServerRoutes",
	REMIX_CALL_ROUTE_LOADER: "orchestrion:@remix-run/server-runtime:callRouteLoader",
	REMIX_CALL_ROUTE_ACTION: "orchestrion:@remix-run/server-runtime:callRouteAction"
};
// src/orchestrion/config/remix-v3.ts
const remixV3Config = [
	{
		channelName: "createRouter",
		module: {
			name: "@remix-run/fetch-router",
			versionRange: ">=0.21.0 <2",
			filePath: "dist/lib/router.js"
		},
		functionQuery: {
			functionName: "createRouter",
			kind: "Sync"
		}
	},
	{
		channelName: "createAssetServer",
		module: {
			name: "@remix-run/assets",
			versionRange: ">=0.6.0 <2",
			filePath: "dist/lib/asset-server.js"
		},
		functionQuery: {
			functionName: "createAssetServer",
			kind: "Sync"
		}
	},
	{
		channelName: "createRequestListener",
		module: {
			name: "@remix-run/node-fetch-server",
			versionRange: ">=0.14.0 <1.2.0",
			filePath: "dist/lib/request-listener.js"
		},
		functionQuery: {
			functionName: "createRequestListener",
			kind: "Sync"
		}
	},
	{
		channelName: "createRequestListener",
		module: {
			name: "@remix-run/node-fetch-server",
			versionRange: ">=1.2.0 <2",
			filePath: "dist/lib/request-listener.js"
		},
		functionQuery: {
			functionName: "createInternalRequestListener",
			kind: "Sync"
		}
	},
	{
		channelName: "run",
		module: {
			name: "@remix-run/ui",
			versionRange: ">=0.8.0 <1",
			filePath: "dist/runtime/run.js"
		},
		functionQuery: {
			functionName: "run",
			kind: "Sync"
		}
	},
	{
		channelName: "run",
		module: {
			name: "@remix-run/component",
			versionRange: ">=1.0.0 <2",
			filePath: "dist/runtime/run.js"
		},
		functionQuery: {
			functionName: "run",
			kind: "Sync"
		}
	}
];
const remixV3Channels = {
	REMIX_V3_CREATE_ROUTER: "orchestrion:@remix-run/fetch-router:createRouter",
	REMIX_V3_CREATE_ASSET_SERVER: "orchestrion:@remix-run/assets:createAssetServer",
	REMIX_V3_CREATE_REQUEST_LISTENER: "orchestrion:@remix-run/node-fetch-server:createRequestListener",
	REMIX_V3_UI_RUN: "orchestrion:@remix-run/ui:run",
	REMIX_V3_COMPONENT_RUN: "orchestrion:@remix-run/component:run"
};
// src/orchestrion/config/tanstack-ai.ts
const tanstackAiConfig = [
	{
		channelName: "chat",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/chat/index.js"
		},
		functionQuery: {
			functionName: "chat",
			kind: "Sync"
		}
	},
	{
		channelName: "embed",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/embed/index.js"
		},
		functionQuery: {
			functionName: "embed",
			kind: "Async"
		}
	},
	{
		channelName: "decide",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/evaluate/index.js"
		},
		functionQuery: {
			functionName: "decide",
			kind: "Async"
		}
	},
	{
		channelName: "summarizeStream",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/summarize/index.js"
		},
		functionQuery: {
			functionName: "summarize",
			kind: "Sync"
		}
	},
	{
		channelName: "summarize",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/summarize/index.js"
		},
		functionQuery: {
			functionName: "runSummarize",
			kind: "Async"
		}
	},
	{
		channelName: "generateImage",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/generateImage/index.js"
		},
		functionQuery: {
			functionName: "runGenerateImage",
			kind: "Async"
		}
	},
	{
		channelName: "generateSpeech",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/generateSpeech/index.js"
		},
		functionQuery: {
			functionName: "runGenerateSpeech",
			kind: "Async"
		}
	},
	{
		channelName: "generateTranscription",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/generateTranscription/index.js"
		},
		functionQuery: {
			functionName: "runGenerateTranscription",
			kind: "Async"
		}
	},
	{
		channelName: "generateAudio",
		module: {
			name: "@tanstack/ai",
			versionRange: ">=1.0.0 <2.0.0",
			filePath: "dist/esm/activities/generateAudio/index.js"
		},
		functionQuery: {
			functionName: "runGenerateAudio",
			kind: "Async"
		}
	}
];
const tanstackAiModuleNames = /* @__PURE__ */ getModuleNames(tanstackAiConfig);
const tanstackAiChannels = {
	TANSTACK_AI_CHAT: "orchestrion:@tanstack/ai:chat",
	TANSTACK_AI_EMBED: "orchestrion:@tanstack/ai:embed",
	TANSTACK_AI_DECIDE: "orchestrion:@tanstack/ai:decide",
	TANSTACK_AI_SUMMARIZE: "orchestrion:@tanstack/ai:summarize",
	TANSTACK_AI_SUMMARIZE_STREAM: "orchestrion:@tanstack/ai:summarizeStream",
	TANSTACK_AI_GENERATE_IMAGE: "orchestrion:@tanstack/ai:generateImage",
	TANSTACK_AI_GENERATE_SPEECH: "orchestrion:@tanstack/ai:generateSpeech",
	TANSTACK_AI_GENERATE_TRANSCRIPTION: "orchestrion:@tanstack/ai:generateTranscription",
	TANSTACK_AI_GENERATE_AUDIO: "orchestrion:@tanstack/ai:generateAudio"
};
// src/orchestrion/config/tedious.ts
const MODULE_NAME = "tedious";
const FILE_PATH = "lib/connection.js";
const VERSION_RANGE = ">=1.11.0 <21";
const METHODS = [
	"connect",
	"execSql",
	"execSqlBatch",
	"callProcedure",
	"execBulkLoad",
	"prepare",
	"execute"
];
const tediousConfig = /* @__PURE__ */ (() => METHODS.map((methodName) => ({
	channelName: methodName,
	module: {
		name: MODULE_NAME,
		versionRange: VERSION_RANGE,
		filePath: FILE_PATH
	},
	functionQuery: {
		className: "Connection",
		methodName,
		kind: "Sync"
	}
})))();
const tediousModuleNames = /* @__PURE__ */ getModuleNames(tediousConfig);
const tediousChannels = {
	TEDIOUS_CONNECT: "orchestrion:tedious:connect",
	TEDIOUS_EXEC_SQL: "orchestrion:tedious:execSql",
	TEDIOUS_EXEC_SQL_BATCH: "orchestrion:tedious:execSqlBatch",
	TEDIOUS_CALL_PROCEDURE: "orchestrion:tedious:callProcedure",
	TEDIOUS_EXEC_BULK_LOAD: "orchestrion:tedious:execBulkLoad",
	TEDIOUS_PREPARE: "orchestrion:tedious:prepare",
	TEDIOUS_EXECUTE: "orchestrion:tedious:execute"
};
// src/orchestrion/config/together-ai.ts
const togetherAiConfig = /* @__PURE__ */ (() => [...openAiCompatibleConfig({
	name: "together-ai",
	versionRange: ">=0.6.0 <1"
}), ...openAiCompatibleConfig({
	name: "together-ai",
	versionRange: ">=1.0.0 <2"
}, {
	chat: "BaseCompletions",
	embeddings: "BaseEmbeddings"
})])();
const togetherAiModuleNames = /* @__PURE__ */ getModuleNames(togetherAiConfig);
const togetherAiChannels = {
	TOGETHER_CHAT: "orchestrion:together-ai:chat",
	TOGETHER_EMBEDDINGS: "orchestrion:together-ai:embeddings"
};
// src/orchestrion/config/typesafe.ts
const typesafeConfig = /* @__PURE__ */ (() => ["dist/index.mjs", "dist/index.cjs"].map((filePath) => ({
	channelName: "system-one",
	module: {
		name: "@typesafe-ai/sdk",
		versionRange: ">=0.5.0 <1",
		filePath
	},
	functionQuery: {
		className: "TypeSafeClient",
		methodName: "systemOne",
		kind: "Sync"
	}
})))();
const typesafeModuleNames = /* @__PURE__ */ getModuleNames(typesafeConfig);
const typesafeChannels = { TYPESAFE_SYSTEM_ONE: "orchestrion:@typesafe-ai/sdk:system-one" };
// src/orchestrion/config/vercel-ai.ts
const vercelAiConfig = /* @__PURE__ */ (() => [
	...[
		"dist/index.js",
		"dist/index.mjs",
		/^dist\/core-[\w-]+\.js$/
	].map((filePath) => registrationOnly({
		name: "ai",
		versionRange: ">=7.0.0",
		filePath
	})),
	...vercelAiEntries(">=7.0.0 <7.1.14", "streamTextErrors", "streamText", "Sync"),
	...vercelAiEntries(">=7.1.14 <8.0.0", "streamTextErrors", "streamText", "Sync", [/^dist\/core-[\w-]+\.js$/]),
	...vercelAiEntries(">=4.0.0 <7.0.0", "generateText", "generateText", "Async"),
	...vercelAiEntries(">=4.0.0 <7.0.0", "streamText", "streamText", "Sync"),
	...vercelAiEntries(">=4.0.0 <7.0.0", "streamObject", "streamObject", "Sync"),
	...vercelAiEntries(">=4.0.0 <7.0.0", "generateObject", "generateObject", "Async"),
	...vercelAiEntries(">=4.0.0 <7.0.0", "embed", "embed", "Async"),
	...vercelAiEntries(">=4.0.0 <7.0.0", "embedMany", "embedMany", "Async"),
	...vercelAiEntries(">=5.0.0 <7.0.0", "resolveLanguageModel", "resolveLanguageModel", "Sync"),
	...vercelAiEntries(">=6.0.0 <7.0.0", "executeToolCall", "executeToolCall", "Async")
])();
const vercelAiChannels = {
	VERCEL_AI_GENERATE_TEXT: "orchestrion:ai:generateText",
	VERCEL_AI_STREAM_TEXT: "orchestrion:ai:streamText",
	VERCEL_AI_STREAM_TEXT_ERRORS: "orchestrion:ai:streamTextErrors",
	VERCEL_AI_STREAM_OBJECT: "orchestrion:ai:streamObject",
	VERCEL_AI_GENERATE_OBJECT: "orchestrion:ai:generateObject",
	VERCEL_AI_EMBED: "orchestrion:ai:embed",
	VERCEL_AI_EMBED_MANY: "orchestrion:ai:embedMany",
	VERCEL_AI_EXECUTE_TOOL_CALL: "orchestrion:ai:executeToolCall",
	VERCEL_AI_RESOLVE_LANGUAGE_MODEL: "orchestrion:ai:resolveLanguageModel"
};
/**
* The central list of channel injections orchestrion should perform.
*
* This module has NO side effects — it's the only thing both the runtime hook
* (`runtime/import-hook.mjs`) and the bundler plugins (`bundler/vite.ts`, …)
* import from. Adding a new instrumented method is one entry here plus one
* subscriber in `integrations/<lib>/tracing-channel.ts`.
*
* `channelName` here is the unprefixed suffix; the actual diagnostics_channel
* name is `orchestrion:${module.name}:${channelName}` (see `channels.ts`).
*/
/**
* `ai` ships a single bundled entry per module system, so each instrumented
* function needs one config entry per file (the app loads whichever matches its
* module system). This expands a single target into both.
*/
function vercelAiEntries(versionRange, channelName, functionName, kind, filePaths = ["dist/index.js", "dist/index.mjs"]) {
	return filePaths.map((filePath) => ({
		channelName,
		module: {
			name: "ai",
			versionRange,
			filePath
		},
		functionQuery: {
			functionName,
			kind
		}
	}));
}
const vercelAiModuleNames = /* @__PURE__ */ getModuleNames(vercelAiConfig);
// src/orchestrion/config/index.ts
/**
* The orchestrion code-transform configs. Every instrumentable library is here
* so the transform is all-or-nothing: whenever orchestrion is enabled, all of
* these are injected. The channel LISTENERS may live elsewhere (e.g. the NestJS
* one lives in `@bugtrack/nestjs`), but the config that decides what gets
* transformed is centralized here.
*
* This module MUST stay pure, stateless data. It is loaded in more than one realm
* at once — the build-time bundler plugin inlines it into the server chunk, while
* `@bugtrack/server-runtime-injection`'s external `register` loads its own copy from
* `node_modules` at runtime. Two identical, side-effect-free arrays are harmless;
* any module-level mutable state here would silently diverge between those copies.
*/
const BUGTRACK_INSTRUMENTATIONS = /* @__PURE__ */ (() => [
	...amqplibConfig,
	...anthropicAiConfig,
	...awsSdkConfig,
	...clickhouseConfig,
	...cronConfig,
	...dataloaderConfig,
	...expressConfig,
	...firebaseConfig,
	...genericPoolConfig,
	...googleGenAiConfig,
	...graphqlConfig,
	...groqConfig,
	...hapiConfig,
	...honoConfig,
	...ioredisConfig,
	...kafkajsConfig,
	...knexConfig,
	...koaConfig,
	...langchainConfig,
	...langgraphConfig,
	...lruMemoizerConfig,
	...flueConfig,
	...mastraConfig,
	...mcpServerConfig,
	...mistralConfig,
	...openRouterConfig,
	...mongodbConfig,
	...mongooseConfig,
	...mysql2Config,
	...mysqlConfig,
	...neonConfig,
	...nestjsConfig,
	...nitroConfig,
	...nodeCronConfig,
	...nodeScheduleConfig,
	...openaiConfig,
	...orpcConfig,
	...pgConfig,
	...piAiConfig,
	...piDurableConfig,
	...postgresJsConfig,
	...prismaConfig,
	...redisConfig,
	...remixConfig,
	...remixV3Config,
	...tanstackAiConfig,
	...tediousConfig,
	...togetherAiConfig,
	...typesafeConfig,
	...vercelAiConfig
])();
/**
* The subset of {@link BUGTRACK_INSTRUMENTATIONS} the RUNTIME loader
* (`@bugtrack/server-runtime-injection`'s `register`, reached via `--import` or
* `BugTrack.init()`) can actually apply.
*
* Registration-only configs (native-channel libraries such as `ai` v7,
* `ioredis`, `@redis/client`, `mysql2`, `mongoose`) carry the custom
* `MODULE_REGISTRATION_TRANSFORM` operator. That operator is wired into the
* BUNDLER plugins only (see `orchestrion/bundler/moduleInjectedTransform.ts`,
* applied via `bundler/options.ts`'s `customTransforms`); the runtime loader's
* `initialize()` receives no custom transforms. Attempting one of these at
* runtime therefore throws `TypeError: transform is not a function`, which the
* loader misreports as the always-on "`@bugtrack/server-runtime-injection` was
* bundled ... loads uninstrumented" warning even though nothing is wrong.
*
* Excluding them at runtime is correct, not just a way to silence the warning:
* these libraries publish their own tracing channels, and their integrations
* subscribe through `setupOnce()`,
* independently of the module-injected snippet. That snippet only fires
* `orchestrion.module-injected`, which drives the `setup()` /
* `invokeOrchestrionInstrumentation` path; for a native-channel version that
* path subscribes to the injected `orchestrion:*` channels the library never
* publishes — a no-op. So running these at runtime would add no spans. The
* snippet earns its keep only on the BUNDLER path — notably bundler-only SDKs
* (e.g. `@bugtrack/cloudflare`) that discover a loaded module via that event to
* instantiate its integration factory. `@bugtrack/node` registers its
* integrations statically, so it does not need it.
*/
const BUGTRACK_RUNTIME_INSTRUMENTATIONS = /* @__PURE__ */ (() => BUGTRACK_INSTRUMENTATIONS.filter((config) => !config.transform))();
const NOT_FORCE_BUNDLED_MODULE_NAMES = ["@nestjs/microservices"];
/**
* The unique set of package names instrumented by `BUGTRACK_INSTRUMENTATIONS`
* merged with any caller-provided `instrumentations` (e.g. `['mysql']`).
*
* Bundler plugins MUST ensure these are actually bundled rather than
* externalized: an externalized dependency is resolved from `node_modules` at
* runtime and never passes through the code transform's `onLoad`, so its
* diagnostics_channel calls are silently never injected. This includes a
* plugin's custom `instrumentations`, otherwise those extra packages can stay
* externalized and their transform never runs.
*/
function instrumentedModuleNames(instrumentations = []) {
	return [...uniq([...BUGTRACK_INSTRUMENTATIONS, ...instrumentations].map((i) => i.module.name)).filter((name) => !NOT_FORCE_BUNDLED_MODULE_NAMES.includes(name)), "@remix-run/node"];
}
/** The instrumented module names from the default BugTrack config, with no custom additions. */
const INSTRUMENTED_MODULE_NAMES = /* @__PURE__ */ instrumentedModuleNames();
/**
* The package names the SDK instruments through the orchestrion module transform (its
* diagnostics-channel injection). Pass these to a server bundler's "keep external" option so the
* packages load through Node's module loader — the only path the transform can hook — instead of
* being inlined into the server bundle. A framework that has no BugTrack bundler plugin (e.g. eve, via
* `build.externalDependencies`) is the main caller; a listed package the app doesn't use is simply
* ignored by the bundler.
*
* Unlike {@link INSTRUMENTED_MODULE_NAMES}, this is the plain instrumented set with no bundler-only
* additions — those force a helper package to be *bundled*, the opposite of keeping it external.
*/
function getInstrumentedModuleNames() {
	return uniq(BUGTRACK_INSTRUMENTATIONS.map((instrumentation) => instrumentation.module.name));
}
/**
* Returns `external` with any instrumented packages removed, so a bundler that
* uses an "external" denylist (esbuild, Bun, Rollup) still bundles — and thus
* transforms — them. Matches an exact package name (`'mysql'`) or a subpath
* (`'mysql/lib/...'`); wildcard/other patterns are left untouched. `undefined`
* is returned unchanged.
*
* Pass `moduleNames` from `instrumentedModuleNames(options.instrumentations)` so
* custom instrumentations are stripped too; it defaults to the BugTrack config
* list. (Vite uses an `ssr.noExternal` allowlist instead, so it consumes
* `instrumentedModuleNames` directly rather than this helper.)
*/
function withoutInstrumentedExternals(external, moduleNames = INSTRUMENTED_MODULE_NAMES) {
	if (!external) return;
	return external.filter((entry) => !moduleNames.some((name) => entry === name || entry.startsWith(`${name}/`)));
}
// src/orchestrion/instrumentation.ts
const INSTRUMENTED = Symbol.for("BugTrackOrchestrionInstrumented");
const warnedMissingCloudflarePlugin = /* @__PURE__ */ new Set();
/**
* Run an integration's channel-subscription callback once one of its modules is
* orchestrion-injected, and never more than once.
*
* Channel integrations must NOT subscribe eagerly at `BugTrack.init()`: Node caps
* the number of `diagnostics_channel` channels in use at 1024, and every default
* channel integration binding several channels up front would burn that budget
* for modules the app never loads. So we defer:
*
* - If a module is already injected, then a bundler transformed and loaded it
*   (which records it via `orchestrionModuleInjected`), or the runtime hook
*   injected it before `init()`, so subscribe right away.
* - Otherwise wait for the `orchestrion.module-injected` event, which fires
*   when the module is loaded and transformed, before it can publish to its
*   channels.
*
* Bun and Deno have no such channel limit and no reliable per-module injection
* tracking, so there we just subscribe immediately.
*
* Integrations that need the async-context binding for span parenting do not
* subscribe when the active strategy has none.
*
* Note: it is possible to register extra event listeners, if the same callback
* is registered multiple times. However, this is (a) not something that happens
* normally, and (b) ultimately fine, because it'll only call the callback one
* time. There'll just be a few no-op client event listeners.
*/
function invokeOrchestrionInstrumentation(client, moduleNames, callback, args, { requiresTracingChannelBinding = true } = {}) {
	(GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__ ?? (GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__ = {})).channelIntegrations = true;
	const label = moduleNames.join(", ");
	if (!tracingChannel) {
		DEBUG_BUILD && debug.log(`[instrumentation:${label}] no \`tracingChannel\` (Node < 18.19), not subscribing`);
		return;
	}
	if (hasBeenInstrumented(callback)) {
		DEBUG_BUILD && debug.log(`[instrumentation:${label}] already subscribed, skipping`);
		return;
	}
	const run = (cleanup) => {
		if (hasBeenInstrumented(callback)) return;
		if (requiresTracingChannelBinding && !hasTracingChannelBinding()) {
			DEBUG_BUILD && debug.log(`[instrumentation:${label}] no async-context binding, not subscribing`);
			return;
		}
		markInstrumented(callback);
		cleanup?.();
		DEBUG_BUILD && debug.log(`[instrumentation:${label}] subscribing to channels`);
		callback(...args);
	};
	if (isBun() || isDeno()) {
		DEBUG_BUILD && debug.log(`[instrumentation:${label}] Bun/Deno, subscribing eagerly`);
		run();
		return;
	}
	const injected = getOrchestrionInjectedModules();
	const injectedName = moduleNames.find((name) => injected.includes(name));
	if (injectedName) {
		DEBUG_BUILD && debug.log(`[instrumentation:${label}] "${injectedName}" already injected, subscribing now`);
		run();
		return;
	}
	if (DEBUG_BUILD && isCloudflareWorkers() && !GLOBAL_OBJ.__BUGTRACK_ORCHESTRION__?.bundler && !warnedMissingCloudflarePlugin.has(label)) {
		warnedMissingCloudflarePlugin.add(label);
		debug.warn(`[instrumentation:${label}] The integration for "${label}" records nothing, because the \`@bugtrack/cloudflare/vite\` plugin did not run. Add \`bugtrackCloudflareVitePlugin()\` to your Vite config.`);
	}
	DEBUG_BUILD && debug.log(`[instrumentation:${label}] not injected yet, waiting for the module to load`);
	const cleanup = client.on("orchestrion.module-injected", (moduleName) => {
		if (hasBeenInstrumented(callback)) {
			cleanup();
			return;
		}
		if (moduleNames.includes(moduleName)) {
			DEBUG_BUILD && debug.log(`[instrumentation:${label}] "${moduleName}" injected at runtime, subscribing now`);
			run(cleanup);
		}
	});
}
function hasBeenInstrumented(callback) {
	return callback[INSTRUMENTED] ?? false;
}
function markInstrumented(callback) {
	addNonEnumerableProperty(callback, INSTRUMENTED, true);
}
// src/orchestrion/channels.ts
/**
* Fully-qualified `diagnostics_channel` names that orchestrion publishes to.
*
* Orchestrion's transform always prefixes the configured `channelName` with
* `orchestrion:${module.name}:`. So a config of
*   `{ channelName: 'query', module: { name: 'mysql' } }`
* publishes to `orchestrion:mysql:query`.
*
* Subscribers (`integrations/<lib>/tracing-channel.ts`) consume the full
* prefixed string from this map; the config files set only the unprefixed
* suffix in `channelName`. Keeping both pieces in one file is what guarantees
* they don't drift apart and silently stop firing.
*
* Kept sorted alphabetically by module so concurrent additions insert at different
* points rather than all appending to the end (fewer merge conflicts).
*/
const CHANNELS = /* @__PURE__ */ (() => ({
	...amqplibChannels,
	...anthropicAiChannels,
	...awsSdkChannels,
	...clickhouseChannels,
	...cronChannels,
	...dataloaderChannels,
	...expressChannels,
	...firebaseChannels,
	...genericPoolChannels,
	...googleGenAiChannels,
	...graphqlChannels,
	...groqChannels,
	...hapiChannels,
	...honoChannels,
	...ioredisChannels,
	...kafkajsChannels,
	...knexChannels,
	...koaChannels,
	...langchainChannels,
	...langgraphChannels,
	...lruMemoizerChannels,
	...mastraChannels,
	...mcpServerChannels,
	...mistralChannels,
	...openRouterChannels,
	...mongodbChannels,
	...mongooseChannels,
	...mysql2Channels,
	...mysqlChannels,
	...neonChannels,
	...nestjsChannels,
	...nodeCronChannels,
	...nodeScheduleChannels,
	...openaiChannels,
	...orpcChannels,
	...pgChannels,
	...piAiChannels,
	...piDurableChannels,
	...postgresJsChannels,
	...prismaChannels,
	...redisChannels,
	...remixChannels,
	...tanstackAiChannels,
	...tediousChannels,
	...togetherAiChannels,
	...typesafeChannels,
	...vercelAiChannels
}))();
export { firebaseModuleNames as $, mysql2ModuleNames as A, langgraphModuleNames as B, orpcModuleNames as C, nestjsChannels as D, nodeCronModuleNames as E, mistralModuleNames as F, ioredisModuleNames as G, langchainModuleNames as H, mcpServerModuleNames as I, hapiModuleNames as J, MODULE_REGISTRATION_TRANSFORM as K, piDurableModuleNames as L, mongooseModuleNames as M, mongodbModuleNames as N, neonModuleNames as O, openRouterModuleNames as P, genericPoolModuleNames as Q, mastraModuleNames as R, pgModuleNames as S, nodeScheduleModuleNames as T, koaModuleNames as U, langchainEmbeddingsChannels as V, kafkajsModuleNames as W, graphqlModuleNames as X, groqModuleNames as Y, googleGenAiModuleNames as Z, redisModuleNames as _, INSTRUMENTED_MODULE_NAMES as a, awsSdkModuleNames as at, prismaModuleNames as b, withoutInstrumentedExternals as c, bindSpanToChannelStore as ct, togetherAiModuleNames as d, expressModuleNames as et, tediousModuleNames as f, remixChannels as g, remixV3Config as h, BUGTRACK_RUNTIME_INSTRUMENTATIONS as i, amqplibModuleNames as it, MONGOOSE_CONTEXT_CAPTURE_CHANNELS as j, mysqlModuleNames as k, vercelAiModuleNames as l, bindTracingChannelToSpan as lt, remixV3Channels as m, invokeOrchestrionInstrumentation as n, clickhouseModuleNames as nt, getInstrumentedModuleNames as o, subscribe as ot, tanstackAiModuleNames as p, honoModuleNames as q, BUGTRACK_INSTRUMENTATIONS as r, anthropicAiModuleNames as rt, instrumentedModuleNames as s, tracingChannel as st, CHANNELS as t, cronModuleNames as tt, typesafeModuleNames as u, safeChannelCallback as ut, PRISMA_LAZY_TERMINALS as v, openaiModuleNames as w, postgresJsModuleNames as x, prismaChannels as y, lruMemoizerModuleNames as z };

//# sourceMappingURL=channels.js.map