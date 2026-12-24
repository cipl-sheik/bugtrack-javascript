import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "app.js": "(function() {
    	try {
    		var e = "undefined" != typeof globalThis ? globalThis : "undefined" != typeof window ? window : "undefined" != typeof global ? global : "undefined" != typeof self ? self : {};
    		e.BUGTRACK_RELEASE = { id: "CURRENT_SHA" };
    		var n = new e.Error().stack;
    		n && (e._bugtrackDebugIds = e._bugtrackDebugIds || {}, e._bugtrackDebugIds[n] = "00000000-0000-0000-0000-000000000000", e._bugtrackDebugIdIdentifier = "bugtrack-dbid-00000000-0000-0000-0000-000000000000");
    	} catch (e) {}
    })();
    import { jsx, jsxs } from "../node_modules/.pnpm/react@19.2.4/node_modules/react/jsx-runtime.js";
    //#region src/component-a.jsx
    function ComponentA() {
    	return /* @__PURE__ */ jsx("span", {
    		"data-bugtrack-component": "ComponentA",
    		"data-bugtrack-source-file": "component-a.jsx",
    		children: "Component A"
    	});
    }
    //#endregion
    //#region src/app.jsx
    function App() {
    	return /* @__PURE__ */ jsxs("span", {
    		"data-bugtrack-component": "App",
    		"data-bugtrack-source-file": "app.jsx",
    		children: [/* @__PURE__ */ jsx(ComponentA, {
    			"data-bugtrack-element": "ComponentA",
    			"data-bugtrack-source-file": "app.jsx"
    		}), ";"]
    	});
    }
    //#endregion
    export { App as default };
    ",
    }
  `);
});
