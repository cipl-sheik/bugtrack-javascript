import { createHash } from "node:crypto";
import { TraceFlags } from "@opentelemetry/api";
import { BUGTRACK_LINK_TYPE, BUGTRACK_ORIGIN, CACHE_HIT, CACHE_ITEM_AGE, CACHE_KEY, CACHE_OPERATION, CACHE_TAGS, CACHE_TTL, CODE_FILE_PATH } from "@bugtrack/conventions/attributes";
import { CACHE_GET, CACHE_PUT } from "@bugtrack/conventions/op";
import { CACHE_OPERATION_NAMES, LRUMap, debug, defineIntegration, extractTraceparentData, fill, getActiveSpan, getClient, hasSpanStreamingEnabled, hasSpansEnabled, spanIsSampled, spanToTraceHeader, startSpan, timestampInSeconds } from "@bugtrack/core";
import { DEBUG_BUILD } from "../common/debug-build.js";
import { getCacheFunctionSourceFile } from "./useCacheSourceFile.js";
// src/server/useCacheInstrumentation.ts
const NEXT_CACHE_HANDLERS_MAP = Symbol.for("@next/cache-handlers-map");
const NEXT_PRIVATE_CACHE_HANDLER = Symbol.for("@next/cache-handlers-private");
const BUGTRACK_CACHE_INSTRUMENTED = Symbol.for("bugtrack.nextjs.cacheHandlersInstrumented");
const BUGTRACK_WRAPPED_HANDLERS = Symbol.for("bugtrack.nextjs.wrappedCacheHandlers");
const BUGTRACK_CACHE_ORIGINS = Symbol.for("bugtrack.nextjs.cacheOrigins");
const INTEGRATION_NAME = "NextjsUseCache";
const CACHE_SPAN_ORIGIN = "auto.cache.nextjs";
const CACHE_ORIGIN_LINK_TYPE = "cache_origin";
const CACHE_ORIGINS_MAX_SIZE = 2e3;
const NEXT_INFINITE_CACHE = 0xfffffffe;
const NEXT_DEV_MIN_EXPIRE = 300;
/**
* Cache keys are long serialized payloads (function id + arguments), so spans carry a digest
* instead. This bounds span size, avoids leaking user data, and still groups identical keys.
*/
function keyDigest(cacheKey) {
	return createHash("sha1").update(cacheKey).digest("hex").slice(0, 12);
}
/**
* Cache reads can be hot, so all span work (including key hashing) is skipped without a sampled
* parent span. Background revalidations still pass: they parent to the serving request's
* (possibly already finished) root span.
*/
function shouldRecordCacheSpan() {
	const activeSpan = getActiveSpan();
	return !!activeSpan && spanIsSampled(activeSpan);
}
function startCacheSpan(op, digest, extraAttributes, callback) {
	const client = getClient();
	return startSpan({
		name: client && hasSpanStreamingEnabled(client) ? op : digest,
		op,
		attributes: {
			[BUGTRACK_ORIGIN]: CACHE_SPAN_ORIGIN,
			[CACHE_KEY]: [digest],
			[CACHE_OPERATION]: CACHE_OPERATION_NAMES[op],
			...extraAttributes
		}
	}, callback);
}
/**
* Safety net for custom handlers that return entries past `expire`: Next.js discards those and
* re-runs the function. Its default handler already returns no entry in that case.
*/
function isExpired(ageMs, expire) {
	if (ageMs === void 0 || typeof expire !== "number") return false;
	return ageMs > (process.env.NODE_ENV === "development" ? Math.max(expire, NEXT_DEV_MIN_EXPIRE) : expire) * 1e3;
}
/**
* A missing entry is a miss. Next.js' default handler also returns no entry for expired, evicted,
* or tag-invalidated entries, so those count as misses too. Returns whether the read was a hit.
*/
function recordCacheEntry(span, entry) {
	if (entry === void 0) {
		span.setAttribute(CACHE_HIT, false);
		return false;
	}
	const { timestamp, expire, tags } = entry ?? {};
	const ageMs = typeof timestamp === "number" ? timestampInSeconds() * 1e3 - timestamp : void 0;
	const hit = !isExpired(ageMs, expire);
	span.setAttribute(CACHE_HIT, hit);
	if (ageMs !== void 0) span.setAttribute(CACHE_ITEM_AGE, Math.max(0, Math.round(ageMs / 1e3)));
	if (typeof expire === "number" && expire >= 0 && expire < NEXT_INFINITE_CACHE) span.setAttribute(CACHE_TTL, expire);
	const stringTags = Array.isArray(tags) ? tags.filter((tag) => typeof tag === "string") : [];
	if (stringTags.length > 0) span.setAttribute(CACHE_TAGS, stringTags);
	return hit;
}
function getCacheOrigins() {
	const globalWithCacheHandlers = globalThis;
	if (!globalWithCacheHandlers[BUGTRACK_CACHE_ORIGINS]) globalWithCacheHandlers[BUGTRACK_CACHE_ORIGINS] = new LRUMap(CACHE_ORIGINS_MAX_SIZE);
	return globalWithCacheHandlers[BUGTRACK_CACHE_ORIGINS];
}
/**
* Links a cache hit to the fill that wrote this entry revision. A hit whose origin is unknown gets
* no link, never a stale one.
*/
function linkCacheOrigin(span, originKey, entry) {
	const context = getPatchedCacheOrigin(entry) ?? getRememberedCacheOrigin(originKey, entry);
	if (context) span.addLink({
		context,
		attributes: { [BUGTRACK_LINK_TYPE]: CACHE_ORIGIN_LINK_TYPE }
	});
}
/**
* Next.js writes an entry only after it runs the cached function, and it never writes back a hit.
* So a patched origin always belongs to the entry revision that carries it. Links point only at
* sampled traces.
*/
function getPatchedCacheOrigin(entry) {
	const { __bugtrackCacheOrigin } = entry ?? {};
	const origin = typeof __bugtrackCacheOrigin === "string" ? extractTraceparentData(__bugtrackCacheOrigin) : void 0;
	return origin?.traceId && origin.parentSpanId && origin.parentSampled ? {
		traceId: origin.traceId,
		spanId: origin.parentSpanId,
		traceFlags: TraceFlags.SAMPLED
	} : void 0;
}
/** The table can outlive the entry revision it remembers, so the fill timestamp must match. */
function getRememberedCacheOrigin(originKey, entry) {
	const origin = getCacheOrigins().get(originKey);
	const { timestamp } = entry ?? {};
	return origin && origin.entryTimestamp === timestamp ? origin.context : void 0;
}
/**
* Handlers get the patched promise, not the original one. Some handlers copy the entry in their own
* `then`, which can run before a callback that is added later.
*/
function patchCacheOrigin(pendingEntry, origin) {
	const patchedEntry = Promise.resolve(pendingEntry).then((entry) => {
		if (typeof entry === "object" && entry !== null) try {
			entry.__bugtrackCacheOrigin = origin;
		} catch (error) {
			DEBUG_BUILD && debug.warn("Failed to patch a Next.js cache fill origin", error);
		}
		return entry;
	});
	patchedEntry.catch(() => void 0);
	return patchedEntry;
}
/**
* Remembers the `cache.put` span as the origin of the entry revision it wrote. The handler drains
* `pendingEntry` before the write resolves, so the read here resolves immediately.
* An entry without a numeric `timestamp` has no revision identity and is not remembered.
*/
function rememberCacheOrigin(originKey, span, pendingEntry) {
	Promise.resolve(pendingEntry).then((entry) => {
		try {
			const { timestamp } = entry ?? {};
			if (typeof timestamp === "number") getCacheOrigins().set(originKey, {
				context: span.spanContext(),
				entryTimestamp: timestamp
			});
		} catch (error) {
			DEBUG_BUILD && debug.warn("Failed to remember a Next.js cache fill origin", error);
		}
	}, () => {});
}
function isCacheHandler(value) {
	return typeof value === "object" && value !== null && typeof value.get === "function" && typeof value.set === "function";
}
function getWrappedHandlers() {
	const globalWithCacheHandlers = globalThis;
	if (!globalWithCacheHandlers[BUGTRACK_WRAPPED_HANDLERS]) globalWithCacheHandlers[BUGTRACK_WRAPPED_HANDLERS] = /* @__PURE__ */ new WeakSet();
	return globalWithCacheHandlers[BUGTRACK_WRAPPED_HANDLERS];
}
let wrappedHandlerCount = 0;
function instrumentHandler(handler) {
	try {
		const wrappedHandlers = getWrappedHandlers();
		if (!isCacheHandler(handler) || wrappedHandlers.has(handler)) return;
		wrappedHandlers.add(handler);
		const originKeyPrefix = `${wrappedHandlerCount++}:`;
		fill(handler, "get", (originalGet) => {
			return function(cacheKey, softTags) {
				if (!shouldRecordCacheSpan()) return originalGet.call(this, cacheKey, softTags);
				const digest = keyDigest(cacheKey);
				return startCacheSpan(CACHE_GET, digest, {}, (span) => Promise.resolve(originalGet.call(this, cacheKey, softTags)).then((entry) => {
					try {
						if (recordCacheEntry(span, entry)) linkCacheOrigin(span, originKeyPrefix + digest, entry);
					} catch (error) {
						DEBUG_BUILD && debug.warn("Failed to read Next.js cache entry metadata", error);
					}
					return entry;
				}));
			};
		});
		fill(handler, "set", (originalSet) => {
			return function(cacheKey, pendingEntry) {
				if (!shouldRecordCacheSpan()) return originalSet.call(this, cacheKey, pendingEntry);
				const digest = keyDigest(cacheKey);
				const sourceFile = getCacheFunctionSourceFile(cacheKey);
				return startCacheSpan(CACHE_PUT, digest, sourceFile ? { [CODE_FILE_PATH]: sourceFile } : {}, (span) => {
					if (!span.isRecording()) return originalSet.call(this, cacheKey, pendingEntry);
					const patchedEntry = patchCacheOrigin(pendingEntry, spanToTraceHeader(span));
					return Promise.resolve(originalSet.call(this, cacheKey, patchedEntry)).then((result) => {
						rememberCacheOrigin(originKeyPrefix + digest, span, patchedEntry);
						return result;
					});
				});
			};
		});
	} catch (error) {
		DEBUG_BUILD && debug.warn("Failed to instrument a Next.js cache handler", error);
	}
}
function instrumentHandlersMap(handlersMap) {
	for (const handler of handlersMap.values()) instrumentHandler(handler);
	fill(handlersMap, "set", (originalSet) => {
		return function(kind, handler) {
			const result = originalSet.call(this, kind, handler);
			instrumentHandler(handler);
			return result;
		};
	});
}
/**
* Calls `onValue` with the registry value now, or when Next.js assigns it. Both orderings occur:
* `next start` creates the registries before `instrumentation.ts` loads, the dev server after.
*/
function instrumentWhenAssigned(symbol, onValue) {
	const globalWithCacheHandlers = globalThis;
	const existingValue = globalWithCacheHandlers[symbol];
	if (existingValue !== void 0) {
		onValue(existingValue);
		return;
	}
	let storedValue;
	Object.defineProperty(globalWithCacheHandlers, symbol, {
		configurable: true,
		enumerable: false,
		get: () => storedValue,
		set: (value) => {
			storedValue = value;
			onValue(value);
		}
	});
}
/** Installs the `use cache` handler instrumentation once per process.
*
*  Only exported for testing.
*
*  @internal
*/
function _instrumentUseCacheHandlers() {
	try {
		const globalWithCacheHandlers = globalThis;
		if (globalWithCacheHandlers[BUGTRACK_CACHE_INSTRUMENTED]) return;
		globalWithCacheHandlers[BUGTRACK_CACHE_INSTRUMENTED] = true;
		instrumentWhenAssigned(NEXT_CACHE_HANDLERS_MAP, (value) => {
			if (value instanceof Map) instrumentHandlersMap(value);
		});
		instrumentWhenAssigned(NEXT_PRIVATE_CACHE_HANDLER, instrumentHandler);
	} catch (error) {
		DEBUG_BUILD && debug.warn("Failed to instrument Next.js cache handlers", error);
	}
}
/**
* Traces reads and writes of Next.js `use cache` functions, including whether a read was a cache hit or miss.
*/
const nextjsUseCacheIntegration = defineIntegration(() => {
	return {
		name: INTEGRATION_NAME,
		setup(client) {
			if (hasSpansEnabled(client.getOptions())) _instrumentUseCacheHandlers();
		}
	};
});
export { _instrumentUseCacheHandlers, nextjsUseCacheIntegration };

//# sourceMappingURL=useCacheInstrumentation.js.map