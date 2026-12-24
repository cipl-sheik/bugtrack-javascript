import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/bundle-size-optimizations.config.js";

export default defineConfig({
  input: "src/bundle.js",
  output: {
    file: "out/bundle-size-optimizations/bundle.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
