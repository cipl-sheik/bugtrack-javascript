let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_core = require("@bugtrack/core");
// src/server/routeParametrization.ts
const BRACED_SEGMENT_REGEX = /^(.*?)\{(-?)\$([^}]*)\}(.*)$/;
const parsedRoutePatterns = /* @__PURE__ */ new Map();
function parseRoutePattern(pattern) {
	const cached = parsedRoutePatterns.get(pattern);
	if (cached) return cached;
	const parts = pattern.split("/").filter(Boolean);
	const segments = [];
	let affixLength = 0;
	for (let i = 0; i < parts.length; i++) {
		const part = parts[i];
		const braced = part.match(BRACED_SEGMENT_REGEX);
		if (part === "$" || braced && !braced[3] && !braced[2]) {
			const rest = parts.slice(i + 1).join("/");
			const prefix = braced?.[1] ?? "";
			const suffix = (braced?.[4] ?? "") + (rest ? `/${rest}` : "");
			segments.push({
				kind: "splat",
				prefix: prefix.toLowerCase(),
				suffix: suffix.toLowerCase()
			});
			affixLength += prefix.length + suffix.length;
			break;
		}
		if (part.startsWith("$")) segments.push({
			kind: "param",
			prefix: "",
			suffix: ""
		});
		else if (braced?.[3]) {
			const [, prefix = "", optional, , suffix = ""] = braced;
			segments.push({
				kind: optional ? "optional" : "param",
				prefix: prefix.toLowerCase(),
				suffix: suffix.toLowerCase()
			});
			affixLength += prefix.length + suffix.length;
		} else segments.push({
			kind: "static",
			value: part.toLowerCase()
		});
	}
	const parsed = {
		segments,
		isIndex: pattern.endsWith("/"),
		affixLength
	};
	parsedRoutePatterns.set(pattern, parsed);
	return parsed;
}
function hasAffixes(value, prefix, suffix) {
	return value.startsWith(prefix) && value.endsWith(suffix) && value.length >= prefix.length + suffix.length;
}
function isBetterScore(a, b) {
	if (a.statics !== b.statics) return a.statics > b.statics;
	if (a.dynamics !== b.dynamics) return a.dynamics > b.dynamics;
	return a.optionals > b.optionals;
}
/**
* Returns the best score with which `segments` match the remaining path `parts`, or `undefined` if they don't match.
* Like TanStack Router, a path part matched by a static, param or optional segment adds to the respective score,
* weighted so that earlier parts outweigh all later ones.
*/
function scoreMatch(segments, parts, si, pi, score) {
	const segment = segments[si];
	if (!segment) return pi === parts.length ? score : void 0;
	const part = parts[pi];
	const weight = 2 ** (parts.length - pi - 1);
	switch (segment.kind) {
		case "static": return part === segment.value ? scoreMatch(segments, parts, si + 1, pi + 1, {
			...score,
			statics: score.statics + weight
		}) : void 0;
		case "param": return part !== void 0 && hasAffixes(part, segment.prefix, segment.suffix) ? scoreMatch(segments, parts, si + 1, pi + 1, {
			...score,
			dynamics: score.dynamics + weight
		}) : void 0;
		case "optional": {
			const skipped = scoreMatch(segments, parts, si + 1, pi, score);
			const consumed = part !== void 0 && hasAffixes(part, segment.prefix, segment.suffix) ? scoreMatch(segments, parts, si + 1, pi + 1, {
				...score,
				optionals: score.optionals + weight
			}) : void 0;
			if (!skipped || !consumed) return skipped || consumed;
			return isBetterScore(consumed, skipped) ? consumed : skipped;
		}
		case "splat":
			if (!segment.prefix && !segment.suffix) return score;
			return part !== void 0 && hasAffixes(parts.slice(pi).join("/"), segment.prefix, segment.suffix) ? score : void 0;
	}
}
function isMoreSpecific(a, b) {
	if (a.score.statics !== b.score.statics || a.score.dynamics !== b.score.dynamics || a.score.optionals !== b.score.optionals) return isBetterScore(a.score, b.score);
	if (a.route.isIndex !== b.route.isIndex) return a.route.isIndex;
	if (a.route.segments.length !== b.route.segments.length) return a.route.segments.length > b.route.segments.length;
	return a.route.affixLength > b.route.affixLength;
}
/**
* Matches a URL pathname against a list of TanStack Start route patterns (the `fullPaths` of the generated route tree).
* Supports `$param`, `prefix{$param}suffix`, optional `{-$param}` and splat (`$`, `{$}`) segments, as well as
* index routes (trailing slash). If several patterns match, the most specific one is picked the way TanStack Router
* picks it.
*/
function matchUrlToRoutePattern(pathname, patterns) {
	if (pathname === "/" && patterns.includes("/")) return "/";
	const parts = pathname.toLowerCase().split("/").filter(Boolean);
	let best;
	for (const pattern of patterns) {
		const route = parseRoutePattern(pattern);
		const score = scoreMatch(route.segments, parts, 0, 0, {
			statics: 0,
			dynamics: 0,
			optionals: 0
		});
		if (score && (!best || isMoreSpecific({
			score,
			route
		}, best))) best = {
			pattern,
			score,
			route
		};
	}
	return best?.pattern;
}
/**
* Updates the active root span with a parametrized route name.
*/
function updateSpanWithRouteParametrization(method, pathname, patterns) {
	const matchedPattern = matchUrlToRoutePattern(pathname, patterns);
	if (!matchedPattern) return;
	const activeSpan = (0, _bugtrack_core.getActiveSpan)();
	if (!activeSpan) return;
	const rootSpan = (0, _bugtrack_core.getRootSpan)(activeSpan);
	if ((0, _bugtrack_core.spanToJSON)(rootSpan).attributes?.[_bugtrack_conventions_attributes.HTTP_ROUTE]) return;
	const transactionName = `${method} ${matchedPattern}`;
	(0, _bugtrack_core.updateSpanName)(rootSpan, transactionName);
	rootSpan.setAttribute(_bugtrack_conventions_attributes.HTTP_ROUTE, matchedPattern);
	rootSpan.setAttribute(_bugtrack_conventions_attributes.BUGTRACK_SEGMENT_NAME_SOURCE, "route");
	(0, _bugtrack_core.getCurrentScope)().setTransactionName(transactionName);
}
exports.matchUrlToRoutePattern = matchUrlToRoutePattern;
exports.updateSpanWithRouteParametrization = updateSpanWithRouteParametrization;

//# sourceMappingURL=routeParametrization.js.map