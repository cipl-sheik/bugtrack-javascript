import * as esbuild from "esbuild";
import { bugtrackEsbuildPlugin } from "@bugtrack/bundler-plugins/esbuild";
import { getBugTrackConfig } from "../configs/after-upload-deletion-promise.config.js";

const outDir = "./out/after-upload-deletion-promise";

await esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: `${outDir}/basic.js`,
  minify: false,
  format: "iife",
  sourcemap: true,
  plugins: [bugtrackEsbuildPlugin(getBugTrackConfig(outDir))],
});
