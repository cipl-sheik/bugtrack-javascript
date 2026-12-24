import { bugtrackWebpackPlugin } from "@bugtrack/bundler-plugins/webpack";
import { bugtrackConfig } from "../configs/module-metadata.config.js";
import { resolve } from "node:path";

export default {
  cache: false,
  entry: "./src/basic.js",
  output: {
    path: resolve("./out/module-metadata"),
    filename: "basic.js",
  },
  optimization: {
    minimize: false,
  },
  mode: "production",
  plugins: [bugtrackWebpackPlugin(bugtrackConfig)],
};
