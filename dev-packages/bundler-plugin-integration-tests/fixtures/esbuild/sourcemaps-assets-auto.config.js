import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/sourcemaps-assets-auto.config.js";

await esbuild.build({
  entryPoints: ["./src/entry1.js", "./src/entry2.js"],
  bundle: true,
  outdir: "./out/sourcemaps-assets-auto",
  minify: false,
  format: "esm",
  splitting: true,
  chunkNames: "[name]",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
