const { bugtrackVitePlugin } = require("@bugtrack/bundler-plugins/vite");
const { defineConfig } = require("vite");
const { bugtrackConfig } = require("../configs/basic.config.js");

module.exports = defineConfig({
  build: {
    minify: false,
    rollupOptions: {
      input: "src/basic.js",
      output: {
        dir: "out/basic-cjs",
        entryFileNames: "[name].js",
      },
    },
  },
  plugins: [bugtrackVitePlugin(bugtrackConfig)],
});
