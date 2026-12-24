import { isNuxtError } from "nuxt/app";
import { isExpectedHttpError } from "../utils.js";
// src/runtime/utils/isIgnoredNuxtError.ts
function isIgnoredNuxtError(error) {
	return isNuxtError(error) && isExpectedHttpError(error);
}
export { isIgnoredNuxtError };
