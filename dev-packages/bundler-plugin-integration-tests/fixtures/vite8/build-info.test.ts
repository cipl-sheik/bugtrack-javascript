import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "basic.js": "//#region src/basic.js
    (function() {
    	try {
    		var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
    		e.BUGTRACK_RELEASE = { id: "build-information-injection-test" };
    		e.BUGTRACK_BUILD_INFO = {
    			"deps": [
    				"@bugtrack/bundler-plugins",
    				"@vitejs/plugin-react",
    				"react",
    				"vite",
    				"vite-plugin-sri3"
    			],
    			"depsVersions": {
    				"react": 19,
    				"vite": 8
    			},
    			"nodeVersion":"NODE_VERSION"
    		};
    		var n = new e.Error().stack;
    		n && (e._bugtrackDebugIds = e._bugtrackDebugIds || {}, e._bugtrackDebugIds[n] = "00000000-0000-0000-0000-000000000000", e._bugtrackDebugIdIdentifier = "bugtrack-dbid-00000000-0000-0000-0000-000000000000");
    	} catch (e) {}
    })();
    console.log("hello world");
    //#endregion
    ",
    }
  `);
});
