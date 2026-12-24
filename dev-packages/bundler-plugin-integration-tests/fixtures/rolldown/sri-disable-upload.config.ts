import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { sriHtmlPlugin } from "../configs/sri-rollup-plugin.js";
import { bugtrackConfig } from "../configs/sri-disable-upload.config.js";

export default defineConfig({
  input: "src/dynamic-import.js",
  output: {
    dir: "out/sri-disable-upload",
    format: "es",
    sourcemap: true,
  },
  plugins: [sriHtmlPlugin(), bugtrackRollupPlugin(bugtrackConfig)],
});
