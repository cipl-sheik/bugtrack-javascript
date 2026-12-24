let _bugtrack_core = require("@bugtrack/core");
let _bugtrack_browser_utils = require("@bugtrack/browser-utils");
// src/helpers.ts
const WINDOW = _bugtrack_core.GLOBAL_OBJ;
let ignoreOnError = 0;
const ignoredErrorReports = [];
/**
* @hidden
*/
function shouldIgnoreOnError(data) {
	if (ignoreOnError > 0) return true;
	const index = data ? ignoredErrorReports.findIndex((report) => isSameErrorReport(report, data)) : -1;
	if (index === -1) return false;
	ignoredErrorReports.splice(index, 1);
	return true;
}
/**
* Skips the next `onerror` report that matches `report`, once. A report that
* never arrives is forgotten after the current task.
*
* @hidden
*/
function ignoreNextOnErrorMatching(report) {
	ignoredErrorReports.push(report);
	setTimeout(() => {
		const index = ignoredErrorReports.indexOf(report);
		if (index !== -1) ignoredErrorReports.splice(index, 1);
	});
}
function isSameErrorReport(a, b) {
	return a.msg === b.msg && a.url === b.url && a.line === b.line && a.column === b.column;
}
/**
* @hidden
*/
function ignoreNextOnError() {
	ignoreOnError++;
	setTimeout(() => {
		ignoreOnError--;
	});
}
/**
* Instruments the given function and sends an event to BugTrack every time the
* function throws an exception.
*
* @param fn A function to wrap. It is generally safe to pass an unbound function, because the returned wrapper always
* has a correct `this` context.
* @returns The wrapped function.
* @hidden
*/
function wrap(fn, options = {}) {
	function isFunction(fn) {
		return typeof fn === "function";
	}
	if (!isFunction(fn)) return fn;
	try {
		if (Object.prototype.hasOwnProperty.call(fn, "__bugtrack_wrapped__")) {
			const wrapper = fn.__bugtrack_wrapped__;
			if (typeof wrapper === "function") return wrapper;
			else return fn;
		}
		if ((0, _bugtrack_core.getOriginalFunction)(fn)) return fn;
	} catch {
		return fn;
	}
	const bugtrackWrapped = function(...args) {
		try {
			const wrappedArguments = args.map((arg) => wrap(arg, options));
			return fn.apply(this, wrappedArguments);
		} catch (ex) {
			const catchSite = /* @__PURE__ */ new Error();
			ignoreNextOnError();
			(0, _bugtrack_core.withScope)((scope) => {
				scope.addEventProcessor((event) => {
					if (options.mechanism) {
						(0, _bugtrack_core.addExceptionTypeValue)(event, void 0, void 0);
						(0, _bugtrack_core.addExceptionMechanism)(event, options.mechanism);
					}
					event.extra = {
						...event.extra,
						arguments: args
					};
					return event;
				});
				(0, _bugtrack_core.captureException)(ex, { bugtrackWrappedCatchSite: catchSite });
			});
			throw ex;
		}
	};
	try {
		for (const property in fn) if (Object.prototype.hasOwnProperty.call(fn, property)) bugtrackWrapped[property] = fn[property];
	} catch {}
	(0, _bugtrack_core.markFunctionWrapped)(bugtrackWrapped, fn);
	(0, _bugtrack_core.addNonEnumerableProperty)(fn, "__bugtrack_wrapped__", bugtrackWrapped);
	try {
		if (Object.getOwnPropertyDescriptor(bugtrackWrapped, "name").configurable) Object.defineProperty(bugtrackWrapped, "name", { get() {
			return fn.name;
		} });
	} catch {}
	return bugtrackWrapped;
}
/**
* Get HTTP request data from the current page.
*
* The `Referer` header has `dataCollection.urlQueryParams` of `client` applied. `url` is unfiltered, so
* callers must pass it through `filterCollectedUrl`.
*/
function getHttpRequestData(client) {
	const url = (0, _bugtrack_browser_utils.getLocationHref)();
	const { referrer } = WINDOW.document || {};
	const { userAgent } = WINDOW.navigator || {};
	return {
		url,
		headers: {
			...referrer && { Referer: (0, _bugtrack_core.filterCollectedUrl)(referrer, client) },
			...userAgent && { "User-Agent": userAgent }
		}
	};
}
exports.WINDOW = WINDOW;
exports.getHttpRequestData = getHttpRequestData;
exports.ignoreNextOnError = ignoreNextOnError;
exports.ignoreNextOnErrorMatching = ignoreNextOnErrorMatching;
exports.shouldIgnoreOnError = shouldIgnoreOnError;
exports.wrap = wrap;

//# sourceMappingURL=helpers.js.map