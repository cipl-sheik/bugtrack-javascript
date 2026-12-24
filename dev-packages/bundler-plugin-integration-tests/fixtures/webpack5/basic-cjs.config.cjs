const { bugtrackWebpackPlugin } = require("@bugtrack/bundler-plugins/webpack");
const { bugtrackConfig } = require("../configs/basic.config.cjs");
const { resolve } = require("node:path");

module.exports = {
  cache: false,
  entry: "./src/basic.js",
  output: {
    path: resolve("./out/basic-cjs"),
    filename: "basic.js",
  },
  optimization: {
    minimize: false,
  },
  mode: "production",
  plugins: [bugtrackWebpackPlugin(bugtrackConfig)],
};
