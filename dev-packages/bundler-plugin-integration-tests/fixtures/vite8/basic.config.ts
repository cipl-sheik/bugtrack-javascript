import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { defineConfig } from "vite";
import { bugtrackConfig } from "../configs/basic.config.js";

export default defineConfig({
  build: {
    minify: false,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/basic",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [bugtrackVitePlugin(bugtrackConfig)],
});
