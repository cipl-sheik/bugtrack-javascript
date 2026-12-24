import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { getErrorHandlingConfig } from "../configs/errorhandling.config.js";

const FAKE_BUGTRACK_PORT = process.env.FAKE_BUGTRACK_PORT || "9876";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/errorhandling/basic.js",
  minify: false,
  format: "cjs",
  sourcemap: true,
  plugins: [bugtrackEsbuildPlugin(getErrorHandlingConfig(FAKE_BUGTRACK_PORT))],
});
