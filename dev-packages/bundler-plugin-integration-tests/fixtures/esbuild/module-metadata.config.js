import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/module-metadata.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/module-metadata/module-metadata.js",
  minify: false,
  format: "iife",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
