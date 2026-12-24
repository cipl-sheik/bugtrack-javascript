import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { bugtrackConfig } from "../configs/sourcemaps-assets.config.js";

export default defineConfig({
  input: ["src/entry1.js", "src/entry2.js"],
  output: {
    dir: "out/sourcemaps-assets",
    chunkFileNames: "[name].js",
    sourcemap: true,
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
