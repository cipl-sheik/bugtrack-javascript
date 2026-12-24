let _bugtrack_conventions_attributes = require("@bugtrack/conventions/attributes");
let _bugtrack_conventions_op = require("@bugtrack/conventions/op");
let _bugtrack_core = require("@bugtrack/core");
// src/instrumentations/worker/instrumentR2.ts
const ORIGIN = "auto.faas.cloudflare.r2";
const R2_OPERATIONS = {
	get: {
		spanName: "r2_get",
		op: _bugtrack_conventions_op.OBJECT_GET,
		operation: "GetObject"
	},
	head: {
		spanName: "r2_head",
		op: _bugtrack_conventions_op.OBJECT_HEAD,
		operation: "HeadObject"
	},
	put: {
		spanName: "r2_put",
		op: _bugtrack_conventions_op.OBJECT_PUT,
		operation: "PutObject"
	},
	delete: {
		spanName: "r2_delete",
		op: _bugtrack_conventions_op.OBJECT_DELETE,
		operation: "DeleteObject"
	},
	list: {
		spanName: "r2_list",
		op: _bugtrack_conventions_op.OBJECT_LIST,
		operation: "ListObjects"
	},
	uploadPart: {
		spanName: "r2_uploadPart",
		op: _bugtrack_conventions_op.OBJECT_UPLOAD_PART,
		operation: "UploadPart"
	},
	abortMultipartUpload: {
		spanName: "r2_abortMultipartUpload",
		op: _bugtrack_conventions_op.OBJECT_MULTIPART_UPLOAD_ABORT,
		operation: "AbortMultipartUpload"
	},
	createMultipartUpload: {
		spanName: "r2_createMultipartUpload",
		op: _bugtrack_conventions_op.OBJECT_MULTIPART_UPLOAD_CREATE,
		operation: "CreateMultipartUpload"
	},
	completeMultipartUpload: {
		spanName: "r2_completeMultipartUpload",
		op: _bugtrack_conventions_op.OBJECT_MULTIPART_UPLOAD_COMPLETE,
		operation: "CompleteMultipartUpload"
	}
};
function isR2ListOptions(key) {
	return (0, _bugtrack_core.isObjectLike)(key) && !Array.isArray(key);
}
function createSpanOptions(bindingName, r2Op, key) {
	const { spanName, op, operation } = R2_OPERATIONS[r2Op];
	const requestKey = Array.isArray(key) ? key.join(", ") : typeof key === "string" ? key : void 0;
	return {
		op,
		name: spanName,
		attributes: {
			[_bugtrack_conventions_attributes.CLOUDFLARE_R2_OPERATION]: operation,
			[_bugtrack_conventions_attributes.CLOUDFLARE_R2_BUCKET]: bindingName,
			[_bugtrack_conventions_attributes.CLOUDFLARE_R2_REQUEST_KEY]: requestKey,
			...isR2ListOptions(key) && key.prefix !== void 0 && { [_bugtrack_conventions_attributes.CLOUDFLARE_R2_REQUEST_PREFIX]: key.prefix },
			...isR2ListOptions(key) && key.delimiter !== void 0 && { [_bugtrack_conventions_attributes.CLOUDFLARE_R2_REQUEST_DELIMITER]: key.delimiter },
			[_bugtrack_conventions_attributes.BUGTRACK_OP]: op,
			[_bugtrack_conventions_attributes.BUGTRACK_ORIGIN]: ORIGIN
		}
	};
}
function instrumentR2MultipartUpload(upload, bindingName) {
	const { key } = upload;
	return new Proxy(upload, { get(target, prop, receiver) {
		if (prop === "uploadPart") {
			const original = Reflect.get(target, prop, receiver);
			return function(...args) {
				const [partNumber] = args;
				const spanOptions = createSpanOptions(bindingName, "uploadPart", key);
				return (0, _bugtrack_core.startSpan)({
					...spanOptions,
					attributes: {
						...spanOptions.attributes,
						[_bugtrack_conventions_attributes.CLOUDFLARE_R2_REQUEST_PART_NUMBER]: partNumber
					}
				}, () => Reflect.apply(original, target, args));
			};
		}
		if (prop === "abort") {
			const original = Reflect.get(target, prop, receiver);
			return function() {
				return (0, _bugtrack_core.startSpan)(createSpanOptions(bindingName, "abortMultipartUpload", key), () => Reflect.apply(original, target, []));
			};
		}
		if (prop === "complete") {
			const original = Reflect.get(target, prop, receiver);
			return function(...args) {
				return (0, _bugtrack_core.startSpan)(createSpanOptions(bindingName, "completeMultipartUpload", key), () => Reflect.apply(original, target, args));
			};
		}
		return Reflect.get(target, prop, receiver);
	} });
}
/**
* Wraps a Cloudflare R2 Bucket binding to create spans on bucket operations.
*
* Instrumented methods: get, head, put, delete, list, createMultipartUpload,
* resumeMultipartUpload (and the resulting multipart upload operations).
*/
function instrumentR2Bucket(bucket, bindingName) {
	return new Proxy(bucket, { get(target, prop, receiver) {
		if (prop === "get" || prop === "head" || prop === "put" || prop === "delete" || prop === "list") {
			const original = Reflect.get(target, prop, receiver);
			return function(...args) {
				const [key] = args;
				return (0, _bugtrack_core.startSpan)(createSpanOptions(bindingName, prop, key), () => Reflect.apply(original, target, args));
			};
		}
		if (prop === "createMultipartUpload") {
			const original = Reflect.get(target, prop, receiver);
			return function(...args) {
				const [key] = args;
				return (0, _bugtrack_core.startSpan)(createSpanOptions(bindingName, "createMultipartUpload", key), async () => {
					return instrumentR2MultipartUpload(await Reflect.apply(original, target, args), bindingName);
				});
			};
		}
		if (prop === "resumeMultipartUpload") {
			const original = Reflect.get(target, prop, receiver);
			return function(...args) {
				return instrumentR2MultipartUpload(Reflect.apply(original, target, args), bindingName);
			};
		}
		return Reflect.get(target, prop, receiver);
	} });
}
exports.instrumentR2Bucket = instrumentR2Bucket;

//# sourceMappingURL=instrumentR2.js.map