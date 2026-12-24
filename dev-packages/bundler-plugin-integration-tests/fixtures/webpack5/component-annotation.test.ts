import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles, ctx }) => {
  if (process.platform === "win32") {
    ctx.skip("Windows Debug IDs do not match snapshots");
    return;
  }

  runBundler();
  expect(readOutputFiles()).toMatchInlineSnapshot(`
    {
      "app.js": "/******/ !function(){try{var e="undefined"!=typeof globalThis?globalThis:"undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:{};e.BUGTRACK_RELEASE={id:"CURRENT_SHA"};var n=(new e.Error).stack;n&&(e._bugtrackDebugIds=e._bugtrackDebugIds||{},e._bugtrackDebugIds[n]="00000000-0000-0000-0000-000000000000",e._bugtrackDebugIdIdentifier="bugtrack-dbid-00000000-0000-0000-0000-000000000000");}catch(e){}}();(() => { // webpackBootstrap
    /******/ 	"use strict";

    // UNUSED EXPORTS: default

    ;// external "react/jsx-runtime"
    const jsx_runtime_namespaceObject = react/jsx-runtime;
    ;// ./src/component-a.jsx
    /* unused harmony import specifier */ var _jsx;

    function ComponentA() {
      return /*#__PURE__*/_jsx("span", {
        "data-bugtrack-component": "ComponentA",
        "data-bugtrack-source-file": "component-a.jsx",
        children: "Component A"
      });
    }
    ;// ./src/app.jsx
    /* unused harmony import specifier */ var app_ComponentA;
    /* unused harmony import specifier */ var _jsxs;
    /* unused harmony import specifier */ var app_jsx;


    function App() {
      return /*#__PURE__*/_jsxs("span", {
        "data-bugtrack-component": "App",
        "data-bugtrack-source-file": "app.jsx",
        children: [/*#__PURE__*/app_jsx(app_ComponentA, {
          "data-bugtrack-element": "ComponentA",
          "data-bugtrack-source-file": "app.jsx"
        }), ";"]
      });
    }
    /******/ })()
    ;",
    }
  `);
});
