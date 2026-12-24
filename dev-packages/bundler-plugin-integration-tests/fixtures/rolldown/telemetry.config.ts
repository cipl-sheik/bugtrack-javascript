import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/telemetry.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/telemetry/basic.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
