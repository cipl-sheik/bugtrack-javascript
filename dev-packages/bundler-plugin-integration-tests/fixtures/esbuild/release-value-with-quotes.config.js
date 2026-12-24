import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/release-value-with-quotes.config.js";

await esbuild.build({
  entryPoints: ["./src/release-value-with-quotes.js"],
  bundle: true,
  outfile: "./out/release-value-with-quotes/bundle.js",
  minify: false,
  format: "iife",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
