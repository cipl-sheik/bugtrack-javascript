import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, runFileInNode }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "application-key.js": "(() => {
      // _bugtrack-injection-stub
      !(function() {
        try {
          var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
          e.BUGTRACK_RELEASE = { id: "CURRENT_SHA" };
          e._bugtrackModuleMetadata = e._bugtrackModuleMetadata || {}, e._bugtrackModuleMetadata[new e.Error().stack] = (function(e2) {
            for (var n = 1; n < arguments.length; n++) {
              var a = arguments[n];
              if (null != a) for (var t in a) a.hasOwnProperty(t) && (e2[t] = a[t]);
            }
            return e2;
          })({}, e._bugtrackModuleMetadata[new e.Error().stack], { "_bugtrackBundlerPluginAppKey:1234567890abcdef": true });
        } catch (e2) {
        }
      })();

      // bugtrack-debug-id-stub:_bugtrack-debug-id-injection-stub?bugtrack-module-id=00000000-0000-0000-0000-000000000000
      !(function() {
        try {
          var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
          var n = new e.Error().stack;
          n && (e._bugtrackDebugIds = e._bugtrackDebugIds || {}, e._bugtrackDebugIds[n] = "00000000-0000-0000-0000-000000000000", e._bugtrackDebugIdIdentifier = "bugtrack-dbid-00000000-0000-0000-0000-000000000000");
        } catch (e2) {
        }
      })();

      // src/basic.js
      console.log("hello world");

      // src/basic.js?bugtrackDebugIdProxy=true
      var basic_default = void 0;
    })();
    ",
    }
  `);

  const output = runFileInNode("application-key.js");
  expect(output).toBe("hello world\n");
});
