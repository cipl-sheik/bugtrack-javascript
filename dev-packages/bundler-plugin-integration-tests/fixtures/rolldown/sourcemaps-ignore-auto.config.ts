import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/sourcemaps-ignore-auto.config.js";

export default defineConfig({
  input: ["src/entry1.js", "src/entry2.js"],
  output: {
    dir: "out/sourcemaps-ignore-auto",
    chunkFileNames: "[name].js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
