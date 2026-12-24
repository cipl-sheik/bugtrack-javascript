import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/basic-release-disabled.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/basic-release-disabled/basic-release-disabled.js",
  minify: false,
  format: "iife",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
