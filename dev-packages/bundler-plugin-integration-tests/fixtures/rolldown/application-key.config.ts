import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/application-key.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/application-key/basic.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
