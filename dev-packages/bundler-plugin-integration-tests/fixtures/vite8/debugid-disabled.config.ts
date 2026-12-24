import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { defineConfig } from "vite";
import { bugtrackConfig } from "../configs/debugid-disabled.config.js";

export default defineConfig({
  build: {
    minify: false,
    sourcemap: true,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/debugid-disabled",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [bugtrackVitePlugin(bugtrackConfig)],
});
