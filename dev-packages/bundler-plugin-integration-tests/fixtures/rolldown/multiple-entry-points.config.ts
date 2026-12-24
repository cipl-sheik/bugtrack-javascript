import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/multiple-entry-points.config.js";

export default defineConfig({
  input: ["src/entry1.js", "src/entry2.js"],
  output: {
    dir: "out/multiple-entry-points",
    chunkFileNames: "[name].js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
