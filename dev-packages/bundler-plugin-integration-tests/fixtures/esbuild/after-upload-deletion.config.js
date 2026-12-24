import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/after-upload-deletion.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/after-upload-deletion/basic.js",
  minify: false,
  format: "iife",
  sourcemap: true,
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
