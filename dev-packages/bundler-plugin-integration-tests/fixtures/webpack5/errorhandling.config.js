import { bugtrackWebpackPlugin } from "@bugtrack/bundler-plugins/webpack";
import { getErrorHandlingConfig } from "../configs/errorhandling.config.js";
import { resolve } from "node:path";

const FAKE_BUGTRACK_PORT = process.env.FAKE_BUGTRACK_PORT || "9876";

export default {
  cache: false,
  entry: "./src/basic.js",
  output: {
    path: resolve("./out/errorhandling"),
    filename: "basic.js",
    libraryTarget: "commonjs2",
  },
  devtool: "source-map",
  optimization: {
    minimize: false,
  },
  mode: "production",
  plugins: [bugtrackWebpackPlugin(getErrorHandlingConfig(FAKE_BUGTRACK_PORT))],
};
