let _bugtrack_core = require("@bugtrack/core");
// src/transport.ts
/**
* How many payloads the buffer holds before it starts rejecting new ones.
*
* With `cacheClient` a single client is reused across an isolate's invocations, so one buffer now has to absorb
* the payloads of many invocations rather than one. 256 is the size that held up under load testing that scenario.
*/
const DEFAULT_TRANSPORT_BUFFER_SIZE = 256;
/**
* This is a modified promise buffer that collects tasks until drain is called.
* We need this in the edge runtime because edge function invocations may not share I/O objects, like fetch requests
* and responses, and the normal PromiseBuffer inherently buffers stuff inbetween incoming requests.
*
* A limitation we need to be aware of is that DEFAULT_TRANSPORT_BUFFER_SIZE is the maximum amount of payloads the
* SDK can send for a given edge function invocation.
*/
var IsolatedPromiseBuffer = class {
	constructor(_bufferSize = DEFAULT_TRANSPORT_BUFFER_SIZE) {
		this.$ = [];
		this._taskProducers = [];
		this._bufferSize = _bufferSize;
	}
	/**
	* @inheritdoc
	*/
	add(taskProducer) {
		if (this._taskProducers.length >= this._bufferSize) return Promise.reject(_bugtrack_core.BUGTRACK_BUFFER_FULL_ERROR);
		this._taskProducers.push(taskProducer);
		return Promise.resolve({});
	}
	/**
	* @inheritdoc
	*/
	drain(timeout) {
		const oldTaskProducers = [...this._taskProducers];
		this._taskProducers = [];
		const drainController = new AbortController();
		this.drainSignal = drainController.signal;
		const tasks = oldTaskProducers.map((taskProducer) => {
			try {
				return taskProducer();
			} catch (error) {
				return Promise.reject(error);
			}
		});
		this.drainSignal = void 0;
		return new Promise((resolve) => {
			const timer = setTimeout(() => {
				if (timeout && timeout > 0) {
					drainController.abort();
					resolve(false);
				}
			}, timeout);
			Promise.all(tasks.map((task) => task.then(null, () => {}))).then(() => {
				clearTimeout(timer);
				resolve(true);
			});
		});
	}
};
/**
* Creates a Transport that uses the native fetch API to send events to BugTrack.
*/
function makeCloudflareTransport(options) {
	const buffer = new IsolatedPromiseBuffer(options.bufferSize);
	function makeRequest(request) {
		const drainSignal = buffer.drainSignal;
		const callerSignal = options.fetchOptions?.signal ?? void 0;
		const signal = drainSignal && callerSignal ? AbortSignal.any([drainSignal, callerSignal]) : drainSignal ?? callerSignal;
		const requestOptions = {
			body: request.body,
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				...options.headers
			},
			...options.fetchOptions,
			...signal ? { signal } : {}
		};
		return (0, _bugtrack_core.suppressTracing)(() => {
			return (options.fetch ?? fetch)(request.url || options.url, requestOptions).then(async (response) => {
				try {
					await response.text();
				} catch {}
				return {
					statusCode: response.status,
					headers: {
						"x-bugtrack-rate-limits": response.headers.get("X-BugTrack-Rate-Limits"),
						"retry-after": response.headers.get("Retry-After")
					}
				};
			});
		});
	}
	return (0, _bugtrack_core.createTransport)(options, makeRequest, buffer);
}
exports.IsolatedPromiseBuffer = IsolatedPromiseBuffer;
exports.makeCloudflareTransport = makeCloudflareTransport;

//# sourceMappingURL=transport.js.map