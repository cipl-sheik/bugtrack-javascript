import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { defineConfig } from "vite";
import { getErrorHandlingConfig } from "../configs/errorhandling.config.js";

const FAKE_BUGTRACK_PORT = process.env.FAKE_BUGTRACK_PORT || "9876";

export default defineConfig({
  build: {
    minify: false,
    sourcemap: true,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/errorhandling",
        entryFileNames: "[name].js",
        format: "cjs",
      },
    },
  },
  plugins: [bugtrackVitePlugin(getErrorHandlingConfig(FAKE_BUGTRACK_PORT))],
});
