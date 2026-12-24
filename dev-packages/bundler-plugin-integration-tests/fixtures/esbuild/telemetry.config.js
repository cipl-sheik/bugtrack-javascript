import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/telemetry.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/telemetry/telemetry.js",
  minify: false,
  format: "iife",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
