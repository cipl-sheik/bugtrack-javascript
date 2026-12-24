import { defineConfig } from "vite";
import { bugtrackVitePlugin } from "@bugtrack/bundler-plugins/vite";
import { bugtrackConfig } from "../configs/release-value-with-quotes.config.js";

export default defineConfig({
  build: {
    minify: false,
    outDir: "./out/release-value-with-quotes",
    rollupOptions: {
      input: "./src/release-value-with-quotes.js",
      output: {
        entryFileNames: "bundle.js",
      },
    },
  },
  plugins: [bugtrackVitePlugin(bugtrackConfig)],
});
