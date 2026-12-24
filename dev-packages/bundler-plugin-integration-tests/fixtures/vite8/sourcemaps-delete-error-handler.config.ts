import { defineConfig } from "vite";
import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import {
  breakSourceMapPlugin,
  bugtrackConfig,
} from "../configs/sourcemaps-delete-error-handler.config.js";
import { resolve } from "node:path";

export default defineConfig({
  build: {
    minify: false,
    sourcemap: true,
    outDir: "./out/sourcemaps-delete-error-handler",
    rollupOptions: {
      input: {
        index: resolve("./src/vite-mpa-index.html"),
        page1: resolve("./src/vite-mpa-page1.html"),
        page2: resolve("./src/vite-mpa-page2.html"),
      },
      output: {
        chunkFileNames: "[name].js",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [breakSourceMapPlugin, bugtrackVitePlugin(bugtrackConfig)],
});
