import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, runFileInNode }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "bundle-size-optimizations.js": "(() => {
      // _bugtrack-injection-stub
      !(function() {
        try {
          var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
          e.BUGTRACK_RELEASE = { id: "CURRENT_SHA" };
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

      // src/bundle.js
      console.log(
        JSON.stringify({
          debug: false ? "a" : "b",
          trace: false ? "a" : "b",
          replayCanvas: true ? "a" : "b",
          replayIframe: true ? "a" : "b",
          replayShadowDom: true ? "a" : "b",
          replayWorker: true ? "a" : "b"
        })
      );

      // src/bundle.js?bugtrackDebugIdProxy=true
      var bundle_default = void 0;
    })();
    ",
    }
  `);

  const output = runFileInNode("bundle-size-optimizations.js");
  expect(output).toBe(
    '{"debug":"b","trace":"b","replayCanvas":"a","replayIframe":"a","replayShadowDom":"a","replayWorker":"a"}\n'
  );
});
