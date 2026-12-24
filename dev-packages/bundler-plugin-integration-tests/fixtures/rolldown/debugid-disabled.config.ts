import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/debugid-disabled.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/debugid-disabled/basic.js",
    sourcemap: true,
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
