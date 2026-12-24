Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require_plugin = require("./plugin.js");
const require_handleOnBuildEnd = require("./buildEnd/handleOnBuildEnd.js");
const require_makeConfigInjectorPlugin = require("./makeConfigInjectorPlugin.js");
exports.bugtrackOnBuildEnd = require_handleOnBuildEnd.bugtrackOnBuildEnd;
exports.bugtrackReactRouter = require_plugin.bugtrackReactRouter;
exports.makeConfigInjectorPlugin = require_makeConfigInjectorPlugin.makeConfigInjectorPlugin;
