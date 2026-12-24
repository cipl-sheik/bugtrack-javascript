import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/application-key.config.js";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/application-key/application-key.js",
  minify: false,
  format: "iife",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
