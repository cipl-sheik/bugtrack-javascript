import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles }) => {
  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "app.js": "!function(){try{var e="undefined"!=typeof globalThis?globalThis:"undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{};e.BUGTRACK_RELEASE={id:"CURRENT_SHA"};var n=(new e.Error).stack;n&&(e._bugtrackDebugIds=e._bugtrackDebugIds||{},e._bugtrackDebugIds[n]="00000000-0000-0000-0000-000000000000",e._bugtrackDebugIdIdentifier="bugtrack-dbid-00000000-0000-0000-0000-000000000000");}catch(e){}}();import { jsx, jsxs } from 'react/jsx-runtime';

    function ComponentA() {
      return /*#__PURE__*/jsx("span", {
        "data-bugtrack-component": "ComponentA",
        children: "Component A"
      });
    }

    function App() {
      return /*#__PURE__*/jsxs("span", {
        "data-bugtrack-component": "App",
        children: [/*#__PURE__*/jsx(ComponentA, {}), ";"]
      });
    }

    export { App as default };
    ",
    }
  `);
});
