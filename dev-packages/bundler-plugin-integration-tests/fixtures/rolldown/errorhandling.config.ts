import { bugtrackRollupPlugin } from "@bugtrack/bundler-plugins/rollup";
import { defineConfig } from "rolldown";
import { getErrorHandlingConfig } from "../configs/errorhandling.config.js";

const FAKE_BUGTRACK_PORT = process.env["FAKE_BUGTRACK_PORT"] || "9876";

export default defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/errorhandling/basic.js",
    format: "cjs",
    sourcemap: true,
  },
  plugins: [bugtrackRollupPlugin(getErrorHandlingConfig(FAKE_BUGTRACK_PORT))],
});
