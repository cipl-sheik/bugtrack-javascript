import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/module-metadata.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/module-metadata/basic.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
