import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/bundle-size-optimizations.config.js";

await esbuild.build({
  entryPoints: ["./src/bundle.js"],
  bundle: true,
  outfile: "./out/bundle-size-optimizations/bundle-size-optimizations.js",
  minify: false,
  format: "iife",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
