import { bugtrackWebpackPlugin } from "@bugtrack/bundler-plugins/webpack";
import { bugtrackConfig } from "../configs/build-info.config.js";
import { resolve } from "node:path";

export default {
  cache: false,
  entry: "./src/basic.js",
  output: {
    path: resolve("./out/build-info"),
    filename: "basic.js",
  },
  optimization: {
    minimize: false,
  },
  mode: "production",
  plugins: [bugtrackWebpackPlugin(bugtrackConfig)],
};
