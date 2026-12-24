import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/build-info.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/build-info/basic.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
