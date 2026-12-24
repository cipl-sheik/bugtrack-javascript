import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/basic-sourcemaps.config.js";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/basic-sourcemaps/basic.js",
    sourcemap: true,
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
