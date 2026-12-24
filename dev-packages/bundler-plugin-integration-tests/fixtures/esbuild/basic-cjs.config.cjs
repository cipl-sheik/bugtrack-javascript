const esbuild = require("esbuild");
const { bugtrackEsbuildPlugin } = require("@bugtrack/bundler-plugins/esbuild");
const { bugtrackConfig } = require("../configs/basic.config.cjs");

esbuild.build({
  entryPoints: ["./src/basic.js"],
  bundle: true,
  outfile: "./out/basic-cjs/basic.js",
  minify: false,
  format: "iife",
  plugins: [bugtrackEsbuildPlugin(bugtrackConfig)],
});
