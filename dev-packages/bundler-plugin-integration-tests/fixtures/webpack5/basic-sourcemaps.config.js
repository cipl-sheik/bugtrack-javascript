import { bugtrackWebpackPlugin } from "@bugtrack/bundler-plugins/webpack";
import { bugtrackConfig } from "../configs/basic-sourcemaps.config.js";
import { resolve } from "node:path";

export default {
  cache: false,
  entry: "./src/basic.js",
  output: {
    path: resolve("./out/basic-sourcemaps"),
    filename: "basic.js",
  },
  devtool: "source-map",
  optimization: {
    minimize: false,
  },
  mode: "production",
  plugins: [bugtrackWebpackPlugin(bugtrackConfig)],
};
