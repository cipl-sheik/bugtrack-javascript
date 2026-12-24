import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/basic-sourcemaps.config.js";

await esbuild.build({
  entryPoints: { "widget[id]": "./src/basic.js" },
  bundle: true,
  outdir: "./out/sourcemaps-bracket-path",
  minify: false,
  format: "iife",
  sourcemap: true,
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
