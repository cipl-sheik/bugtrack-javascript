const { bugtrackRollupPlugin } = require("@bugtrack/bundler-plugins/rollup");
const { defineConfig } = require("rolldown");
const { bugtrackConfig } = require("../configs/basic.config.js");

module.exports = defineConfig({
  input: "src/basic.js",
  output: {
    file: "out/basic-cjs/basic.js",
  },
  plugins: [bugtrackRollupPlugin(bugtrackConfig)],
});
