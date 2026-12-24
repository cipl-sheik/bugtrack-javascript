/**
 * Attributes that holds the sample rate that was locally applied to a span.
 * If this attribute is not defined, it means that the span inherited a sampling decision.
 *
 * NOTE: Is only defined on root spans.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_SAMPLE_RATE = "bugtrack.sample_rate";
/**
 * Attribute holding the sample rate of the previous trace.
 * This is used to sample consistently across subsequent traces in the browser SDK.
 *
 * Note: Only defined on root spans, if opted into consistent sampling
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_PREVIOUS_TRACE_SAMPLE_RATE = "bugtrack.previous_trace_sample_rate";
/**
 * Use this attribute to represent the operation of a span.
 * @deprecated Use `BUGTRACK_OP` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_OP = "bugtrack.op";
/**
 * Use this attribute to represent the origin of a span.
 * @deprecated Use `BUGTRACK_ORIGIN` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_ORIGIN = "bugtrack.origin";
/**
 * Holds the human-readable span status message (e.g. set via
 * `span.setStatus({ code, message })`).
 *
 * Streamed (v2) span statuses are reduced to `ok`/`error`, so we preserve the
 * message as an attribute instead of dropping it. This mirrors the attribute
 * BugTrack's OTLP ingestion uses for the same purpose.
 * @deprecated Use `BUGTRACK_STATUS_MESSAGE` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_STATUS_MESSAGE = "bugtrack.status.message";
/**
 * The reason why an idle span finished.
 * @deprecated Use `BUGTRACK_IDLE_SPAN_FINISH_REASON` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_IDLE_SPAN_FINISH_REASON = "bugtrack.idle_span_finish_reason";
/** The unit of a measurement, which may be stored as a TimedEvent. */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_MEASUREMENT_UNIT = "bugtrack.measurement_unit";
/** The value of a measurement, which may be stored as a TimedEvent. */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_MEASUREMENT_VALUE = "bugtrack.measurement_value";
/**
 * The release version of the application
 * @deprecated Use `BUGTRACK_RELEASE` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_RELEASE = "bugtrack.release";
/**
 * The environment name (e.g., "production", "staging", "development")
 * @deprecated Use `BUGTRACK_ENVIRONMENT` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_ENVIRONMENT = "bugtrack.environment";
/**
 * The segment name (e.g., "GET /users")
 * @deprecated Use `BUGTRACK_SEGMENT_NAME` `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_SEGMENT_NAME = "bugtrack.segment.name";
/**
 * The id of the segment that this span belongs to.
 * @deprecated Use `BUGTRACK_SEGMENT_ID` `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_SEGMENT_ID = "bugtrack.segment.id";
/**
 * The name of the BugTrack SDK (e.g., "bugtrack.php", "bugtrack.javascript")
 * @deprecated Use `BUGTRACK_SDK_NAME` `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_SDK_NAME = "bugtrack.sdk.name";
/**
 * The version of the BugTrack SDK
 * @deprecated Use `BUGTRACK_SDK_VERSION` `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_SDK_VERSION = "bugtrack.sdk.version";
/**
 * The list of integrations enabled in the BugTrack SDK (e.g., ["EventFilters", "BrowserTracing"])
 * @deprecated Use `BUGTRACK_SDK_INTEGRATIONS` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_SDK_INTEGRATIONS = "bugtrack.sdk.integrations";
/**
 * The user ID
 * @deprecated Use `USER_ID` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_USER_ID = "user.id";
/**
 * The user email
 * @deprecated Use `USER_EMAIL` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_USER_EMAIL = "user.email";
/**
 * The user IP address
 * @deprecated Use `USER_IP_ADDRESS` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_USER_IP_ADDRESS = "user.ip_address";
/**
 * The user username
 * @deprecated Use `USER_NAME` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_USER_USERNAME = "user.name";
/**
 * A custom span name set by users guaranteed to be taken over any automatically
 * inferred name. This attribute is removed before the span is sent.
 *
 * @internal only meant for internal SDK usage
 * @hidden
 */
export declare const SEMANTIC_ATTRIBUTE_BUGTRACK_CUSTOM_SPAN_NAME = "bugtrack.custom_span_name";
/**
 * The id of the profile that this span occurred in.
 * @deprecated Use `BUGTRACK_PROFILE_ID` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_PROFILE_ID = "bugtrack.profile_id";
/**
 * @deprecated Use `BUGTRACK_EXCLUSIVE_TIME` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_EXCLUSIVE_TIME = "bugtrack.exclusive_time";
/**
 * @deprecated Use `CACHE_HIT` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_CACHE_HIT = "cache.hit";
/**
 * @deprecated Use `CACHE_KEY` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_CACHE_KEY = "cache.key";
/**
 * @deprecated Use `CACHE_ITEM_SIZE` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_CACHE_ITEM_SIZE = "cache.item_size";
/**
 * @deprecated Use `HTTP_REQUEST_METHOD` from `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_HTTP_REQUEST_METHOD = "http.request.method";
/**
 * @deprecated Use `URL_FULL` `@bugtrack/conventions/attributes` instead.
 */
export declare const SEMANTIC_ATTRIBUTE_URL_FULL = "url.full";
/**
 * A span link attribute to mark the link as a special span link.
 *
 * Known values:
 * - `previous_trace`: The span links to the frontend root span of the previous trace.
 * - `next_trace`: The span links to the frontend root span of the next trace. (Not set by the SDK)
 *
 * Other values may be set as appropriate.
 * @deprecated Use `BUGTRACK_LINK_TYPE` from `@bugtrack/conventions/attributes` instead.
 * @see https://develop.bugtrack.dev/sdk/telemetry/traces/span-links/#link-types
 */
export declare const SEMANTIC_LINK_ATTRIBUTE_LINK_TYPE = "bugtrack.link.type";
/**
 * =============================================================================
 * GEN AI ATTRIBUTES
 * Based on OpenTelemetry Semantic Conventions for Generative AI
 * @see https://opentelemetry.io/docs/specs/semconv/gen-ai/
 * =============================================================================
 */
/**
 * The conversation ID for linking messages across API calls.
 * For OpenAI Assistants API: thread_id
 * For LangGraph: configurable.thread_id
 * @deprecated Use `GEN_AI_CONVERSATION_ID` from `@bugtrack/conventions/attributes` instead.
 */
export declare const GEN_AI_CONVERSATION_ID_ATTRIBUTE = "gen_ai.conversation.id";
//# sourceMappingURL=semanticAttributes.d.ts.map