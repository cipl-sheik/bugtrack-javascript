import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/release-disabled.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/release-disabled/basic.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
