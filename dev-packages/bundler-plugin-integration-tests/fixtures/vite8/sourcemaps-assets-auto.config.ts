import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { defineConfig } from "vite";
import { bugtrackConfig } from "../configs/sourcemaps-assets-auto.config.js";

export default defineConfig({
  build: {
    minify: false,
    rollupOptions: {
      input: ["src/entry1.js", "src/entry2.js"],
      output: {
        dir: "out/sourcemaps-assets-auto",
        chunkFileNames: "[name].js",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [bugtrackVitePlugin(bugtrackConfig)],
});
