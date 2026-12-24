export declare const FILTERED_VALUE = "[Filtered]";
export declare const SENSITIVE_KEY_SNIPPETS: string[];
/**
 * Extra substrings matched only against individual Cookie / Set-Cookie **names** (not header names),
 * so we can cover common session secrets that do not match {@link SENSITIVE_KEY_SNIPPETS}
 * (e.g. `connect.sid` does not contain `session`) without false positives on arbitrary HTTP headers.
 *
 * Cookie names are checked with the same `includes()` list as headers plus these entries; omit redundant
 * cookie-only snippets that are already implied by a header match (e.g. `oauth` → `auth`, `id_token` → `token`,
 * `next-auth` → `auth`).
 */
export declare const SENSITIVE_COOKIE_NAME_SNIPPETS: string[];
/**
 * Extra substrings matched only against HTTP header **names**.
 *
 * `x-void-email`: the Void platform (void.cloud) delivers an inbound email to the app as a request with the
 * headers `x-void-email-recipient` (the address) and `x-void-email-receipt` (a delivery token).
 */
export declare const SENSITIVE_HEADER_NAME_SNIPPETS: string[];
//# sourceMappingURL=filtering-snippets.d.ts.map