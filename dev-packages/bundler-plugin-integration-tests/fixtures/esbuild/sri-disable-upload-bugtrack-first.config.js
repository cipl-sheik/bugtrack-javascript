import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { bugtrackConfig } from "../configs/sri-disable-upload.config.js";
import { sriHtmlPlugin } from "./sri-html-plugin.js";

await esbuild.build({
  entryPoints: ["./src/dynamic-import.js"],
  bundle: true,
  splitting: true,
  format: "esm",
  outdir: "./out/sri-disable-upload-bugtrack-first",
  minify: true,
  sourcemap: true,
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig), sriHtmlPlugin()],
});
