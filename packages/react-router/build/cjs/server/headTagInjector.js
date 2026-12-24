// src/server/headTagInjector.ts
const HEAD_CLOSING_TAG = "</head>";
/**
* Injects `getTags()` before the first `</head>` of a string stream. Text that could be
* the start of a `</head>` split across chunks is held back until the next push.
*/
function createHeadTagInjector(getTags) {
	let pending = "";
	let injected = false;
	return {
		push(text) {
			if (injected) return text;
			pending += text;
			const index = pending.indexOf(HEAD_CLOSING_TAG);
			if (index !== -1) {
				injected = true;
				const out = `${pending.slice(0, index)}${getTags()}${HEAD_CLOSING_TAG}${pending.slice(index + 7)}`;
				pending = "";
				return out;
			}
			const holdLength = longestPartialTagSuffix(pending);
			const out = pending.slice(0, pending.length - holdLength);
			pending = pending.slice(pending.length - holdLength);
			return out;
		},
		flush() {
			const out = pending;
			pending = "";
			return out;
		}
	};
}
/**
* Injects `tags` before the first `</head>` of an HTML `ReadableStream`.
*/
function injectIntoHead(body, tags) {
	const injector = createHeadTagInjector(() => tags);
	const reader = body.getReader();
	const encoder = new TextEncoder();
	const decoder = new TextDecoder();
	return new ReadableStream({
		async pull(controller) {
			for (;;) {
				const { done, value } = await reader.read();
				if (done) {
					const rest = injector.push(decoder.decode()) + injector.flush();
					if (rest) controller.enqueue(encoder.encode(rest));
					controller.close();
					return;
				}
				const html = value instanceof Uint8Array ? decoder.decode(value, { stream: true }) : String(value);
				const out = injector.push(html);
				if (out) {
					controller.enqueue(encoder.encode(out));
					return;
				}
			}
		},
		cancel(reason) {
			return reader.cancel(reason);
		}
	});
}
function longestPartialTagSuffix(text) {
	for (let length = Math.min(6, text.length); length > 0; length--) if (text.endsWith(HEAD_CLOSING_TAG.slice(0, length))) return length;
	return 0;
}
exports.createHeadTagInjector = createHeadTagInjector;
exports.injectIntoHead = injectIntoHead;

//# sourceMappingURL=headTagInjector.js.map