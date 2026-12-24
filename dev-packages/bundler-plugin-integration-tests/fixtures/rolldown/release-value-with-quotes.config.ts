import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/release-value-with-quotes.config.js";

export default defineConfig({
  input: "src/release-value-with-quotes.js",
  output: {
    file: "out/release-value-with-quotes/bundle.js",
    format: "iife",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
