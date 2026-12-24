const { bugtrackRollupPlugin } = require("@bugtrack/bundler-plugins/rollup");
const { defineConfig } = require("rollup");
const { bugtrackConfig } = require("../configs/basic.config.cjs");

module.exports = defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/basic-cjs/basic.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
