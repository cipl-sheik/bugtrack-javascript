import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, runFileInNode }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "basic.js": "!function() {
      try {
        var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
        e.BUGTRACK_RELEASE = { id: "CURRENT_SHA" };
        e._bugtrackModuleMetadata = e._bugtrackModuleMetadata || {}, e._bugtrackModuleMetadata[new e.Error().stack] = function(e2) {
          for (var n2 = 1; n2 < arguments.length; n2++) {
            var a = arguments[n2];
            if (null != a)
              for (var t in a)
                a.hasOwnProperty(t) && (e2[t] = a[t]);
          }
          return e2;
        }({}, e._bugtrackModuleMetadata[new e.Error().stack], { "something": "value", "another": 999 });
        var n = new e.Error().stack;
        n && (e._bugtrackDebugIds = e._bugtrackDebugIds || {}, e._bugtrackDebugIds[n] = "00000000-0000-0000-0000-000000000000", e._bugtrackDebugIdIdentifier = "bugtrack-dbid-00000000-0000-0000-0000-000000000000");
      } catch (e2) {
      }
    }();
    console.log("hello world");
    ",
    }
  `);

  const output = runFileInNode("basic.js");
  expect(output).toBe("hello world\n");
});
