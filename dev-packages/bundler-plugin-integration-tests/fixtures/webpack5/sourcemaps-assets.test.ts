import { expect } from "vitest";
import { test } from "./utils";

test(import.meta.url, ({ runBundler, readOutputFiles }) => {
  runBundler({ BUGTRACK_TEST_RECORD_UPLOADED_SOURCES: "1" });
  const files = readOutputFiles();

  expect(Object.keys(files).sort()).toMatchInlineSnapshot(`
    [
      "entry1.js",
      "entry1.js.map",
      "entry2.js",
      "entry2.js.map",
      "bugtrack-cli-mock.json",
      "bugtrack-uploaded-sources.json",
    ]
  `);
  expect(JSON.parse(files["bugtrack-uploaded-sources.json"]!)).toMatchInlineSnapshot(`
    [
      [
        "webpack5-integration-tests/./src/common.js",
        "webpack5-integration-tests/./src/entry1.js",
      ],
    ]
  `);
  expect(files["bugtrack-cli-mock.json"]).toMatchInlineSnapshot(`
    "["release","create","CURRENT_SHA","--project","fake-project"],
    ["release","set-commits","CURRENT_SHA"],
    ["release","finalize","CURRENT_SHA"],
    ["sourcemap","upload","-p","fake-project","--release","CURRENT_SHA","bugtrack-bundler-plugin-upload-path"],
    "
  `);
});
