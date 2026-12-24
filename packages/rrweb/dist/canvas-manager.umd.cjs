(function (g, f) {if ("object" == typeof exports && "object" == typeof module) {module.exports = f();} else if ("function" == typeof define && define.amd) {define("rrwebCanvasManager", [], f);} else if ("object" == typeof exports) {exports["rrwebCanvasManager"] = f();} else {g["rrwebCanvasManager"] = f();}}(typeof self !== 'undefined' ? self : typeof globalThis !== 'undefined' ? globalThis : this, () => {var exports = {};var module = { exports };
"use strict";
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// dist/postcss-B2KqD_SW.cjs
var require_postcss_B2KqD_SW = __commonJS({
  "dist/postcss-B2KqD_SW.cjs"(exports2) {
    "use strict";
    function getDefaultExportFromCjs(x) {
      return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
    }
    function getAugmentedNamespace(n) {
      if (Object.prototype.hasOwnProperty.call(n, "__esModule")) return n;
      var f = n.default;
      if (typeof f == "function") {
        var a = function a2() {
          if (this instanceof a2) {
            return Reflect.construct(f, arguments, this.constructor);
          }
          return f.apply(this, arguments);
        };
        a.prototype = f.prototype;
      } else a = {};
      Object.defineProperty(a, "__esModule", { value: true });
      Object.keys(n).forEach(function(k) {
        var d = Object.getOwnPropertyDescriptor(n, k);
        Object.defineProperty(a, k, d.get ? d : {
          enumerable: true,
          get: function() {
            return n[k];
          }
        });
      });
      return a;
    }
    var picocolors_browser = { exports: {} };
    var hasRequiredPicocolors_browser;
    function requirePicocolors_browser() {
      if (hasRequiredPicocolors_browser) return picocolors_browser.exports;
      hasRequiredPicocolors_browser = 1;
      var x = String;
      var create = function() {
        return { isColorSupported: false, reset: x, bold: x, dim: x, italic: x, underline: x, inverse: x, hidden: x, strikethrough: x, black: x, red: x, green: x, yellow: x, blue: x, magenta: x, cyan: x, white: x, gray: x, bgBlack: x, bgRed: x, bgGreen: x, bgYellow: x, bgBlue: x, bgMagenta: x, bgCyan: x, bgWhite: x, blackBright: x, redBright: x, greenBright: x, yellowBright: x, blueBright: x, magentaBright: x, cyanBright: x, whiteBright: x, bgBlackBright: x, bgRedBright: x, bgGreenBright: x, bgYellowBright: x, bgBlueBright: x, bgMagentaBright: x, bgCyanBright: x, bgWhiteBright: x };
      };
      picocolors_browser.exports = create();
      picocolors_browser.exports.createColors = create;
      return picocolors_browser.exports;
    }
    var __viteBrowserExternal = {};
    var __viteBrowserExternal$1 = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
      __proto__: null,
      default: __viteBrowserExternal
    }, Symbol.toStringTag, { value: "Module" }));
    var require$$2 = /* @__PURE__ */ getAugmentedNamespace(__viteBrowserExternal$1);
    var cssSyntaxError;
    var hasRequiredCssSyntaxError;
    function requireCssSyntaxError() {
      if (hasRequiredCssSyntaxError) return cssSyntaxError;
      hasRequiredCssSyntaxError = 1;
      let pico = /* @__PURE__ */ requirePicocolors_browser();
      let terminalHighlight = require$$2;
      class CssSyntaxError extends Error {
        constructor(message, line, column, source, file, plugin) {
          super(message);
          this.name = "CssSyntaxError";
          this.reason = message;
          if (file) {
            this.file = file;
          }
          if (source) {
            this.source = source;
          }
          if (plugin) {
            this.plugin = plugin;
          }
          if (typeof line !== "undefined" && typeof column !== "undefined") {
            if (typeof line === "number") {
              this.line = line;
              this.column = column;
            } else {
              this.line = line.line;
              this.column = line.column;
              this.endLine = column.line;
              this.endColumn = column.column;
            }
          }
          this.setMessage();
          if (Error.captureStackTrace) {
            Error.captureStackTrace(this, CssSyntaxError);
          }
        }
        setMessage() {
          this.message = this.plugin ? this.plugin + ": " : "";
          this.message += this.file ? this.file : "<css input>";
          if (typeof this.line !== "undefined") {
            this.message += ":" + this.line + ":" + this.column;
          }
          this.message += ": " + this.reason;
        }
        showSourceCode(color) {
          if (!this.source) return "";
          let css = this.source;
          if (color == null) color = pico.isColorSupported;
          let aside = (text) => text;
          let mark = (text) => text;
          let highlight = (text) => text;
          if (color) {
            let { bold, gray, red } = pico.createColors(true);
            mark = (text) => bold(red(text));
            aside = (text) => gray(text);
            if (terminalHighlight) {
              highlight = (text) => terminalHighlight(text);
            }
          }
          let lines = css.split(/\r?\n/);
          let start = Math.max(this.line - 3, 0);
          let end = Math.min(this.line + 2, lines.length);
          let maxWidth = String(end).length;
          return lines.slice(start, end).map((line, index) => {
            let number = start + 1 + index;
            let gutter = " " + (" " + number).slice(-maxWidth) + " | ";
            if (number === this.line) {
              if (line.length > 160) {
                let padding = 20;
                let endColumn = typeof this.endColumn === "number" ? this.endColumn : this.column;
                let subLineStart = Math.max(0, this.column - padding);
                let subLineEnd = Math.max(this.column + padding, endColumn + padding);
                let subLine = line.slice(subLineStart, subLineEnd);
                let spacing2 = aside(gutter.replace(/\d/g, " ")) + line.slice(0, Math.min(this.column - 1, padding - 1)).replace(/[^\t]/g, " ");
                return mark(">") + aside(gutter) + highlight(subLine) + "\n " + spacing2 + mark("^");
              }
              let spacing = aside(gutter.replace(/\d/g, " ")) + line.slice(0, this.column - 1).replace(/[^\t]/g, " ");
              return mark(">") + aside(gutter) + highlight(line) + "\n " + spacing + mark("^");
            }
            return " " + aside(gutter) + highlight(line);
          }).join("\n");
        }
        toString() {
          let code = this.showSourceCode();
          if (code) {
            code = "\n\n" + code + "\n";
          }
          return this.name + ": " + this.message + code;
        }
      }
      cssSyntaxError = CssSyntaxError;
      CssSyntaxError.default = CssSyntaxError;
      return cssSyntaxError;
    }
    var stringifier;
    var hasRequiredStringifier;
    function requireStringifier() {
      if (hasRequiredStringifier) return stringifier;
      hasRequiredStringifier = 1;
      const AT_NAME_END = /[\t\n\f\r "#'()/;[\\\]{}]/;
      const DEFAULT_RAW = {
        after: "\n",
        beforeClose: "\n",
        beforeComment: "\n",
        beforeDecl: "\n",
        beforeOpen: " ",
        beforeRule: "\n",
        colon: ": ",
        commentLeft: " ",
        commentRight: " ",
        emptyBody: "",
        indent: "    ",
        semicolon: false
      };
      function capitalize(str) {
        return str[0].toUpperCase() + str.slice(1);
      }
      function atruleStart(str, node2) {
        let name = "@" + node2.name;
        let params = node2.params ? str.rawValue(node2, "params") : "";
        let afterName = node2.raws.afterName;
        if (typeof afterName === "undefined") {
          afterName = params ? " " : "";
        } else if (afterName === "" && params && !AT_NAME_END.test(params[0])) {
          afterName = " ";
        }
        return name + afterName + params;
      }
      function isCustomProperty(node2) {
        if (!node2.prop.startsWith("--")) return false;
        let before = node2.raws.before;
        return typeof before === "undefined" || !/[^\s;]$/.test(before);
      }
      function pushBody(str, stack, node2) {
        let nodes = node2.nodes;
        let last = nodes.length - 1;
        while (last > 0) {
          if (nodes[last].type !== "comment") break;
          last -= 1;
        }
        let semicolon = str.raw(node2, "semicolon");
        let isDocument = node2.type === "document";
        for (let i = nodes.length - 1; i >= 0; i--) {
          let child = nodes[i];
          let childSemicolon = last !== i || semicolon;
          if (!childSemicolon && i < nodes.length - 1 && (child.type === "atrule" && !child.nodes || child.type === "decl" && isCustomProperty(child))) {
            childSemicolon = true;
          }
          stack.push({
            document: isDocument,
            node: child,
            semicolon: childSemicolon
          });
        }
      }
      function pushBlock(str, stack, node2, start) {
        let between = str.raw(node2, "between", "beforeOpen");
        str.builder(start + between + "{", node2, "start");
        let hasNodes = node2.nodes && node2.nodes.length;
        let close = () => {
          let after = hasNodes ? str.raw(node2, "after") : str.raw(node2, "after", "emptyBody");
          if (after) str.builder(after);
          str.builder("}", node2, "end");
          if (node2.type === "rule" && node2.raws.ownSemicolon) {
            str.builder(node2.raws.ownSemicolon, node2, "end");
          }
        };
        if (hasNodes) {
          stack.push(close);
          pushBody(str, stack, node2);
        } else {
          close();
        }
      }
      class Stringifier {
        constructor(builder) {
          this.builder = builder;
        }
        atrule(node2, semicolon) {
          let start = atruleStart(this, node2);
          if (node2.nodes) {
            this.block(node2, start);
          } else {
            let end = (node2.raws.between || "") + (semicolon ? ";" : "");
            this.builder(start + end, node2);
          }
        }
        beforeAfter(node2, detect) {
          let value;
          if (node2.type === "decl") {
            value = this.raw(node2, null, "beforeDecl");
          } else if (node2.type === "comment") {
            value = this.raw(node2, null, "beforeComment");
          } else if (detect === "before") {
            value = this.raw(node2, null, "beforeRule");
          } else {
            value = this.raw(node2, null, "beforeClose");
          }
          let buf = node2.parent;
          let depth = 0;
          while (buf && buf.type !== "root") {
            depth += 1;
            buf = buf.parent;
          }
          if (value.includes("\n")) {
            let indent = this.raw(node2, null, "indent");
            if (indent.length) {
              for (let step = 0; step < depth; step++) value += indent;
            }
          }
          return value;
        }
        block(node2, start) {
          let between = this.raw(node2, "between", "beforeOpen");
          this.builder(start + between + "{", node2, "start");
          let after;
          if (node2.nodes && node2.nodes.length) {
            this.body(node2);
            after = this.raw(node2, "after");
          } else {
            after = this.raw(node2, "after", "emptyBody");
          }
          if (after) this.builder(after);
          this.builder("}", node2, "end");
        }
        body(node2) {
          let proto = Stringifier.prototype;
          let expandable = ["atrule", "block", "body", "rule", "stringify"].every(
            (method) => this[method] === proto[method]
          );
          let stack = [];
          pushBody(this, stack, node2);
          while (stack.length > 0) {
            let entry = stack.pop();
            if (typeof entry === "function") {
              entry();
              continue;
            }
            let child = entry.node;
            let before = this.raw(child, "before");
            if (before) {
              this.builder(before);
            }
            if (expandable && child.type === "rule") {
              pushBlock(this, stack, child, this.rawValue(child, "selector"));
            } else if (expandable && child.type === "atrule" && child.nodes) {
              pushBlock(this, stack, child, atruleStart(this, child));
            } else {
              this.stringify(child, entry.semicolon);
            }
          }
        }
        comment(node2) {
          let left = this.raw(node2, "left", "commentLeft");
          let right = this.raw(node2, "right", "commentRight");
          this.builder("/*" + left + node2.text + right + "*/", node2);
        }
        decl(node2, semicolon) {
          let raws = node2.raws;
          let between = this.raw(node2, "between", "colon");
          let string = node2.prop + between + this.rawValue(node2, "value");
          if (node2.important) {
            string += raws.important || " !important";
          }
          if (semicolon) string += ";";
          this.builder(string, node2);
        }
        document(node2) {
          this.body(node2);
        }
        raw(node2, own, detect) {
          let value;
          if (!detect) detect = own;
          if (own) {
            value = node2.raws[own];
            if (typeof value !== "undefined") return value;
          }
          let parent = node2.parent;
          if (detect === "before") {
            if (!parent || parent.type === "root" && parent.first === node2) {
              return "";
            }
            if (parent && parent.type === "document") {
              return "";
            }
          }
          if (!parent) return DEFAULT_RAW[detect];
          let root2 = node2.root();
          let cache = root2.rawCache || (root2.rawCache = {});
          if (typeof cache[detect] !== "undefined") {
            return cache[detect];
          }
          if (detect === "before" || detect === "after") {
            return this.beforeAfter(node2, detect);
          } else {
            let method = "raw" + capitalize(detect);
            if (this[method]) {
              value = this[method](root2, node2);
            } else {
              root2.walk((i) => {
                value = i.raws[own];
                if (typeof value !== "undefined") return false;
              });
            }
          }
          if (typeof value === "undefined") value = DEFAULT_RAW[detect];
          cache[detect] = value;
          return value;
        }
        rawBeforeClose(root2) {
          let value;
          root2.walk((i) => {
            if (i.nodes && i.nodes.length > 0) {
              if (typeof i.raws.after !== "undefined") {
                value = i.raws.after;
                if (value.includes("\n")) {
                  value = value.replace(/[^\n]+$/, "");
                }
                return false;
              }
            }
          });
          if (value) value = value.replace(/\S/g, "");
          return value;
        }
        rawBeforeComment(root2, node2) {
          let value;
          root2.walkComments((i) => {
            if (typeof i.raws.before !== "undefined") {
              value = i.raws.before;
              if (value.includes("\n")) {
                value = value.replace(/[^\n]+$/, "");
              }
              return false;
            }
          });
          if (typeof value === "undefined") {
            value = this.raw(node2, null, "beforeDecl");
          } else if (value) {
            value = value.replace(/\S/g, "");
          }
          return value;
        }
        rawBeforeDecl(root2, node2) {
          let value;
          root2.walkDecls((i) => {
            if (typeof i.raws.before !== "undefined") {
              value = i.raws.before;
              if (value.includes("\n")) {
                value = value.replace(/[^\n]+$/, "");
              }
              return false;
            }
          });
          if (typeof value === "undefined") {
            value = this.raw(node2, null, "beforeRule");
          } else if (value) {
            value = value.replace(/\S/g, "");
          }
          return value;
        }
        rawBeforeOpen(root2) {
          let value;
          root2.walk((i) => {
            if (i.type !== "decl") {
              value = i.raws.between;
              if (typeof value !== "undefined") return false;
            }
          });
          return value;
        }
        rawBeforeRule(root2) {
          let value;
          root2.walk((i) => {
            if (i.nodes && (i.parent !== root2 || root2.first !== i)) {
              if (typeof i.raws.before !== "undefined") {
                value = i.raws.before;
                if (value.includes("\n")) {
                  value = value.replace(/[^\n]+$/, "");
                }
                return false;
              }
            }
          });
          if (value) value = value.replace(/\S/g, "");
          return value;
        }
        rawColon(root2) {
          let value;
          root2.walkDecls((i) => {
            if (typeof i.raws.between !== "undefined") {
              value = i.raws.between.replace(/[^\s:]/g, "");
              return false;
            }
          });
          return value;
        }
        rawEmptyBody(root2) {
          let value;
          root2.walk((i) => {
            if (i.nodes && i.nodes.length === 0) {
              value = i.raws.after;
              if (typeof value !== "undefined") return false;
            }
          });
          return value;
        }
        rawIndent(root2) {
          if (root2.raws.indent) return root2.raws.indent;
          let value;
          root2.walk((i) => {
            let p = i.parent;
            if (p && p !== root2 && p.parent && p.parent === root2) {
              if (typeof i.raws.before !== "undefined") {
                let parts = i.raws.before.split("\n");
                value = parts[parts.length - 1];
                value = value.replace(/\S/g, "");
                return false;
              }
            }
          });
          return value;
        }
        rawSemicolon(root2) {
          let value;
          root2.walk((i) => {
            if (i.nodes && i.nodes.length && i.last.type === "decl") {
              value = i.raws.semicolon;
              if (typeof value !== "undefined") return false;
            }
          });
          return value;
        }
        rawValue(node2, prop) {
          let value = node2[prop];
          let raw = node2.raws[prop];
          if (raw && raw.value === value) {
            return raw.raw;
          }
          return value;
        }
        root(node2) {
          let inDocument = node2.parent && node2.parent.type === "document";
          if (!inDocument && node2.source && node2.source.input.hasBOM) {
            this.builder("\uFEFF", node2, "start");
          }
          this.body(node2);
          if (node2.raws.after) {
            this.builder(node2.raws.after);
          }
        }
        rule(node2) {
          this.block(node2, this.rawValue(node2, "selector"));
          if (node2.raws.ownSemicolon) {
            this.builder(node2.raws.ownSemicolon, node2, "end");
          }
        }
        stringify(node2, semicolon) {
          if (!this[node2.type]) {
            throw new Error(
              "Unknown AST node type " + node2.type + ". Maybe you need to change PostCSS stringifier."
            );
          }
          this[node2.type](node2, semicolon);
        }
      }
      stringifier = Stringifier;
      Stringifier.default = Stringifier;
      return stringifier;
    }
    var stringify_1;
    var hasRequiredStringify;
    function requireStringify() {
      if (hasRequiredStringify) return stringify_1;
      hasRequiredStringify = 1;
      let Stringifier = requireStringifier();
      const STYLE_TAG = /(<)(\/?style\b)/gi;
      const COMMENT_OPEN = /(<)(!--)/g;
      function escapeHTMLInCSS(str) {
        if (!str.includes("<")) return str;
        return str.replace(STYLE_TAG, "\\3c $2").replace(COMMENT_OPEN, "\\3c $2");
      }
      function cutEscaped(chunks, css, escaped) {
        let parts = [];
        let at = 0;
        let into = 0;
        for (let i = 0; i < chunks.length; i += 3) {
          let from = into;
          let end = at + chunks[i].length;
          while (at < end) {
            if (css[at] === escaped[into]) {
              at += 1;
              into += 1;
            } else {
              at += 1;
              into += 4;
            }
          }
          parts.push(escaped.slice(from, into));
        }
        return parts;
      }
      class SafeStringifier extends Stringifier {
        escapeHTML(print) {
          let builder = this.builder;
          let chunks, css;
          this.builder = (str, child, type) => {
            if (chunks) {
              css += str;
              chunks.push(str, child, type);
            } else if (str.includes("<")) {
              css = str;
              chunks = [str, child, type];
            } else {
              builder(str, child, type);
            }
          };
          print();
          this.builder = builder;
          if (!chunks) return;
          let escaped = escapeHTMLInCSS(css);
          if (escaped === css) {
            for (let i = 0; i < chunks.length; i += 3) {
              builder(chunks[i], chunks[i + 1], chunks[i + 2]);
            }
          } else {
            let parts = cutEscaped(chunks, css, escaped);
            for (let i = 0; i < chunks.length; i += 3) {
              builder(parts[i / 3], chunks[i + 1], chunks[i + 2]);
            }
          }
        }
        root(node2) {
          if (node2.parent && node2.parent.type === "document") {
            this.escapeHTML(() => this.body(node2));
            if (node2.raws.after) this.builder(node2.raws.after);
          } else {
            this.escapeHTML(() => super.root(node2));
          }
        }
      }
      function stringify(node2, builder) {
        let str = new SafeStringifier(builder);
        if (node2.type === "root" || node2.type === "document") {
          str.stringify(node2);
        } else {
          str.escapeHTML(() => str.stringify(node2));
        }
      }
      stringify_1 = stringify;
      stringify.default = stringify;
      return stringify_1;
    }
    var symbols = {};
    var hasRequiredSymbols;
    function requireSymbols() {
      if (hasRequiredSymbols) return symbols;
      hasRequiredSymbols = 1;
      symbols.isClean = Symbol("isClean");
      symbols.my = Symbol("my");
      return symbols;
    }
    var node;
    var hasRequiredNode;
    function requireNode() {
      if (hasRequiredNode) return node;
      hasRequiredNode = 1;
      let CssSyntaxError = requireCssSyntaxError();
      let Stringifier = requireStringifier();
      let stringify = requireStringify();
      let { isClean, my } = requireSymbols();
      function cloneNode(obj, parent) {
        let cloned = new obj.constructor();
        let stack = [[obj, cloned, parent]];
        while (stack.length > 0) {
          let [source, target, targetParent] = stack.pop();
          for (let i in source) {
            if (!Object.prototype.hasOwnProperty.call(source, i)) {
              continue;
            }
            if (i === "proxyCache") continue;
            let value = source[i];
            let type = typeof value;
            if (i === "parent" && type === "object") {
              if (targetParent) target[i] = targetParent;
            } else if (i === "source") {
              target[i] = value;
            } else if (Array.isArray(value)) {
              let children = [];
              target[i] = children;
              for (let j of value) {
                let childClone = new j.constructor();
                children.push(childClone);
                stack.push([j, childClone, target]);
              }
            } else {
              if (type === "object" && value !== null) {
                let valueClone = new value.constructor();
                stack.push([value, valueClone, void 0]);
                value = valueClone;
              }
              target[i] = value;
            }
          }
        }
        return cloned;
      }
      function sourceOffset(inputCSS, position) {
        if (position && typeof position.offset !== "undefined") {
          return position.offset;
        }
        let column = 1;
        let line = 1;
        let offset = 0;
        for (let i = 0; i < inputCSS.length; i++) {
          if (line === position.line && column === position.column) {
            offset = i;
            break;
          }
          if (inputCSS[i] === "\n") {
            column = 1;
            line += 1;
          } else {
            column += 1;
          }
        }
        return offset;
      }
      class Node2 {
        get proxyOf() {
          return this;
        }
        constructor(defaults = {}) {
          this.raws = {};
          this[isClean] = false;
          this[my] = true;
          for (let name of Object.keys(defaults)) {
            if (name === "__proto__") continue;
            if (name === "nodes") {
              this.nodes = [];
              for (let node2 of defaults[name]) {
                if (typeof node2.clone === "function" && node2.parent) {
                  this.append(node2.clone());
                } else {
                  this.append(node2);
                }
              }
            } else {
              this[name] = defaults[name];
            }
          }
        }
        addToError(error) {
          error.postcssNode = this;
          if (error.stack && this.source && /\n\s{4}at /.test(error.stack)) {
            let s = this.source;
            error.stack = error.stack.replace(
              /\n\s{4}at /,
              `$&${s.input.from}:${s.start.line}:${s.start.column}$&`
            );
          }
          return error;
        }
        after(add) {
          this.parent.insertAfter(this, add);
          return this;
        }
        assign(overrides = {}) {
          for (let name in overrides) {
            this[name] = overrides[name];
          }
          return this;
        }
        before(add) {
          this.parent.insertBefore(this, add);
          return this;
        }
        cleanRaws(keepBetween) {
          delete this.raws.before;
          delete this.raws.after;
          if (!keepBetween) delete this.raws.between;
        }
        clone(overrides = {}) {
          let cloned = cloneNode(this);
          for (let name in overrides) {
            cloned[name] = overrides[name];
          }
          return cloned;
        }
        cloneAfter(overrides = {}) {
          let cloned = this.clone(overrides);
          this.parent.insertAfter(this, cloned);
          return cloned;
        }
        cloneBefore(overrides = {}) {
          let cloned = this.clone(overrides);
          this.parent.insertBefore(this, cloned);
          return cloned;
        }
        error(message, opts = {}) {
          if (this.source) {
            let { end, start } = this.rangeBy(opts);
            return this.source.input.error(
              message,
              { column: start.column, line: start.line },
              { column: end.column, line: end.line },
              opts
            );
          }
          return new CssSyntaxError(message);
        }
        getProxyProcessor() {
          return {
            get(node2, prop) {
              if (prop === "proxyOf") {
                return node2;
              } else if (prop === "root") {
                return () => node2.root().toProxy();
              } else {
                return node2[prop];
              }
            },
            set(node2, prop, value) {
              if (node2[prop] === value) return true;
              node2[prop] = value;
              if (prop === "prop" || prop === "value" || prop === "name" || prop === "params" || prop === "important" || /* c8 ignore next */
              prop === "text") {
                node2.markDirty();
              }
              return true;
            }
          };
        }
        /* c8 ignore next 3 */
        markClean() {
          this[isClean] = true;
        }
        markDirty() {
          if (this[isClean]) {
            this[isClean] = false;
            let next = this;
            while (next = next.parent) {
              next[isClean] = false;
            }
          }
        }
        next() {
          if (!this.parent) return void 0;
          let index = this.parent.index(this);
          return this.parent.nodes[index + 1];
        }
        positionBy(opts = {}) {
          let inputString = "document" in this.source.input ? this.source.input.document : this.source.input.css;
          let pos = {
            column: this.source.start.column,
            line: this.source.start.line,
            offset: sourceOffset(inputString, this.source.start)
          };
          if (opts.index) {
            pos = this.positionInside(opts.index);
          } else if (opts.word) {
            let stringRepresentation = inputString.slice(
              sourceOffset(inputString, this.source.start),
              this.rangeBy().end.offset
            );
            let index = stringRepresentation.indexOf(opts.word);
            if (index !== -1) pos = this.positionInside(index);
          }
          return pos;
        }
        positionInside(index) {
          let column = this.source.start.column;
          let line = this.source.start.line;
          let inputString = "document" in this.source.input ? this.source.input.document : this.source.input.css;
          let offset = sourceOffset(inputString, this.source.start);
          let end = offset + index;
          for (let i = offset; i < end; i++) {
            if (inputString[i] === "\n") {
              column = 1;
              line += 1;
            } else {
              column += 1;
            }
          }
          return { column, line, offset: end };
        }
        prev() {
          if (!this.parent) return void 0;
          let index = this.parent.index(this);
          return this.parent.nodes[index - 1];
        }
        rangeBy(opts = {}) {
          let inputString = "document" in this.source.input ? this.source.input.document : this.source.input.css;
          let start = {
            column: this.source.start.column,
            line: this.source.start.line,
            offset: sourceOffset(inputString, this.source.start)
          };
          let end = this.source.end ? {
            column: this.source.end.column + 1,
            line: this.source.end.line,
            offset: typeof this.source.end.offset === "number" ? (
              // `source.end.offset` is exclusive, so we don't need to add 1
              this.source.end.offset
            ) : (
              // Since line/column in this.source.end is inclusive,
              // the `sourceOffset(... , this.source.end)` returns an inclusive offset.
              // So, we add 1 to convert it to exclusive.
              sourceOffset(inputString, this.source.end) + 1
            )
          } : {
            column: start.column + 1,
            line: start.line,
            offset: start.offset + 1
          };
          if (opts.word) {
            let stringRepresentation = inputString.slice(
              sourceOffset(inputString, this.source.start),
              end.offset
            );
            let index = stringRepresentation.indexOf(opts.word);
            if (index !== -1) {
              start = this.positionInside(index);
              end = this.positionInside(index + opts.word.length);
            }
          } else {
            if (opts.start) {
              start = {
                column: opts.start.column,
                line: opts.start.line,
                offset: sourceOffset(inputString, opts.start)
              };
            } else if (typeof opts.index === "number") {
              start = this.positionInside(opts.index);
            }
            if (opts.end) {
              end = {
                column: opts.end.column,
                line: opts.end.line,
                offset: sourceOffset(inputString, opts.end)
              };
            } else if (typeof opts.endIndex === "number") {
              end = this.positionInside(opts.endIndex);
            } else if (typeof opts.index === "number") {
              end = this.positionInside(opts.index + 1);
            }
          }
          if (end.line < start.line || end.line === start.line && end.column <= start.column) {
            end = {
              column: start.column + 1,
              line: start.line,
              offset: start.offset + 1
            };
          }
          return { end, start };
        }
        raw(prop, defaultType) {
          let str = new Stringifier();
          return str.raw(this, prop, defaultType);
        }
        remove() {
          if (this.parent) {
            this.parent.removeChild(this);
          }
          this.parent = void 0;
          return this;
        }
        replaceWith(...nodes) {
          if (this.parent) {
            let bookmark = this;
            let foundSelf = false;
            for (let node2 of nodes) {
              if (node2 === this) {
                foundSelf = true;
              } else if (foundSelf) {
                this.parent.insertAfter(bookmark, node2);
                bookmark = node2;
              } else {
                this.parent.insertBefore(bookmark, node2);
              }
            }
            if (!foundSelf) {
              this.remove();
            }
          }
          return this;
        }
        root() {
          let result2 = this;
          while (result2.parent && result2.parent.type !== "document") {
            result2 = result2.parent;
          }
          return result2;
        }
        toJSON(_, inputs) {
          let emitInputs = inputs == null;
          inputs = inputs || /* @__PURE__ */ new Map();
          let holderOfRoot = [];
          let queue = [[this, holderOfRoot, 0]];
          for (let step = 0; step < queue.length; step++) {
            let [node2, holder, key] = queue[step];
            let fixed2 = {};
            holder[key] = fixed2;
            for (let name in node2) {
              if (!Object.prototype.hasOwnProperty.call(node2, name)) {
                continue;
              }
              if (name === "parent" || name === "proxyCache") continue;
              let value = node2[name];
              if (Array.isArray(value)) {
                let fixedArray = [];
                fixed2[name] = fixedArray;
                for (let i = 0; i < value.length; i++) {
                  let item = value[i];
                  if (typeof item === "object" && item.toJSON) {
                    if (item.toJSON === Node2.prototype.toJSON) {
                      queue.push([item, fixedArray, i]);
                    } else {
                      fixedArray[i] = item.toJSON(null, inputs);
                    }
                  } else {
                    fixedArray[i] = item;
                  }
                }
              } else if (typeof value === "object" && value.toJSON) {
                if (value.toJSON === Node2.prototype.toJSON) {
                  queue.push([value, fixed2, name]);
                } else {
                  fixed2[name] = value.toJSON(null, inputs);
                }
              } else if (name === "source") {
                if (value == null) continue;
                let inputId = inputs.get(value.input);
                if (inputId == null) {
                  inputId = inputs.size;
                  inputs.set(value.input, inputId);
                }
                fixed2[name] = {
                  end: value.end,
                  inputId,
                  start: value.start
                };
              } else {
                fixed2[name] = value;
              }
            }
          }
          let fixed = holderOfRoot[0];
          if (emitInputs) {
            fixed.inputs = [...inputs.keys()].map((input2) => input2.toJSON());
          }
          return fixed;
        }
        toProxy() {
          if (!this.proxyCache) {
            this.proxyCache = new Proxy(this, this.getProxyProcessor());
          }
          return this.proxyCache;
        }
        toString(stringifier2 = stringify) {
          if (stringifier2.stringify) stringifier2 = stringifier2.stringify;
          let result2 = "";
          stringifier2(this, (i) => {
            result2 += i;
          });
          return result2;
        }
        warn(result2, text, opts = {}) {
          let data = { node: this };
          for (let i in opts) data[i] = opts[i];
          return result2.warn(text, data);
        }
      }
      node = Node2;
      Node2.default = Node2;
      return node;
    }
    var comment;
    var hasRequiredComment;
    function requireComment() {
      if (hasRequiredComment) return comment;
      hasRequiredComment = 1;
      let Node2 = requireNode();
      class Comment extends Node2 {
        constructor(defaults) {
          super(defaults);
          this.type = "comment";
        }
      }
      comment = Comment;
      Comment.default = Comment;
      return comment;
    }
    var declaration;
    var hasRequiredDeclaration;
    function requireDeclaration() {
      if (hasRequiredDeclaration) return declaration;
      hasRequiredDeclaration = 1;
      let Node2 = requireNode();
      class Declaration extends Node2 {
        get variable() {
          return this.prop.startsWith("--") || this.prop[0] === "$";
        }
        constructor(defaults) {
          if (defaults && typeof defaults.value !== "undefined" && typeof defaults.value !== "string") {
            defaults = { ...defaults, value: String(defaults.value) };
          }
          super(defaults);
          this.type = "decl";
        }
      }
      declaration = Declaration;
      Declaration.default = Declaration;
      return declaration;
    }
    var container;
    var hasRequiredContainer;
    function requireContainer() {
      if (hasRequiredContainer) return container;
      hasRequiredContainer = 1;
      let Comment = requireComment();
      let Declaration = requireDeclaration();
      let Node2 = requireNode();
      let { isClean, my } = requireSymbols();
      let AtRule, parse, Root, Rule;
      function cleanSource(nodes) {
        let stack = nodes.slice();
        while (stack.length > 0) {
          let node2 = stack.pop();
          delete node2.source;
          if (node2.nodes) {
            node2.nodes = node2.nodes.slice();
            for (let i of node2.nodes) stack.push(i);
          }
        }
        return nodes.slice();
      }
      function markTreeDirty(node2) {
        let stack = [node2];
        while (stack.length > 0) {
          let next = stack.pop();
          next[isClean] = false;
          if (next.proxyOf.nodes) {
            for (let i of next.proxyOf.nodes) stack.push(i);
          }
        }
      }
      class Container extends Node2 {
        get first() {
          if (!this.proxyOf.nodes) return void 0;
          return this.proxyOf.nodes[0];
        }
        get last() {
          if (!this.proxyOf.nodes) return void 0;
          return this.proxyOf.nodes[this.proxyOf.nodes.length - 1];
        }
        append(...children) {
          for (let child of children) {
            let nodes = this.normalize(child, this.last);
            for (let node2 of nodes) this.proxyOf.nodes.push(node2);
          }
          this.markDirty();
          return this;
        }
        cleanRaws(keepBetween) {
          let stack = [this];
          while (stack.length > 0) {
            let node2 = stack.pop();
            if (node2 !== this && node2.cleanRaws !== Container.prototype.cleanRaws) {
              node2.cleanRaws(keepBetween);
              continue;
            }
            Node2.prototype.cleanRaws.call(node2, keepBetween);
            if (node2.nodes) {
              for (let child of node2.nodes) stack.push(child);
            }
          }
        }
        each(callback) {
          if (!this.proxyOf.nodes) return void 0;
          let iterator = this.getIterator();
          let index, result2;
          while (this.indexes[iterator] < this.proxyOf.nodes.length) {
            index = this.indexes[iterator];
            result2 = callback(this.proxyOf.nodes[index], index);
            if (result2 === false) break;
            this.indexes[iterator] += 1;
          }
          delete this.indexes[iterator];
          return result2;
        }
        every(condition) {
          return this.nodes.every(condition);
        }
        getIterator() {
          if (!this.lastEach) this.lastEach = 0;
          if (!this.indexes) this.indexes = {};
          this.lastEach += 1;
          let iterator = this.lastEach;
          this.indexes[iterator] = 0;
          return iterator;
        }
        getProxyProcessor() {
          return {
            get(node2, prop) {
              if (prop === "proxyOf") {
                return node2;
              } else if (!node2[prop]) {
                return node2[prop];
              } else if (prop === "each" || typeof prop === "string" && prop.startsWith("walk")) {
                return (...args) => {
                  return node2[prop](
                    ...args.map((i) => {
                      if (typeof i === "function") {
                        return (child, index) => i(child.toProxy(), index);
                      } else {
                        return i;
                      }
                    })
                  );
                };
              } else if (prop === "every" || prop === "some") {
                return (cb) => {
                  return node2[prop](
                    (child, ...other) => cb(child.toProxy(), ...other)
                  );
                };
              } else if (prop === "root") {
                return () => node2.root().toProxy();
              } else if (prop === "nodes") {
                return node2.nodes.map((i) => i.toProxy());
              } else if (prop === "first" || prop === "last") {
                return node2[prop].toProxy();
              } else {
                return node2[prop];
              }
            },
            set(node2, prop, value) {
              if (node2[prop] === value) return true;
              node2[prop] = value;
              if (prop === "name" || prop === "params" || prop === "selector") {
                node2.markDirty();
              }
              return true;
            }
          };
        }
        index(child) {
          if (typeof child === "number") return child;
          if (child.proxyOf) child = child.proxyOf;
          return this.proxyOf.nodes.indexOf(child);
        }
        insertAfter(exist, add) {
          let existIndex = this.index(exist);
          let nodes = this.normalize(add, this.proxyOf.nodes[existIndex]).reverse();
          existIndex = this.index(exist);
          for (let node2 of nodes) this.proxyOf.nodes.splice(existIndex + 1, 0, node2);
          let index;
          for (let id in this.indexes) {
            index = this.indexes[id];
            if (existIndex < index) {
              this.indexes[id] = index + nodes.length;
            }
          }
          this.markDirty();
          return this;
        }
        insertBefore(exist, add) {
          let existIndex = this.index(exist);
          let type = existIndex === 0 ? "prepend" : false;
          let nodes = this.normalize(
            add,
            this.proxyOf.nodes[existIndex],
            type
          ).reverse();
          existIndex = this.index(exist);
          for (let node2 of nodes) this.proxyOf.nodes.splice(existIndex, 0, node2);
          let index;
          for (let id in this.indexes) {
            index = this.indexes[id];
            if (existIndex <= index) {
              this.indexes[id] = index + nodes.length;
            }
          }
          this.markDirty();
          return this;
        }
        normalize(nodes, sample) {
          if (typeof nodes === "string") {
            nodes = cleanSource(parse(nodes).nodes);
          } else if (typeof nodes === "undefined") {
            nodes = [];
          } else if (Array.isArray(nodes)) {
            nodes = nodes.slice(0);
            for (let i of nodes) {
              if (i.parent) i.parent.removeChild(i, "ignore");
            }
          } else if (nodes.type === "root" && this.type !== "document") {
            nodes = nodes.nodes.slice(0);
            for (let i of nodes) {
              if (i.parent) i.parent.removeChild(i, "ignore");
            }
          } else if (nodes.type) {
            nodes = [nodes];
          } else if (nodes.prop) {
            if (typeof nodes.value === "undefined") {
              throw new Error("Value field is missed in node creation");
            } else if (typeof nodes.value !== "string") {
              nodes.value = String(nodes.value);
            }
            nodes = [new Declaration(nodes)];
          } else if (nodes.selector || nodes.selectors) {
            nodes = [new Rule(nodes)];
          } else if (nodes.name) {
            nodes = [new AtRule(nodes)];
          } else if (nodes.text) {
            nodes = [new Comment(nodes)];
          } else {
            throw new Error("Unknown node type in node creation");
          }
          let processed = nodes.map((i) => {
            if (!i[my]) Container.rebuild(i);
            i = i.proxyOf;
            if (i.parent) i.parent.removeChild(i);
            if (i[isClean]) markTreeDirty(i);
            if (!i.raws) i.raws = {};
            if (typeof i.raws.before === "undefined") {
              if (sample && typeof sample.raws.before !== "undefined") {
                i.raws.before = sample.raws.before.replace(/\S/g, "");
              }
            }
            i.parent = this.proxyOf;
            return i;
          });
          return processed;
        }
        prepend(...children) {
          children = children.reverse();
          for (let child of children) {
            let nodes = this.normalize(child, this.first, "prepend").reverse();
            for (let node2 of nodes) this.proxyOf.nodes.unshift(node2);
            for (let id in this.indexes) {
              this.indexes[id] = this.indexes[id] + nodes.length;
            }
          }
          this.markDirty();
          return this;
        }
        push(child) {
          child.parent = this;
          this.proxyOf.nodes.push(child);
          return this;
        }
        removeAll() {
          for (let node2 of this.proxyOf.nodes) node2.parent = void 0;
          this.proxyOf.nodes = [];
          this.markDirty();
          return this;
        }
        removeChild(child) {
          child = this.index(child);
          this.proxyOf.nodes[child].parent = void 0;
          this.proxyOf.nodes.splice(child, 1);
          let index;
          for (let id in this.indexes) {
            index = this.indexes[id];
            if (index >= child) {
              this.indexes[id] = index - 1;
            }
          }
          this.markDirty();
          return this;
        }
        replaceValues(pattern, opts, callback) {
          if (!callback) {
            callback = opts;
            opts = {};
          }
          this.walkDecls((decl) => {
            if (opts.props && !opts.props.includes(decl.prop)) return;
            if (opts.fast && !decl.value.includes(opts.fast)) return;
            decl.value = decl.value.replace(pattern, callback);
          });
          this.markDirty();
          return this;
        }
        some(condition) {
          return this.nodes.some(condition);
        }
        walk(callback) {
          if (!this.proxyOf.nodes) return void 0;
          let stack = [{ iterator: this.getIterator(), node: this.proxyOf }];
          while (stack.length > 0) {
            let { iterator, node: node2 } = stack[stack.length - 1];
            let index = node2.indexes[iterator];
            if (index >= node2.proxyOf.nodes.length) {
              delete node2.indexes[iterator];
              stack.pop();
              let parent = stack[stack.length - 1];
              if (parent) parent.node.indexes[parent.iterator] += 1;
              continue;
            }
            let child = node2.proxyOf.nodes[index];
            let result2;
            try {
              result2 = callback(child, index);
            } catch (e) {
              throw child.addToError(e);
            }
            if (result2 === false) {
              for (let opened of stack) {
                delete opened.node.indexes[opened.iterator];
              }
              return false;
            }
            if (child.walk && child.proxyOf.nodes) {
              stack.push({ iterator: child.getIterator(), node: child });
            } else {
              node2.indexes[iterator] += 1;
            }
          }
          return void 0;
        }
        walkAtRules(name, callback) {
          if (!callback) {
            callback = name;
            return this.walk((child, i) => {
              if (child.type === "atrule") {
                return callback(child, i);
              }
            });
          }
          if (name instanceof RegExp) {
            return this.walk((child, i) => {
              if (child.type === "atrule" && name.test(child.name)) {
                return callback(child, i);
              }
            });
          }
          return this.walk((child, i) => {
            if (child.type === "atrule" && child.name === name) {
              return callback(child, i);
            }
          });
        }
        walkComments(callback) {
          return this.walk((child, i) => {
            if (child.type === "comment") {
              return callback(child, i);
            }
          });
        }
        walkDecls(prop, callback) {
          if (!callback) {
            callback = prop;
            return this.walk((child, i) => {
              if (child.type === "decl") {
                return callback(child, i);
              }
            });
          }
          if (prop instanceof RegExp) {
            return this.walk((child, i) => {
              if (child.type === "decl" && prop.test(child.prop)) {
                return callback(child, i);
              }
            });
          }
          return this.walk((child, i) => {
            if (child.type === "decl" && child.prop === prop) {
              return callback(child, i);
            }
          });
        }
        walkRules(selector, callback) {
          if (!callback) {
            callback = selector;
            return this.walk((child, i) => {
              if (child.type === "rule") {
                return callback(child, i);
              }
            });
          }
          if (selector instanceof RegExp) {
            return this.walk((child, i) => {
              if (child.type === "rule" && selector.test(child.selector)) {
                return callback(child, i);
              }
            });
          }
          return this.walk((child, i) => {
            if (child.type === "rule" && child.selector === selector) {
              return callback(child, i);
            }
          });
        }
      }
      Container.registerParse = (dependant) => {
        parse = dependant;
      };
      Container.registerRule = (dependant) => {
        Rule = dependant;
      };
      Container.registerAtRule = (dependant) => {
        AtRule = dependant;
      };
      Container.registerRoot = (dependant) => {
        Root = dependant;
      };
      container = Container;
      Container.default = Container;
      Container.rebuild = (node2) => {
        let stack = [node2];
        while (stack.length > 0) {
          let next = stack.pop();
          if (next.type === "atrule") {
            Object.setPrototypeOf(next, AtRule.prototype);
          } else if (next.type === "rule") {
            Object.setPrototypeOf(next, Rule.prototype);
          } else if (next.type === "decl") {
            Object.setPrototypeOf(next, Declaration.prototype);
          } else if (next.type === "comment") {
            Object.setPrototypeOf(next, Comment.prototype);
          } else if (next.type === "root") {
            Object.setPrototypeOf(next, Root.prototype);
          }
          next[my] = true;
          if (next.nodes) {
            for (let child of next.nodes) stack.push(child);
          }
        }
      };
      return container;
    }
    var atRule;
    var hasRequiredAtRule;
    function requireAtRule() {
      if (hasRequiredAtRule) return atRule;
      hasRequiredAtRule = 1;
      let Container = requireContainer();
      class AtRule extends Container {
        constructor(defaults) {
          super(defaults);
          this.type = "atrule";
        }
        append(...children) {
          if (!this.proxyOf.nodes) this.nodes = [];
          return super.append(...children);
        }
        prepend(...children) {
          if (!this.proxyOf.nodes) this.nodes = [];
          return super.prepend(...children);
        }
      }
      atRule = AtRule;
      AtRule.default = AtRule;
      Container.registerAtRule(AtRule);
      return atRule;
    }
    var document2;
    var hasRequiredDocument;
    function requireDocument() {
      if (hasRequiredDocument) return document2;
      hasRequiredDocument = 1;
      let Container = requireContainer();
      let LazyResult, Processor;
      class Document extends Container {
        constructor(defaults) {
          super({ type: "document", ...defaults });
          if (!this.nodes) {
            this.nodes = [];
          }
        }
        toResult(opts = {}) {
          let lazy = new LazyResult(new Processor(), this, opts);
          return lazy.stringify();
        }
      }
      Document.registerLazyResult = (dependant) => {
        LazyResult = dependant;
      };
      Document.registerProcessor = (dependant) => {
        Processor = dependant;
      };
      document2 = Document;
      Document.default = Document;
      return document2;
    }
    var nonSecure;
    var hasRequiredNonSecure;
    function requireNonSecure() {
      if (hasRequiredNonSecure) return nonSecure;
      hasRequiredNonSecure = 1;
      let urlAlphabet = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict";
      let customAlphabet = (alphabet, defaultSize = 21) => {
        return (size = defaultSize) => {
          let id = "";
          let i = size | 0;
          while (i-- > 0) {
            id += alphabet[Math.random() * alphabet.length | 0];
          }
          return id;
        };
      };
      let nanoid = (size = 21) => {
        let id = "";
        let i = size | 0;
        while (i-- > 0) {
          id += urlAlphabet[Math.random() * 64 | 0];
        }
        return id;
      };
      nonSecure = { nanoid, customAlphabet };
      return nonSecure;
    }
    var previousMap;
    var hasRequiredPreviousMap;
    function requirePreviousMap() {
      if (hasRequiredPreviousMap) return previousMap;
      hasRequiredPreviousMap = 1;
      let { existsSync, readFileSync, realpathSync } = require$$2;
      let { dirname, isAbsolute, join, relative, sep } = require$$2;
      let { SourceMapConsumer, SourceMapGenerator } = require$$2;
      function realPath(path) {
        try {
          return realpathSync(path);
        } catch {
          return path;
        }
      }
      function fromBase64(str) {
        if (Buffer) {
          return Buffer.from(str, "base64").toString();
        } else {
          return window.atob(str);
        }
      }
      class PreviousMap {
        constructor(css, opts) {
          if (opts.map === false) return;
          if (opts.unsafeMap) this.unsafeMap = true;
          this.loadAnnotation(css);
          this.inline = this.startWith(this.annotation, "data:");
          let prev = opts.map ? opts.map.prev : void 0;
          let text = this.loadMap(opts.from, prev);
          if (!this.mapFile && opts.from) {
            this.mapFile = opts.from;
          }
          if (this.mapFile) this.root = dirname(this.mapFile);
          if (text) this.text = text;
        }
        consumer() {
          if (!this.consumerCache) {
            this.consumerCache = new SourceMapConsumer(this.json || this.text);
          }
          return this.consumerCache;
        }
        decodeInline(text) {
          let baseCharsetUri = /^data:application\/json;charset=utf-?8;base64,/;
          let baseUri = /^data:application\/json;base64,/;
          let charsetUri = /^data:application\/json;charset=utf-?8,/;
          let uri = /^data:application\/json,/;
          let uriMatch = text.match(charsetUri) || text.match(uri);
          if (uriMatch) {
            return decodeURIComponent(text.substr(uriMatch[0].length));
          }
          let baseUriMatch = text.match(baseCharsetUri) || text.match(baseUri);
          if (baseUriMatch) {
            return fromBase64(text.substr(baseUriMatch[0].length));
          }
          let encoding = text.slice("data:application/json;".length);
          encoding = encoding.slice(0, encoding.indexOf(","));
          throw new Error("Unsupported source map encoding " + encoding);
        }
        getAnnotationURL(sourceMapString) {
          return sourceMapString.replace(/^\/\*\s*# sourceMappingURL=/, "").trim();
        }
        isMap(map) {
          if (typeof map !== "object") return false;
          return typeof map.mappings === "string" || typeof map._mappings === "string" || Array.isArray(map.sections);
        }
        loadAnnotation(css) {
          let comments = css.match(/\/\*\s*# sourceMappingURL=/g);
          if (!comments) return;
          let start = css.lastIndexOf(comments.pop());
          let end = css.indexOf("*/", start);
          if (start > -1 && end > -1) {
            this.annotation = this.getAnnotationURL(css.substring(start, end));
          }
        }
        loadFile(path, cssFile, trusted) {
          if (!trusted && !this.unsafeMap) {
            if (!/\.map$/i.test(path)) return void 0;
            if (!cssFile) return void 0;
            let rel = relative(realPath(dirname(cssFile)), realPath(path));
            if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) {
              return void 0;
            }
          }
          this.root = dirname(path);
          if (existsSync(path)) {
            this.mapFile = path;
            return readFileSync(path, "utf-8").toString().trim();
          }
        }
        loadMap(file, prev) {
          if (prev === false) return false;
          if (prev) {
            if (typeof prev === "string") {
              return prev;
            } else if (typeof prev === "function") {
              let prevPath = prev(file);
              if (prevPath) {
                let map = this.loadFile(prevPath, file, true);
                if (!map) {
                  throw new Error(
                    "Unable to load previous source map: " + prevPath.toString()
                  );
                }
                return map;
              }
            } else if (prev instanceof SourceMapConsumer) {
              return SourceMapGenerator.fromSourceMap(prev).toString();
            } else if (prev instanceof SourceMapGenerator) {
              return prev.toString();
            } else if (this.isMap(prev)) {
              return JSON.stringify(prev);
            } else {
              throw new Error(
                "Unsupported previous source map format: " + prev.toString()
              );
            }
          } else if (this.inline) {
            return this.decodeInline(this.annotation);
          } else if (this.annotation) {
            let map = this.annotation;
            if (file) map = join(dirname(file), map);
            let unknown = this.loadFile(map, file, false);
            if (unknown) {
              try {
                this.json = JSON.parse(unknown.replace(/^\)]}'[^\n]*\n/, ""));
              } catch {
                return void 0;
              }
            }
            return unknown;
          }
        }
        startWith(string, start) {
          if (!string) return false;
          return string.substr(0, start.length) === start;
        }
        withContent() {
          return !!(this.consumer().sourcesContent && this.consumer().sourcesContent.length > 0);
        }
      }
      previousMap = PreviousMap;
      PreviousMap.default = PreviousMap;
      return previousMap;
    }
    var input;
    var hasRequiredInput;
    function requireInput() {
      if (hasRequiredInput) return input;
      hasRequiredInput = 1;
      let { nanoid } = /* @__PURE__ */ requireNonSecure();
      let { isAbsolute, resolve } = require$$2;
      let { SourceMapConsumer, SourceMapGenerator } = require$$2;
      let { fileURLToPath, pathToFileURL } = require$$2;
      let CssSyntaxError = requireCssSyntaxError();
      let PreviousMap = requirePreviousMap();
      let terminalHighlight = require$$2;
      let lineToIndexCache = Symbol("lineToIndexCache");
      let sourceMapAvailable = Boolean(SourceMapConsumer && SourceMapGenerator);
      let pathAvailable = Boolean(resolve && isAbsolute);
      function getLineToIndex(input2) {
        if (input2[lineToIndexCache]) return input2[lineToIndexCache];
        let lines = input2.css.split("\n");
        let lineToIndex = new Array(lines.length);
        let prevIndex = 0;
        for (let i = 0, l = lines.length; i < l; i++) {
          lineToIndex[i] = prevIndex;
          prevIndex += lines[i].length + 1;
        }
        input2[lineToIndexCache] = lineToIndex;
        return lineToIndex;
      }
      class Input {
        get from() {
          return this.file || this.id;
        }
        constructor(css, opts = {}) {
          if (css === null || typeof css === "undefined" || typeof css === "object" && !css.toString) {
            throw new Error(`PostCSS received ${css} instead of CSS string`);
          }
          this.css = css.toString();
          if (this.css[0] === "\uFEFF" || this.css[0] === "\uFFFE") {
            this.hasBOM = true;
            this.css = this.css.slice(1);
          } else {
            this.hasBOM = false;
          }
          this.document = this.css;
          if (opts.document) this.document = opts.document.toString();
          if (opts.from) {
            if (!pathAvailable || /^\w+:\/\//.test(opts.from) || isAbsolute(opts.from)) {
              this.file = opts.from;
            } else {
              this.file = resolve(opts.from);
            }
          }
          if (pathAvailable && sourceMapAvailable) {
            let map = new PreviousMap(this.css, opts);
            if (map.text) {
              this.map = map;
              let file = map.consumer().file;
              if (!this.file && file) this.file = this.mapResolve(file);
            }
          }
          if (!this.file) {
            this.id = "<input css " + nanoid(6) + ">";
          }
          if (this.map) this.map.file = this.from;
        }
        error(message, line, column, opts = {}) {
          let endColumn, endLine, endOffset, offset, result2;
          if (line && typeof line === "object") {
            let start = line;
            let end = column;
            if (typeof start.offset === "number") {
              offset = start.offset;
              let pos = this.fromOffset(offset);
              line = pos.line;
              column = pos.col;
            } else {
              line = start.line;
              column = start.column;
              offset = this.fromLineAndColumn(line, column);
            }
            if (typeof end.offset === "number") {
              endOffset = end.offset;
              let pos = this.fromOffset(endOffset);
              endLine = pos.line;
              endColumn = pos.col;
            } else {
              endLine = end.line;
              endColumn = end.column;
              endOffset = this.fromLineAndColumn(end.line, end.column);
            }
          } else if (!column) {
            offset = line;
            let pos = this.fromOffset(offset);
            line = pos.line;
            column = pos.col;
          } else {
            offset = this.fromLineAndColumn(line, column);
          }
          let origin = this.origin(line, column, endLine, endColumn);
          if (origin) {
            result2 = new CssSyntaxError(
              message,
              origin.endLine === void 0 ? origin.line : { column: origin.column, line: origin.line },
              origin.endLine === void 0 ? origin.column : { column: origin.endColumn, line: origin.endLine },
              origin.source,
              origin.file,
              opts.plugin
            );
          } else {
            result2 = new CssSyntaxError(
              message,
              endLine === void 0 ? line : { column, line },
              endLine === void 0 ? column : { column: endColumn, line: endLine },
              this.css,
              this.file,
              opts.plugin
            );
          }
          result2.input = {
            column,
            endColumn,
            endLine,
            endOffset,
            line,
            offset,
            source: this.css
          };
          if (this.file) {
            if (pathToFileURL) {
              result2.input.url = pathToFileURL(this.file).toString();
            }
            result2.input.file = this.file;
          }
          return result2;
        }
        fromLineAndColumn(line, column) {
          let lineToIndex = getLineToIndex(this);
          let index = lineToIndex[line - 1];
          return index + column - 1;
        }
        fromOffset(offset) {
          let lineToIndex = getLineToIndex(this);
          let lastLine = lineToIndex[lineToIndex.length - 1];
          let min = 0;
          if (offset >= lastLine) {
            min = lineToIndex.length - 1;
          } else {
            let max = lineToIndex.length - 2;
            let mid;
            while (min < max) {
              mid = min + (max - min >> 1);
              if (offset < lineToIndex[mid]) {
                max = mid - 1;
              } else if (offset >= lineToIndex[mid + 1]) {
                min = mid + 1;
              } else {
                min = mid;
                break;
              }
            }
          }
          return {
            col: offset - lineToIndex[min] + 1,
            line: min + 1
          };
        }
        mapResolve(file) {
          if (/^\w+:\/\//.test(file)) {
            return file;
          }
          return resolve(this.map.consumer().sourceRoot || this.map.root || ".", file);
        }
        origin(line, column, endLine, endColumn) {
          if (!this.map) return false;
          let consumer = this.map.consumer();
          let from = consumer.originalPositionFor({ column: column - 1, line });
          if (!from.source) return false;
          let to;
          if (typeof endLine === "number") {
            let toPosition = consumer.originalPositionFor({
              column: endColumn - 1,
              line: endLine
            });
            if (toPosition.source) to = toPosition;
          }
          let fromUrl;
          if (isAbsolute(from.source)) {
            fromUrl = pathToFileURL(from.source);
          } else {
            fromUrl = new URL(
              from.source,
              pathToFileURL(this.map.mapFile || resolve(".") + "/")
            );
          }
          let result2 = {
            column: from.column + 1,
            endColumn: to && to.column + 1,
            endLine: to && to.line,
            line: from.line,
            url: fromUrl.toString()
          };
          if (fromUrl.protocol === "file:") {
            if (fileURLToPath) {
              result2.file = fileURLToPath(fromUrl);
            } else {
              throw new Error(`file: protocol is not available in this PostCSS build`);
            }
          }
          let source = consumer.sourceContentFor(from.source);
          if (source) result2.source = source;
          return result2;
        }
        toJSON() {
          let json = {};
          for (let name of ["hasBOM", "css", "file", "id"]) {
            if (this[name] != null) {
              json[name] = this[name];
            }
          }
          if (this.map) {
            json.map = { ...this.map };
            if (json.map.consumerCache) {
              json.map.consumerCache = void 0;
            }
          }
          return json;
        }
      }
      input = Input;
      Input.default = Input;
      if (terminalHighlight && terminalHighlight.registerInput) {
        terminalHighlight.registerInput(Input);
      }
      return input;
    }
    var root;
    var hasRequiredRoot;
    function requireRoot() {
      if (hasRequiredRoot) return root;
      hasRequiredRoot = 1;
      let Container = requireContainer();
      let LazyResult, Processor;
      class Root extends Container {
        constructor(defaults) {
          super(defaults);
          this.type = "root";
          if (!this.nodes) this.nodes = [];
        }
        normalize(child, sample, type) {
          let keepBefore = /* @__PURE__ */ new Set();
          for (let node2 of Array.isArray(child) ? child : [child]) {
            if (node2 && typeof node2 === "object" && !node2.parent && node2.raws && typeof node2.raws.before !== "undefined") {
              keepBefore.add(node2.raws);
            }
          }
          let nodes = super.normalize(child);
          if (sample) {
            if (type === "prepend") {
              if (this.nodes.length > 1) {
                sample.raws.before = this.nodes[1].raws.before;
              } else {
                delete sample.raws.before;
              }
            } else if (this.first !== sample) {
              for (let node2 of nodes) {
                if (!keepBefore.has(node2.raws)) {
                  node2.raws.before = sample.raws.before;
                }
              }
            }
          }
          return nodes;
        }
        removeChild(child, ignore) {
          let index = this.index(child);
          if (!ignore && index === 0 && this.nodes.length > 1) {
            this.nodes[1].raws.before = this.nodes[index].raws.before;
          }
          return super.removeChild(child);
        }
        toResult(opts = {}) {
          let lazy = new LazyResult(new Processor(), this, opts);
          return lazy.stringify();
        }
      }
      Root.registerLazyResult = (dependant) => {
        LazyResult = dependant;
      };
      Root.registerProcessor = (dependant) => {
        Processor = dependant;
      };
      root = Root;
      Root.default = Root;
      Container.registerRoot(Root);
      return root;
    }
    var list_1;
    var hasRequiredList;
    function requireList() {
      if (hasRequiredList) return list_1;
      hasRequiredList = 1;
      let list = {
        comma(string) {
          return list.split(string, [","], true);
        },
        space(string) {
          let spaces = [" ", "\n", "	"];
          return list.split(string, spaces);
        },
        split(string, separators, last) {
          if (typeof string !== "string") return [];
          let array = [];
          let current = "";
          let split = false;
          let func = 0;
          let inQuote = false;
          let prevQuote = "";
          let escape = false;
          let inComment = false;
          for (let i = 0; i < string.length; i++) {
            let letter = string[i];
            if (inComment) {
              current += letter;
              if (letter === "*" && string[i + 1] === "/") {
                current += "/";
                i += 1;
                inComment = false;
              }
              continue;
            }
            if (escape) {
              escape = false;
            } else if (letter === "\\") {
              escape = true;
            } else if (inQuote) {
              if (letter === prevQuote) {
                inQuote = false;
              }
            } else if (letter === '"' || letter === "'") {
              inQuote = true;
              prevQuote = letter;
            } else if (letter === "/" && string[i + 1] === "*") {
              current += "/*";
              i += 1;
              inComment = true;
              continue;
            } else if (letter === "(") {
              func += 1;
            } else if (letter === ")") {
              if (func > 0) func -= 1;
            } else if (func === 0) {
              if (separators.includes(letter)) split = true;
            }
            if (split) {
              let value2 = current.trim();
              if (last || value2 !== "") array.push(value2);
              current = "";
              split = false;
            } else {
              current += letter;
            }
          }
          let value = current.trim();
          if (last || value !== "") array.push(value);
          return array;
        }
      };
      list_1 = list;
      list.default = list;
      return list_1;
    }
    var rule;
    var hasRequiredRule;
    function requireRule() {
      if (hasRequiredRule) return rule;
      hasRequiredRule = 1;
      let Container = requireContainer();
      let list = requireList();
      class Rule extends Container {
        get selectors() {
          return list.comma(this.selector);
        }
        set selectors(values) {
          let match = this.selector ? this.selector.match(/,\s*/) : null;
          let sep = match ? match[0] : "," + this.raw("between", "beforeOpen");
          this.selector = values.join(sep);
        }
        constructor(defaults) {
          super(defaults);
          this.type = "rule";
          if (!this.nodes) this.nodes = [];
        }
      }
      rule = Rule;
      Rule.default = Rule;
      Container.registerRule(Rule);
      return rule;
    }
    var fromJSON_1;
    var hasRequiredFromJSON;
    function requireFromJSON() {
      if (hasRequiredFromJSON) return fromJSON_1;
      hasRequiredFromJSON = 1;
      let AtRule = requireAtRule();
      let Comment = requireComment();
      let Declaration = requireDeclaration();
      let Input = requireInput();
      let PreviousMap = requirePreviousMap();
      let Root = requireRoot();
      let Rule = requireRule();
      function hydrateInputs(json, inputs) {
        if (!json.inputs) return inputs;
        return json.inputs.map((input2) => {
          let inputHydrated = { ...input2, __proto__: Input.prototype };
          if (inputHydrated.map) {
            inputHydrated.map = {
              ...inputHydrated.map,
              __proto__: PreviousMap.prototype
            };
          }
          return inputHydrated;
        });
      }
      function constructNode(json, inputs, children) {
        let defaults = { ...json };
        delete defaults.inputs;
        delete defaults.nodes;
        if (defaults.source) {
          let { inputId, ...source } = defaults.source;
          defaults.source = source;
          if (inputId != null) {
            defaults.source.input = inputs[inputId];
          }
        }
        let node2;
        if (defaults.type === "root") {
          node2 = new Root(defaults);
        } else if (defaults.type === "decl") {
          node2 = new Declaration(defaults);
        } else if (defaults.type === "rule") {
          node2 = new Rule(defaults);
        } else if (defaults.type === "comment") {
          node2 = new Comment(defaults);
        } else if (defaults.type === "atrule") {
          node2 = new AtRule(defaults);
        } else {
          throw new Error("Unknown node type: " + json.type);
        }
        if (children) {
          node2.nodes = children;
          for (let child of children) child.parent = node2;
        }
        return node2;
      }
      function fromJSON(json, inputs) {
        if (Array.isArray(json)) return json.map((n) => fromJSON(n));
        let result2;
        let stack = [
          { childIndex: 0, children: [], inputs: hydrateInputs(json, inputs), json }
        ];
        while (stack.length > 0) {
          let frame = stack[stack.length - 1];
          let jsonNodes = frame.json.nodes;
          if (jsonNodes && frame.childIndex < jsonNodes.length) {
            let childJson = jsonNodes[frame.childIndex];
            frame.childIndex += 1;
            stack.push({
              childIndex: 0,
              children: [],
              inputs: hydrateInputs(childJson, frame.inputs),
              json: childJson
            });
            continue;
          }
          stack.pop();
          let node2 = constructNode(
            frame.json,
            frame.inputs,
            jsonNodes ? frame.children : void 0
          );
          if (stack.length > 0) {
            stack[stack.length - 1].children.push(node2);
          } else {
            result2 = node2;
          }
        }
        return result2;
      }
      fromJSON_1 = fromJSON;
      fromJSON.default = fromJSON;
      return fromJSON_1;
    }
    var mapGenerator;
    var hasRequiredMapGenerator;
    function requireMapGenerator() {
      if (hasRequiredMapGenerator) return mapGenerator;
      hasRequiredMapGenerator = 1;
      let { dirname, relative, resolve, sep } = require$$2;
      let { SourceMapConsumer, SourceMapGenerator } = require$$2;
      let { pathToFileURL } = require$$2;
      let Input = requireInput();
      let sourceMapAvailable = Boolean(SourceMapConsumer && SourceMapGenerator);
      let pathAvailable = Boolean(dirname && resolve && relative && sep);
      class MapGenerator {
        constructor(stringify, root2, opts, cssString) {
          this.stringify = stringify;
          this.mapOpts = opts.map || {};
          this.root = root2;
          this.opts = opts;
          this.css = cssString;
          this.originalCSS = cssString;
          this.usesFileUrls = !this.mapOpts.from && this.mapOpts.absolute;
          this.memoizedFileURLs = /* @__PURE__ */ new Map();
          this.memoizedPaths = /* @__PURE__ */ new Map();
          this.memoizedURLs = /* @__PURE__ */ new Map();
        }
        addAnnotation() {
          let content;
          if (this.isInline()) {
            content = "data:application/json;base64," + this.toBase64(this.map.toString());
          } else if (typeof this.mapOpts.annotation === "string") {
            content = this.mapOpts.annotation;
          } else if (typeof this.mapOpts.annotation === "function") {
            content = this.mapOpts.annotation(this.opts.to, this.root);
          } else {
            content = this.outputFile() + ".map";
          }
          let eol = "\n";
          if (this.css.includes("\r\n")) eol = "\r\n";
          this.css += eol + "/*# sourceMappingURL=" + content + " */";
        }
        applyPrevMaps() {
          for (let prev of this.previous()) {
            let from = this.toUrl(this.path(prev.file));
            let root2 = prev.root || dirname(prev.file);
            let map;
            if (this.mapOpts.sourcesContent === false) {
              map = new SourceMapConsumer(prev.text);
              if (map.sourcesContent) {
                map.sourcesContent = null;
              }
            } else {
              map = prev.consumer();
            }
            this.map.applySourceMap(map, from, this.toUrl(this.path(root2)));
          }
        }
        clearAnnotation() {
          if (this.mapOpts.annotation === false) return;
          if (this.root) {
            let node2;
            for (let i = this.root.nodes.length - 1; i >= 0; i--) {
              node2 = this.root.nodes[i];
              if (node2.type !== "comment") continue;
              if (node2.text.startsWith("# sourceMappingURL=")) {
                this.root.removeChild(i);
              }
            }
          } else if (this.css) {
            let annotation = "/*# sourceMappingURL=";
            let css = "";
            let cursor = 0;
            let startIndex;
            while ((startIndex = this.css.indexOf(annotation, cursor)) !== -1) {
              let endIndex = this.css.indexOf("*/", startIndex + annotation.length);
              if (endIndex === -1) break;
              if (endIndex + 2 === this.css.length || /[\t\n\f\r ]/.test(this.css[endIndex + 2])) {
                while (startIndex > cursor && (this.css[startIndex - 1] === "\n" || this.css[startIndex - 1] === "\r")) {
                  startIndex--;
                }
              }
              css += this.css.slice(cursor, startIndex);
              cursor = endIndex + 2;
            }
            if (cursor > 0) this.css = css + this.css.slice(cursor);
          }
        }
        generate() {
          this.clearAnnotation();
          if (pathAvailable && sourceMapAvailable && this.isMap()) {
            return this.generateMap();
          } else {
            let result2 = "";
            this.stringify(this.root, (i) => {
              result2 += i;
            });
            return [result2];
          }
        }
        generateMap() {
          if (this.root) {
            this.generateString();
          } else if (this.previous().length === 1) {
            let prev = this.previous()[0].consumer();
            prev.file = this.outputFile();
            this.map = SourceMapGenerator.fromSourceMap(prev, {
              ignoreInvalidMapping: true
            });
          } else {
            this.map = new SourceMapGenerator({
              file: this.outputFile(),
              ignoreInvalidMapping: true
            });
            this.map.addMapping({
              generated: { column: 0, line: 1 },
              original: { column: 0, line: 1 },
              source: this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>"
            });
          }
          if (this.isSourcesContent()) this.setSourcesContent();
          if (this.root && this.previous().length > 0) this.applyPrevMaps();
          if (this.isAnnotation()) this.addAnnotation();
          if (this.isInline()) {
            return [this.css];
          } else {
            return [this.css, this.map];
          }
        }
        generateString() {
          this.css = "";
          this.map = new SourceMapGenerator({
            file: this.outputFile(),
            ignoreInvalidMapping: true
          });
          let line = 1;
          let column = 1;
          let noSource = "<no source>";
          let mapping = {
            generated: { column: 0, line: 0 },
            original: { column: 0, line: 0 },
            source: ""
          };
          let last, lines;
          this.stringify(this.root, (str, node2, type) => {
            this.css += str;
            if (node2 && type !== "end") {
              mapping.generated.line = line;
              mapping.generated.column = column - 1;
              if (node2.source && node2.source.start) {
                mapping.source = this.sourcePath(node2);
                mapping.original.line = node2.source.start.line;
                mapping.original.column = node2.source.start.column - 1;
                this.map.addMapping(mapping);
              } else {
                mapping.source = noSource;
                mapping.original.line = 1;
                mapping.original.column = 0;
                this.map.addMapping(mapping);
              }
            }
            lines = str.match(/\n/g);
            if (lines) {
              line += lines.length;
              last = str.lastIndexOf("\n");
              column = str.length - last;
            } else {
              column += str.length;
            }
            if (node2 && type !== "start") {
              let p = node2.parent || { raws: {} };
              let childless = node2.type === "decl" || node2.type === "atrule" && !node2.nodes;
              if (!childless || node2 !== p.last || p.raws.semicolon) {
                if (node2.source && node2.source.end) {
                  mapping.source = this.sourcePath(node2);
                  mapping.original.line = node2.source.end.line;
                  mapping.original.column = node2.source.end.column - 1;
                  mapping.generated.line = line;
                  mapping.generated.column = column - 2;
                  this.map.addMapping(mapping);
                } else {
                  mapping.source = noSource;
                  mapping.original.line = 1;
                  mapping.original.column = 0;
                  mapping.generated.line = line;
                  mapping.generated.column = column - 1;
                  this.map.addMapping(mapping);
                }
              }
            }
          });
        }
        isAnnotation() {
          if (this.isInline()) {
            return true;
          }
          if (typeof this.mapOpts.annotation !== "undefined") {
            return this.mapOpts.annotation;
          }
          if (this.previous().length) {
            return this.previous().some((i) => i.annotation);
          }
          return true;
        }
        isInline() {
          if (typeof this.mapOpts.inline !== "undefined") {
            return this.mapOpts.inline;
          }
          let annotation = this.mapOpts.annotation;
          if (typeof annotation !== "undefined" && annotation !== true) {
            return false;
          }
          if (this.previous().length) {
            return this.previous().some((i) => i.inline);
          }
          return true;
        }
        isMap() {
          if (typeof this.opts.map !== "undefined") {
            return !!this.opts.map;
          }
          return this.previous().length > 0;
        }
        isSourcesContent() {
          if (typeof this.mapOpts.sourcesContent !== "undefined") {
            return this.mapOpts.sourcesContent;
          }
          if (this.previous().length) {
            return this.previous().some((i) => i.withContent());
          }
          return true;
        }
        outputFile() {
          if (this.opts.to) {
            return this.path(this.opts.to);
          } else if (this.opts.from) {
            return this.path(this.opts.from);
          } else {
            return "to.css";
          }
        }
        path(file) {
          if (this.mapOpts.absolute) return file;
          if (file.charCodeAt(0) === 60) return file;
          if (/^\w+:\/\//.test(file)) return file;
          let cached = this.memoizedPaths.get(file);
          if (cached) return cached;
          let from = this.opts.to ? dirname(this.opts.to) : ".";
          if (typeof this.mapOpts.annotation === "string") {
            from = dirname(resolve(from, this.mapOpts.annotation));
          }
          let path = relative(from, file);
          this.memoizedPaths.set(file, path);
          return path;
        }
        previous() {
          if (!this.previousMaps) {
            this.previousMaps = [];
            if (this.root) {
              this.root.walk((node2) => {
                if (node2.source && node2.source.input.map) {
                  let map = node2.source.input.map;
                  if (!this.previousMaps.includes(map)) {
                    this.previousMaps.push(map);
                  }
                }
              });
            } else {
              let input2 = new Input(this.originalCSS, this.opts);
              if (input2.map) this.previousMaps.push(input2.map);
            }
          }
          return this.previousMaps;
        }
        setSourcesContent() {
          let already = {};
          if (this.root) {
            this.root.walk((node2) => {
              if (node2.source) {
                let from = node2.source.input.from;
                if (from && !already[from]) {
                  already[from] = true;
                  let fromUrl = this.usesFileUrls ? this.toFileUrl(from) : this.toUrl(this.path(from));
                  this.map.setSourceContent(fromUrl, node2.source.input.css);
                }
              }
            });
          } else if (this.css) {
            let from = this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>";
            this.map.setSourceContent(from, this.css);
          }
        }
        sourcePath(node2) {
          if (this.mapOpts.from) {
            return this.toUrl(this.mapOpts.from);
          } else if (this.usesFileUrls) {
            return this.toFileUrl(node2.source.input.from);
          } else {
            return this.toUrl(this.path(node2.source.input.from));
          }
        }
        toBase64(str) {
          if (Buffer) {
            return Buffer.from(str).toString("base64");
          } else {
            return window.btoa(unescape(encodeURIComponent(str)));
          }
        }
        toFileUrl(path) {
          let cached = this.memoizedFileURLs.get(path);
          if (cached) return cached;
          if (pathToFileURL) {
            let fileURL = pathToFileURL(path).toString();
            this.memoizedFileURLs.set(path, fileURL);
            return fileURL;
          } else {
            throw new Error(
              "`map.absolute` option is not available in this PostCSS build"
            );
          }
        }
        toUrl(path) {
          let cached = this.memoizedURLs.get(path);
          if (cached) return cached;
          if (sep === "\\") {
            path = path.replace(/\\/g, "/");
          }
          let url = encodeURI(path).replace(/[#?]/g, encodeURIComponent);
          this.memoizedURLs.set(path, url);
          return url;
        }
      }
      mapGenerator = MapGenerator;
      return mapGenerator;
    }
    var tokenize;
    var hasRequiredTokenize;
    function requireTokenize() {
      if (hasRequiredTokenize) return tokenize;
      hasRequiredTokenize = 1;
      const SINGLE_QUOTE = "'".charCodeAt(0);
      const DOUBLE_QUOTE = '"'.charCodeAt(0);
      const BACKSLASH = "\\".charCodeAt(0);
      const SLASH = "/".charCodeAt(0);
      const NEWLINE = "\n".charCodeAt(0);
      const SPACE = " ".charCodeAt(0);
      const FEED = "\f".charCodeAt(0);
      const TAB = "	".charCodeAt(0);
      const CR = "\r".charCodeAt(0);
      const OPEN_SQUARE = "[".charCodeAt(0);
      const CLOSE_SQUARE = "]".charCodeAt(0);
      const OPEN_PARENTHESES = "(".charCodeAt(0);
      const CLOSE_PARENTHESES = ")".charCodeAt(0);
      const OPEN_CURLY = "{".charCodeAt(0);
      const CLOSE_CURLY = "}".charCodeAt(0);
      const SEMICOLON = ";".charCodeAt(0);
      const ASTERISK = "*".charCodeAt(0);
      const COLON = ":".charCodeAt(0);
      const AT = "@".charCodeAt(0);
      const RE_AT_END = /[\t\n\f\r "#'()/;[\\\]{}]/g;
      const RE_WORD_END = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g;
      const RE_BAD_BRACKET = /.[\r\n"'(/\\]/;
      const RE_HEX_ESCAPE = /[\da-f]/i;
      const RE_URL_NAME = /(^|[\t\n\f\r "'(),/:;[\]{}])url$/i;
      const RE_QUOTED = /[\t\n\f\r ]*["']/y;
      tokenize = function tokenizer(input2, options = {}) {
        let css = input2.css.valueOf();
        let ignore = options.ignoreErrors;
        let code, content, escape, next, quote;
        let currentToken, escaped, escapePos;
        let length = css.length;
        let pos = 0;
        let returned = [];
        let lastBadParen = -1;
        function position() {
          return pos;
        }
        function unclosed(what) {
          throw input2.error("Unclosed " + what, pos);
        }
        function endOfFile() {
          return returned.length === 0 && pos >= length;
        }
        function nextToken(opts) {
          if (returned.length) return returned.pop();
          if (pos >= length) return;
          let ignoreUnclosed = opts ? opts.ignoreUnclosed : false;
          code = css.charCodeAt(pos);
          switch (code) {
            case NEWLINE:
            case SPACE:
            case TAB:
            case CR:
            case FEED: {
              next = pos;
              do {
                next += 1;
                code = css.charCodeAt(next);
              } while (code === SPACE || code === NEWLINE || code === TAB || code === CR || code === FEED);
              currentToken = ["space", css.slice(pos, next)];
              pos = next - 1;
              break;
            }
            case OPEN_SQUARE:
            case CLOSE_SQUARE:
            case OPEN_CURLY:
            case CLOSE_CURLY:
            case COLON:
            case SEMICOLON:
            case CLOSE_PARENTHESES: {
              let controlChar = String.fromCharCode(code);
              currentToken = [controlChar, controlChar, pos];
              break;
            }
            case OPEN_PARENTHESES: {
              RE_QUOTED.lastIndex = pos + 1;
              if (RE_URL_NAME.test(css.substring(pos - 4, pos)) && !RE_QUOTED.test(css)) {
                next = pos;
                do {
                  escaped = false;
                  next = css.indexOf(")", next + 1);
                  if (next === -1) {
                    if (ignore || ignoreUnclosed) {
                      next = pos;
                      break;
                    } else {
                      unclosed("bracket");
                    }
                  }
                  escapePos = next;
                  while (css.charCodeAt(escapePos - 1) === BACKSLASH) {
                    escapePos -= 1;
                    escaped = !escaped;
                  }
                } while (escaped);
                currentToken = ["brackets", css.slice(pos, next + 1), pos, next];
                pos = next;
              } else if (pos <= lastBadParen) {
                currentToken = ["(", "(", pos];
              } else {
                next = css.indexOf(")", pos + 1);
                content = css.slice(pos, next + 1);
                if (next === -1 || RE_BAD_BRACKET.test(content)) {
                  lastBadParen = next === -1 ? length : next;
                  currentToken = ["(", "(", pos];
                } else {
                  currentToken = ["brackets", content, pos, next];
                  pos = next;
                }
              }
              break;
            }
            case SINGLE_QUOTE:
            case DOUBLE_QUOTE: {
              quote = code === SINGLE_QUOTE ? "'" : '"';
              next = pos;
              do {
                escaped = false;
                next = css.indexOf(quote, next + 1);
                if (next === -1) {
                  if (ignore || ignoreUnclosed) {
                    next = pos + 1;
                    break;
                  } else {
                    unclosed("string");
                  }
                }
                escapePos = next;
                while (css.charCodeAt(escapePos - 1) === BACKSLASH) {
                  escapePos -= 1;
                  escaped = !escaped;
                }
              } while (escaped);
              currentToken = ["string", css.slice(pos, next + 1), pos, next];
              pos = next;
              break;
            }
            case AT: {
              RE_AT_END.lastIndex = pos + 1;
              RE_AT_END.test(css);
              if (RE_AT_END.lastIndex === 0) {
                next = css.length - 1;
              } else {
                next = RE_AT_END.lastIndex - 2;
              }
              currentToken = ["at-word", css.slice(pos, next + 1), pos, next];
              pos = next;
              break;
            }
            case BACKSLASH: {
              next = pos;
              escape = true;
              while (css.charCodeAt(next + 1) === BACKSLASH) {
                next += 1;
                escape = !escape;
              }
              code = css.charCodeAt(next + 1);
              if (escape && code !== SLASH && code !== SPACE && code !== NEWLINE && code !== TAB && code !== CR && code !== FEED) {
                next += 1;
                if (RE_HEX_ESCAPE.test(css.charAt(next))) {
                  while (RE_HEX_ESCAPE.test(css.charAt(next + 1))) {
                    next += 1;
                  }
                  if (css.charCodeAt(next + 1) === SPACE) {
                    next += 1;
                  }
                }
              }
              currentToken = ["word", css.slice(pos, next + 1), pos, next];
              pos = next;
              break;
            }
            default: {
              if (code === SLASH && css.charCodeAt(pos + 1) === ASTERISK) {
                next = css.indexOf("*/", pos + 2) + 1;
                if (next === 0) {
                  if (ignore || ignoreUnclosed) {
                    next = css.length;
                  } else {
                    unclosed("comment");
                  }
                }
                currentToken = ["comment", css.slice(pos, next + 1), pos, next];
                pos = next;
              } else {
                RE_WORD_END.lastIndex = pos + 1;
                RE_WORD_END.test(css);
                if (RE_WORD_END.lastIndex === 0) {
                  next = css.length - 1;
                } else {
                  next = RE_WORD_END.lastIndex - 2;
                }
                currentToken = ["word", css.slice(pos, next + 1), pos, next];
                pos = next;
              }
              break;
            }
          }
          pos++;
          return currentToken;
        }
        function back(token) {
          returned.push(token);
        }
        return {
          back,
          endOfFile,
          nextToken,
          position
        };
      };
      return tokenize;
    }
    var parser;
    var hasRequiredParser;
    function requireParser() {
      if (hasRequiredParser) return parser;
      hasRequiredParser = 1;
      let AtRule = requireAtRule();
      let Comment = requireComment();
      let Declaration = requireDeclaration();
      let Root = requireRoot();
      let Rule = requireRule();
      let tokenizer = requireTokenize();
      const SAFE_COMMENT_NEIGHBOR = {
        empty: true,
        space: true
      };
      function findLastWithPosition(tokens) {
        for (let i = tokens.length - 1; i >= 0; i--) {
          let token = tokens[i];
          let pos = token[3] || token[2];
          if (pos) return pos;
        }
      }
      function tokensToString(tokens, from, to) {
        let result2 = "";
        for (let i = from; i < to; i++) result2 += tokens[i][1];
        return result2;
      }
      class Parser {
        constructor(input2) {
          this.input = input2;
          this.root = new Root();
          this.current = this.root;
          this.spaces = "";
          this.semicolon = false;
          this.createTokenizer();
          this.root.source = { input: input2, start: { column: 1, line: 1, offset: 0 } };
        }
        atrule(token) {
          let node2 = new AtRule();
          node2.name = token[1].slice(1);
          if (node2.name === "") {
            this.unnamedAtrule(node2, token);
          }
          this.init(node2, token[2]);
          let type;
          let prev;
          let shift;
          let last = false;
          let open = false;
          let params = [];
          let brackets = [];
          while (!this.tokenizer.endOfFile()) {
            token = this.tokenizer.nextToken();
            type = token[0];
            if (type === "(" || type === "[") {
              brackets.push(type === "(" ? ")" : "]");
            } else if (type === "{" && brackets.length > 0) {
              brackets.push("}");
            } else if (type === brackets[brackets.length - 1]) {
              brackets.pop();
            }
            if (brackets.length === 0) {
              if (type === ";") {
                node2.source.end = this.getPosition(token[2]);
                node2.source.end.offset++;
                this.semicolon = true;
                break;
              } else if (type === "{") {
                open = true;
                break;
              } else if (type === "}") {
                if (params.length > 0) {
                  shift = params.length - 1;
                  prev = params[shift];
                  while (prev && prev[0] === "space") {
                    prev = params[--shift];
                  }
                  if (prev) {
                    node2.source.end = this.getPosition(prev[3] || prev[2]);
                    node2.source.end.offset++;
                  }
                }
                this.end(token);
                break;
              } else {
                params.push(token);
              }
            } else {
              params.push(token);
            }
            if (this.tokenizer.endOfFile()) {
              last = true;
              break;
            }
          }
          node2.raws.between = this.spacesAndCommentsFromEnd(params);
          if (params.length) {
            node2.raws.afterName = this.spacesAndCommentsFromStart(params);
            this.raw(node2, "params", params);
            if (last) {
              token = params[params.length - 1];
              node2.source.end = this.getPosition(token[3] || token[2]);
              node2.source.end.offset++;
              this.spaces = node2.raws.between;
              node2.raws.between = "";
            }
          } else {
            node2.raws.afterName = "";
            node2.params = "";
          }
          if (open) {
            node2.nodes = [];
            this.current = node2;
          }
        }
        checkMissedSemicolon(tokens) {
          let colon = this.colon(tokens);
          if (colon === false) return;
          let founded = 0;
          let token;
          for (let j = colon - 1; j >= 0; j--) {
            token = tokens[j];
            if (token[0] !== "space") {
              founded += 1;
              if (founded === 2) break;
            }
          }
          throw this.input.error(
            "Missed semicolon",
            token[0] === "word" ? token[3] + 1 : token[2]
          );
        }
        colon(tokens) {
          let brackets = 0;
          let prev, token, type;
          for (let [i, element] of tokens.entries()) {
            token = element;
            type = token[0];
            if (type === "(") {
              brackets += 1;
            }
            if (type === ")") {
              brackets -= 1;
            }
            if (brackets === 0 && type === ":") {
              if (!prev) {
                this.doubleColon(token);
              } else if (prev[0] === "word" && prev[1] === "progid") {
                continue;
              } else {
                return i;
              }
            }
            prev = token;
          }
          return false;
        }
        comment(token) {
          let node2 = new Comment();
          this.init(node2, token[2]);
          node2.source.end = this.getPosition(token[3] || token[2]);
          node2.source.end.offset++;
          let text = token[1].slice(2, -2);
          if (!text.trim()) {
            node2.text = "";
            node2.raws.left = text;
            node2.raws.right = "";
          } else {
            let match = text.match(/^(\s*)([^]*\S)(\s*)$/);
            node2.text = match[2];
            node2.raws.left = match[1];
            node2.raws.right = match[3];
          }
        }
        createTokenizer() {
          this.tokenizer = tokenizer(this.input);
        }
        decl(tokens, customProperty) {
          let node2 = new Declaration();
          this.init(node2, tokens[0][2]);
          let last = tokens[tokens.length - 1];
          if (last[0] === ";") {
            this.semicolon = true;
            tokens.pop();
          }
          node2.source.end = this.getPosition(
            last[3] || last[2] || findLastWithPosition(tokens)
          );
          node2.source.end.offset++;
          let start = 0;
          while (tokens[start][0] !== "word") {
            if (start === tokens.length - 1) this.unknownWord([tokens[start]]);
            start++;
          }
          node2.raws.before += tokensToString(tokens, 0, start);
          node2.source.start = this.getPosition(tokens[start][2]);
          let propStart = start;
          while (start < tokens.length) {
            let type = tokens[start][0];
            if (type === ":" || type === "space" || type === "comment") {
              break;
            }
            start++;
          }
          node2.prop = tokensToString(tokens, propStart, start);
          let betweenStart = start;
          let token;
          while (start < tokens.length) {
            token = tokens[start];
            start++;
            if (token[0] === ":") break;
            if (token[0] === "word" && /\w/.test(token[1])) {
              this.unknownWord([token]);
            }
          }
          node2.raws.between = tokensToString(tokens, betweenStart, start);
          if (node2.prop[0] === "_" || node2.prop[0] === "*") {
            node2.raws.before += node2.prop[0];
            node2.prop = node2.prop.slice(1);
          }
          let firstSpacesStart = start;
          while (start < tokens.length) {
            let next = tokens[start][0];
            if (next !== "space" && next !== "comment") break;
            start++;
          }
          let firstSpaces = tokens.slice(firstSpacesStart, start);
          tokens = tokens.slice(start);
          this.precheckMissedSemicolon(tokens);
          for (let i = tokens.length - 1; i >= 0; i--) {
            token = tokens[i];
            if (token[1].toLowerCase() === "!important") {
              node2.important = true;
              let string = this.stringFrom(tokens, i);
              string = this.spacesFromEnd(tokens) + string;
              if (string !== " !important") node2.raws.important = string;
              break;
            } else if (token[1].toLowerCase() === "important") {
              let cache = tokens.slice(0);
              let str = "";
              for (let j = i; j > 0; j--) {
                let type = cache[j][0];
                if (str.trim().startsWith("!") && type !== "space") {
                  break;
                }
                str = cache.pop()[1] + str;
              }
              if (str.trim().startsWith("!")) {
                node2.important = true;
                node2.raws.important = str;
                tokens = cache;
              }
            }
            if (token[0] !== "space" && token[0] !== "comment") {
              break;
            }
          }
          let hasWord = tokens.some((i) => i[0] !== "space" && i[0] !== "comment");
          if (hasWord) {
            node2.raws.between += firstSpaces.map((i) => i[1]).join("");
            firstSpaces = [];
          }
          this.raw(node2, "value", firstSpaces.concat(tokens), customProperty);
          if (node2.value.includes(":") && !customProperty) {
            this.checkMissedSemicolon(tokens);
          }
        }
        doubleColon(token) {
          throw this.input.error(
            "Double colon",
            { offset: token[2] },
            { offset: token[2] + token[1].length }
          );
        }
        emptyRule(token) {
          let node2 = new Rule();
          this.init(node2, token[2]);
          node2.selector = "";
          node2.raws.between = "";
          this.current = node2;
        }
        end(token) {
          if (this.current.nodes && this.current.nodes.length) {
            this.current.raws.semicolon = this.semicolon;
          }
          this.semicolon = false;
          this.current.raws.after = (this.current.raws.after || "") + this.spaces;
          this.spaces = "";
          if (this.current.parent) {
            this.current.source.end = this.getPosition(token[2]);
            this.current.source.end.offset++;
            this.current = this.current.parent;
          } else {
            this.unexpectedClose(token);
          }
        }
        endFile() {
          if (this.current.parent) this.unclosedBlock();
          if (this.current.nodes && this.current.nodes.length) {
            this.current.raws.semicolon = this.semicolon;
          }
          this.current.raws.after = (this.current.raws.after || "") + this.spaces;
          this.root.source.end = this.getPosition(this.tokenizer.position());
        }
        freeSemicolon(token) {
          this.spaces += token[1];
          if (this.current.nodes) {
            let prev = this.current.nodes[this.current.nodes.length - 1];
            if (prev && prev.type === "rule" && !prev.raws.ownSemicolon) {
              prev.raws.ownSemicolon = this.spaces;
              this.spaces = "";
              prev.source.end = this.getPosition(token[2]);
              prev.source.end.offset++;
            }
          }
        }
        // Helpers
        getPosition(offset) {
          let pos = this.input.fromOffset(offset);
          return {
            column: pos.col,
            line: pos.line,
            offset
          };
        }
        init(node2, offset) {
          this.current.push(node2);
          node2.source = {
            input: this.input,
            start: this.getPosition(offset)
          };
          node2.raws.before = this.spaces;
          this.spaces = "";
          if (node2.type !== "comment") this.semicolon = false;
        }
        other(start) {
          let end = false;
          let type = null;
          let colon = false;
          let bracket = null;
          let brackets = [];
          let customProperty = start[1].startsWith("--");
          let tokens = [];
          let token = start;
          while (token) {
            type = token[0];
            tokens.push(token);
            if (type === "(" || type === "[") {
              if (!bracket) bracket = token;
              brackets.push(type === "(" ? ")" : "]");
            } else if (customProperty && colon && type === "{") {
              if (!bracket) bracket = token;
              brackets.push("}");
            } else if (brackets.length === 0) {
              if (type === ";") {
                if (colon) {
                  this.decl(tokens, customProperty);
                  return;
                } else {
                  break;
                }
              } else if (type === "{") {
                this.rule(tokens);
                return;
              } else if (type === "}") {
                this.tokenizer.back(tokens.pop());
                end = true;
                break;
              } else if (type === ":") {
                colon = true;
              }
            } else if (type === brackets[brackets.length - 1]) {
              brackets.pop();
              if (brackets.length === 0) bracket = null;
            }
            token = this.tokenizer.nextToken();
          }
          if (this.tokenizer.endOfFile()) end = true;
          if (brackets.length > 0) this.unclosedBracket(bracket);
          if (end && colon) {
            if (!customProperty) {
              while (tokens.length) {
                token = tokens[tokens.length - 1][0];
                if (token !== "space" && token !== "comment") break;
                this.tokenizer.back(tokens.pop());
              }
            }
            this.decl(tokens, customProperty);
          } else {
            this.unknownWord(tokens);
          }
        }
        parse() {
          let token;
          while (!this.tokenizer.endOfFile()) {
            token = this.tokenizer.nextToken();
            switch (token[0]) {
              case "space":
                this.spaces += token[1];
                break;
              case ";":
                this.freeSemicolon(token);
                break;
              case "}":
                this.end(token);
                break;
              case "comment":
                this.comment(token);
                break;
              case "at-word":
                this.atrule(token);
                break;
              case "{":
                this.emptyRule(token);
                break;
              default:
                this.other(token);
                break;
            }
          }
          this.endFile();
        }
        precheckMissedSemicolon() {
        }
        raw(node2, prop, tokens, customProperty) {
          let token, type;
          let length = tokens.length;
          let value = "";
          let last = "";
          let clean = true;
          let next, prev;
          for (let i = 0; i < length; i += 1) {
            token = tokens[i];
            type = token[0];
            if (type === "space" && i === length - 1 && !customProperty) {
              clean = false;
            } else if (type === "comment") {
              prev = tokens[i - 1] ? tokens[i - 1][0] : "empty";
              next = tokens[i + 1] ? tokens[i + 1][0] : "empty";
              if (!SAFE_COMMENT_NEIGHBOR[prev] && !SAFE_COMMENT_NEIGHBOR[next]) {
                if (last === ",") {
                  clean = false;
                } else {
                  value += token[1];
                  last = token[1].slice(-1);
                }
              } else {
                clean = false;
              }
            } else {
              value += token[1];
              last = token[1].slice(-1);
            }
          }
          if (!clean) {
            let raw = tokens.reduce((all, i) => all + i[1], "");
            node2.raws[prop] = { raw, value };
          }
          node2[prop] = value;
        }
        rule(tokens) {
          tokens.pop();
          let node2 = new Rule();
          this.init(node2, tokens[0][2]);
          node2.raws.between = this.spacesAndCommentsFromEnd(tokens);
          this.raw(node2, "selector", tokens);
          this.current = node2;
        }
        spacesAndCommentsFromEnd(tokens) {
          let lastTokenType;
          let spaces = "";
          while (tokens.length) {
            lastTokenType = tokens[tokens.length - 1][0];
            if (lastTokenType !== "space" && lastTokenType !== "comment") break;
            spaces = tokens.pop()[1] + spaces;
          }
          return spaces;
        }
        // Errors
        spacesAndCommentsFromStart(tokens) {
          let next;
          let spaces = "";
          while (tokens.length) {
            next = tokens[0][0];
            if (next !== "space" && next !== "comment") break;
            spaces += tokens.shift()[1];
          }
          return spaces;
        }
        spacesFromEnd(tokens) {
          let lastTokenType;
          let spaces = "";
          while (tokens.length) {
            lastTokenType = tokens[tokens.length - 1][0];
            if (lastTokenType !== "space") break;
            spaces = tokens.pop()[1] + spaces;
          }
          return spaces;
        }
        stringFrom(tokens, from) {
          let result2 = "";
          for (let i = from; i < tokens.length; i++) {
            result2 += tokens[i][1];
          }
          tokens.splice(from, tokens.length - from);
          return result2;
        }
        unclosedBlock() {
          let pos = this.current.source.start;
          throw this.input.error("Unclosed block", pos.line, pos.column);
        }
        unclosedBracket(bracket) {
          throw this.input.error(
            "Unclosed bracket",
            { offset: bracket[2] },
            { offset: bracket[2] + 1 }
          );
        }
        unexpectedClose(token) {
          throw this.input.error(
            "Unexpected }",
            { offset: token[2] },
            { offset: token[2] + 1 }
          );
        }
        unknownWord(tokens) {
          throw this.input.error(
            "Unknown word " + tokens[0][1],
            { offset: tokens[0][2] },
            { offset: tokens[0][2] + tokens[0][1].length }
          );
        }
        unnamedAtrule(node2, token) {
          throw this.input.error(
            "At-rule without name",
            { offset: token[2] },
            { offset: token[2] + token[1].length }
          );
        }
      }
      parser = Parser;
      return parser;
    }
    var parse_1;
    var hasRequiredParse;
    function requireParse() {
      if (hasRequiredParse) return parse_1;
      hasRequiredParse = 1;
      let Container = requireContainer();
      let Input = requireInput();
      let Parser = requireParser();
      function parse(css, opts) {
        let input2 = new Input(css, opts);
        let parser2 = new Parser(input2);
        try {
          parser2.parse();
        } catch (e) {
          if (true) {
            if (e.name === "CssSyntaxError" && opts && opts.from) {
              if (/\.scss$/i.test(opts.from)) {
                e.message += "\nYou tried to parse SCSS with the standard CSS parser; try again with the postcss-scss parser";
              } else if (/\.sass/i.test(opts.from)) {
                e.message += "\nYou tried to parse Sass with the standard CSS parser; try again with the postcss-sass parser";
              } else if (/\.less$/i.test(opts.from)) {
                e.message += "\nYou tried to parse Less with the standard CSS parser; try again with the postcss-less parser";
              }
            }
          }
          throw e;
        }
        return parser2.root;
      }
      parse_1 = parse;
      parse.default = parse;
      Container.registerParse(parse);
      return parse_1;
    }
    var warning;
    var hasRequiredWarning;
    function requireWarning() {
      if (hasRequiredWarning) return warning;
      hasRequiredWarning = 1;
      let Container = requireContainer();
      let { my } = requireSymbols();
      class Warning {
        constructor(text, opts = {}) {
          this.type = "warning";
          this.text = text;
          if (opts.node && opts.node.source) {
            if (!opts.node[my]) {
              Container.rebuild(opts.node);
            }
            let range = opts.node.rangeBy(opts);
            this.line = range.start.line;
            this.column = range.start.column;
            this.endLine = range.end.line;
            this.endColumn = range.end.column;
          }
          for (let opt in opts) this[opt] = opts[opt];
        }
        toString() {
          if (this.node) {
            return this.node.error(this.text, {
              index: this.index,
              plugin: this.plugin,
              start: this.start,
              word: this.word
            }).message;
          }
          if (this.plugin) {
            return this.plugin + ": " + this.text;
          }
          return this.text;
        }
      }
      warning = Warning;
      Warning.default = Warning;
      return warning;
    }
    var result;
    var hasRequiredResult;
    function requireResult() {
      if (hasRequiredResult) return result;
      hasRequiredResult = 1;
      let Warning = requireWarning();
      class Result {
        get content() {
          return this.css;
        }
        constructor(processor2, root2, opts) {
          this.processor = processor2;
          this.messages = [];
          this.root = root2;
          this.opts = opts;
          this.css = "";
          this.map = void 0;
        }
        toString() {
          return this.css;
        }
        warn(text, opts = {}) {
          if (!opts.plugin) {
            if (this.lastPlugin && this.lastPlugin.postcssPlugin) {
              opts.plugin = this.lastPlugin.postcssPlugin;
            }
          }
          let warning2 = new Warning(text, opts);
          this.messages.push(warning2);
          return warning2;
        }
        warnings() {
          return this.messages.filter((i) => i.type === "warning");
        }
      }
      result = Result;
      Result.default = Result;
      return result;
    }
    var warnOnce;
    var hasRequiredWarnOnce;
    function requireWarnOnce() {
      if (hasRequiredWarnOnce) return warnOnce;
      hasRequiredWarnOnce = 1;
      let printed = {};
      warnOnce = function warnOnce2(message) {
        if (printed[message]) return;
        printed[message] = true;
        if (typeof console !== "undefined" && console.warn) {
          console.warn(message);
        }
      };
      return warnOnce;
    }
    var lazyResult;
    var hasRequiredLazyResult;
    function requireLazyResult() {
      if (hasRequiredLazyResult) return lazyResult;
      hasRequiredLazyResult = 1;
      let Container = requireContainer();
      let Document = requireDocument();
      let MapGenerator = requireMapGenerator();
      let parse = requireParse();
      let Result = requireResult();
      let Root = requireRoot();
      let stringify = requireStringify();
      let { isClean, my } = requireSymbols();
      let warnOnce2 = requireWarnOnce();
      const TYPE_TO_CLASS_NAME = {
        atrule: "AtRule",
        comment: "Comment",
        decl: "Declaration",
        document: "Document",
        root: "Root",
        rule: "Rule"
      };
      const PLUGIN_PROPS = {
        AtRule: true,
        AtRuleExit: true,
        Comment: true,
        CommentExit: true,
        Declaration: true,
        DeclarationExit: true,
        Document: true,
        DocumentExit: true,
        Once: true,
        OnceExit: true,
        postcssPlugin: true,
        prepare: true,
        Root: true,
        RootExit: true,
        Rule: true,
        RuleExit: true
      };
      const NOT_VISITORS = {
        Once: true,
        postcssPlugin: true,
        prepare: true
      };
      const CHILDREN = 0;
      function isPromise(obj) {
        return typeof obj === "object" && typeof obj.then === "function";
      }
      function getEvents(node2) {
        let key = false;
        let type = TYPE_TO_CLASS_NAME[node2.type];
        if (node2.type === "decl") {
          key = node2.prop.toLowerCase();
        } else if (node2.type === "atrule") {
          key = node2.name.toLowerCase();
        }
        if (key && node2.append) {
          return [
            type,
            type + "-" + key,
            CHILDREN,
            type + "Exit",
            type + "Exit-" + key
          ];
        } else if (key) {
          return [type, type + "-" + key, type + "Exit", type + "Exit-" + key];
        } else if (node2.append) {
          return [type, CHILDREN, type + "Exit"];
        } else {
          return [type, type + "Exit"];
        }
      }
      function toStack(node2) {
        let events;
        if (node2.type === "document") {
          events = ["Document", CHILDREN, "DocumentExit"];
        } else if (node2.type === "root") {
          events = ["Root", CHILDREN, "RootExit"];
        } else {
          events = getEvents(node2);
        }
        return {
          eventIndex: 0,
          events,
          iterator: 0,
          node: node2,
          visitorIndex: 0,
          visitors: []
        };
      }
      function cleanMarks(node2) {
        let stack = [node2];
        while (stack.length > 0) {
          let next = stack.pop();
          next[isClean] = false;
          if (next.nodes) {
            for (let i of next.nodes) stack.push(i);
          }
        }
        return node2;
      }
      let postcss2 = {};
      class LazyResult {
        get content() {
          return this.stringify().content;
        }
        get css() {
          return this.stringify().css;
        }
        get map() {
          return this.stringify().map;
        }
        get messages() {
          return this.sync().messages;
        }
        get opts() {
          return this.result.opts;
        }
        get processor() {
          return this.result.processor;
        }
        get root() {
          return this.sync().root;
        }
        get [Symbol.toStringTag]() {
          return "LazyResult";
        }
        constructor(processor2, css, opts) {
          this.stringified = false;
          this.processed = false;
          let root2;
          if (typeof css === "object" && css !== null && (css.type === "root" || css.type === "document")) {
            root2 = cleanMarks(css);
          } else if (css instanceof LazyResult || css instanceof Result) {
            root2 = cleanMarks(css.root);
            if (css.map) {
              if (typeof opts.map === "undefined") opts.map = {};
              if (!opts.map.inline) opts.map.inline = false;
              opts.map.prev = css.map;
            }
          } else {
            let parser2 = parse;
            if (opts.syntax) parser2 = opts.syntax.parse;
            if (opts.parser) parser2 = opts.parser;
            if (parser2.parse) parser2 = parser2.parse;
            try {
              root2 = parser2(css, opts);
            } catch (error) {
              this.processed = true;
              this.error = error;
            }
            if (root2 && !root2[my]) {
              Container.rebuild(root2);
            }
          }
          this.result = new Result(processor2, root2, opts);
          this.helpers = { ...postcss2, postcss: postcss2, result: this.result };
          this.plugins = this.processor.plugins.map((plugin) => {
            if (typeof plugin === "object" && plugin.prepare) {
              return { ...plugin, ...plugin.prepare(this.result) };
            } else {
              return plugin;
            }
          });
        }
        async() {
          if (this.error) return Promise.reject(this.error);
          if (this.processed) return Promise.resolve(this.result);
          if (!this.processing) {
            this.processing = this.runAsync();
          }
          return this.processing;
        }
        catch(onRejected) {
          return this.async().catch(onRejected);
        }
        finally(onFinally) {
          return this.async().finally(onFinally);
        }
        getAsyncError() {
          throw new Error("Use process(css).then(cb) to work with async plugins");
        }
        handleError(error, node2) {
          let plugin = this.result.lastPlugin;
          try {
            if (node2) node2.addToError(error);
            this.error = error;
            if (error.name === "CssSyntaxError" && !error.plugin) {
              error.plugin = plugin.postcssPlugin;
              error.setMessage();
            } else if (plugin.postcssVersion) {
              if (true) {
                let pluginName = plugin.postcssPlugin;
                let pluginVer = plugin.postcssVersion;
                let runtimeVer = this.result.processor.version;
                let a = pluginVer.split(".");
                let b = runtimeVer.split(".");
                if (a[0] !== b[0] || parseInt(a[1]) > parseInt(b[1])) {
                  console.error(
                    "Unknown error from PostCSS plugin. Your current PostCSS version is " + runtimeVer + ", but " + pluginName + " uses " + pluginVer + ". Perhaps this is the source of the error below."
                  );
                }
              }
            }
          } catch (err) {
            if (console && console.error) console.error(err);
          }
          return error;
        }
        prepareVisitors() {
          this.listeners = {};
          let add = (plugin, type, cb) => {
            if (!this.listeners[type]) this.listeners[type] = [];
            this.listeners[type].push([plugin, cb]);
          };
          for (let plugin of this.plugins) {
            if (typeof plugin === "object") {
              for (let event in plugin) {
                if (!PLUGIN_PROPS[event] && /^[A-Z]/.test(event)) {
                  throw new Error(
                    `Unknown event ${event} in ${plugin.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`
                  );
                }
                if (!NOT_VISITORS[event]) {
                  if (typeof plugin[event] === "object") {
                    for (let filter in plugin[event]) {
                      if (filter === "*") {
                        add(plugin, event, plugin[event][filter]);
                      } else {
                        add(
                          plugin,
                          event + "-" + filter.toLowerCase(),
                          plugin[event][filter]
                        );
                      }
                    }
                  } else if (typeof plugin[event] === "function") {
                    add(plugin, event, plugin[event]);
                  }
                }
              }
            }
          }
          this.hasListener = Object.keys(this.listeners).length > 0;
        }
        async runAsync() {
          this.plugin = 0;
          for (let i = 0; i < this.plugins.length; i++) {
            let plugin = this.plugins[i];
            let promise = this.runOnRoot(plugin);
            if (isPromise(promise)) {
              try {
                await promise;
              } catch (error) {
                throw this.handleError(error);
              }
            }
          }
          this.prepareVisitors();
          if (this.hasListener) {
            let root2 = this.result.root;
            while (!root2[isClean]) {
              root2[isClean] = true;
              let stack = [toStack(root2)];
              while (stack.length > 0) {
                let promise = this.visitTick(stack);
                if (isPromise(promise)) {
                  try {
                    await promise;
                  } catch (e) {
                    let node2 = stack[stack.length - 1].node;
                    throw this.handleError(e, node2);
                  }
                }
              }
            }
            if (this.listeners.OnceExit) {
              for (let [plugin, visitor] of this.listeners.OnceExit) {
                this.result.lastPlugin = plugin;
                try {
                  if (root2.type === "document") {
                    let roots = root2.nodes.map(
                      (subRoot) => visitor(subRoot, this.helpers)
                    );
                    await Promise.all(roots);
                  } else {
                    await visitor(root2, this.helpers);
                  }
                } catch (e) {
                  throw this.handleError(e);
                }
              }
            }
          }
          this.processed = true;
          return this.stringify();
        }
        runOnRoot(plugin) {
          this.result.lastPlugin = plugin;
          try {
            if (typeof plugin === "object" && plugin.Once) {
              if (this.result.root.type === "document") {
                let roots = this.result.root.nodes.map(
                  (root2) => plugin.Once(root2, this.helpers)
                );
                if (isPromise(roots[0])) {
                  return Promise.all(roots);
                }
                return roots;
              }
              return plugin.Once(this.result.root, this.helpers);
            } else if (typeof plugin === "function") {
              return plugin(this.result.root, this.result);
            }
          } catch (error) {
            throw this.handleError(error);
          }
        }
        stringify() {
          if (this.error) throw this.error;
          if (this.stringified) return this.result;
          this.stringified = true;
          this.sync();
          let opts = this.result.opts;
          let str = stringify;
          if (opts.syntax) str = opts.syntax.stringify;
          if (opts.stringifier) str = opts.stringifier;
          if (str.stringify) str = str.stringify;
          let rootSource = this.result.root.source;
          if (opts.map === void 0 && !(rootSource && rootSource.input && rootSource.input.map)) {
            let result2 = "";
            str(this.result.root, (i) => {
              result2 += i;
            });
            this.result.css = result2;
            return this.result;
          }
          let map = new MapGenerator(str, this.result.root, this.result.opts);
          let data = map.generate();
          this.result.css = data[0];
          this.result.map = data[1];
          return this.result;
        }
        sync() {
          if (this.error) throw this.error;
          if (this.processed) return this.result;
          this.processed = true;
          if (this.processing) {
            throw this.getAsyncError();
          }
          for (let plugin of this.plugins) {
            let promise = this.runOnRoot(plugin);
            if (isPromise(promise)) {
              throw this.getAsyncError();
            }
          }
          this.prepareVisitors();
          if (this.hasListener) {
            let root2 = this.result.root;
            while (!root2[isClean]) {
              root2[isClean] = true;
              this.walkSync(root2);
            }
            if (this.listeners.OnceExit) {
              if (root2.type === "document") {
                for (let subRoot of root2.nodes) {
                  this.visitSync(this.listeners.OnceExit, subRoot);
                }
              } else {
                this.visitSync(this.listeners.OnceExit, root2);
              }
            }
          }
          return this.result;
        }
        then(onFulfilled, onRejected) {
          if (true) {
            if (!("from" in this.opts)) {
              warnOnce2(
                "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
              );
            }
          }
          return this.async().then(onFulfilled, onRejected);
        }
        toString() {
          return this.css;
        }
        visitSync(visitors, node2) {
          for (let [plugin, visitor] of visitors) {
            this.result.lastPlugin = plugin;
            let promise;
            try {
              promise = visitor(node2, this.helpers);
            } catch (e) {
              throw this.handleError(e, node2.proxyOf);
            }
            if (node2.type !== "root" && node2.type !== "document" && !node2.parent) {
              return true;
            }
            if (isPromise(promise)) {
              throw this.getAsyncError();
            }
          }
        }
        visitTick(stack) {
          let visit = stack[stack.length - 1];
          let { node: node2, visitors } = visit;
          if (node2.type !== "root" && node2.type !== "document" && !node2.parent) {
            stack.pop();
            return;
          }
          if (visitors.length > 0 && visit.visitorIndex < visitors.length) {
            let [plugin, visitor] = visitors[visit.visitorIndex];
            visit.visitorIndex += 1;
            if (visit.visitorIndex === visitors.length) {
              visit.visitors = [];
              visit.visitorIndex = 0;
            }
            this.result.lastPlugin = plugin;
            try {
              return visitor(node2.toProxy(), this.helpers);
            } catch (e) {
              throw this.handleError(e, node2);
            }
          }
          if (visit.iterator !== 0) {
            let iterator = visit.iterator;
            if (visit.descending) {
              visit.descending = false;
              node2.indexes[iterator] += 1;
            }
            let child;
            while (child = node2.nodes[node2.indexes[iterator]]) {
              if (!child[isClean]) {
                child[isClean] = true;
                visit.descending = true;
                stack.push(toStack(child));
                return;
              }
              node2.indexes[iterator] += 1;
            }
            visit.iterator = 0;
            delete node2.indexes[iterator];
          }
          let events = visit.events;
          while (visit.eventIndex < events.length) {
            let event = events[visit.eventIndex];
            visit.eventIndex += 1;
            if (event === CHILDREN) {
              if (node2.nodes && node2.nodes.length) {
                node2[isClean] = true;
                visit.iterator = node2.getIterator();
              }
              return;
            } else if (this.listeners[event]) {
              visit.visitors = this.listeners[event];
              return;
            }
          }
          stack.pop();
        }
        walkSync(node2) {
          node2[isClean] = true;
          let stack = [{ eventIndex: 0, events: getEvents(node2), iterator: 0, node: node2 }];
          while (stack.length > 0) {
            let visit = stack[stack.length - 1];
            let visitNode = visit.node;
            if (visit.iterator !== 0) {
              let iterator = visit.iterator;
              if (visit.descending) {
                visit.descending = false;
                visitNode.indexes[iterator] += 1;
              }
              let child;
              let descended = false;
              while (child = visitNode.nodes[visitNode.indexes[iterator]]) {
                if (!child[isClean]) {
                  child[isClean] = true;
                  visit.descending = true;
                  stack.push({
                    eventIndex: 0,
                    events: getEvents(child),
                    iterator: 0,
                    node: child
                  });
                  descended = true;
                  break;
                }
                visitNode.indexes[iterator] += 1;
              }
              if (descended) continue;
              visit.iterator = 0;
              delete visitNode.indexes[iterator];
            }
            if (visit.eventIndex < visit.events.length) {
              let event = visit.events[visit.eventIndex];
              visit.eventIndex += 1;
              if (event === CHILDREN) {
                if (visitNode.nodes && visitNode.nodes.length) {
                  visit.iterator = visitNode.getIterator();
                }
              } else {
                let visitors = this.listeners[event];
                if (visitors) {
                  if (this.visitSync(visitors, visitNode.toProxy())) stack.pop();
                }
              }
              continue;
            }
            stack.pop();
          }
        }
        warnings() {
          return this.sync().warnings();
        }
      }
      LazyResult.registerPostcss = (dependant) => {
        postcss2 = dependant;
      };
      lazyResult = LazyResult;
      LazyResult.default = LazyResult;
      Root.registerLazyResult(LazyResult);
      Document.registerLazyResult(LazyResult);
      return lazyResult;
    }
    var noWorkResult;
    var hasRequiredNoWorkResult;
    function requireNoWorkResult() {
      if (hasRequiredNoWorkResult) return noWorkResult;
      hasRequiredNoWorkResult = 1;
      let MapGenerator = requireMapGenerator();
      let parse = requireParse();
      let Result = requireResult();
      let stringify = requireStringify();
      let warnOnce2 = requireWarnOnce();
      class NoWorkResult {
        get content() {
          return this.result.css;
        }
        get css() {
          return this.result.css;
        }
        get map() {
          return this.result.map;
        }
        get messages() {
          return [];
        }
        get opts() {
          return this.result.opts;
        }
        get processor() {
          return this.result.processor;
        }
        get root() {
          if (this._root) {
            return this._root;
          }
          let root2;
          let parser2 = parse;
          try {
            root2 = parser2(this._css, this._opts);
          } catch (error) {
            this.error = error;
          }
          if (this.error) {
            throw this.error;
          } else {
            this._root = root2;
            return root2;
          }
        }
        get [Symbol.toStringTag]() {
          return "NoWorkResult";
        }
        constructor(processor2, css, opts) {
          css = css.toString();
          this.stringified = false;
          this._processor = processor2;
          this._css = css;
          this._opts = opts;
          this._map = void 0;
          let str = stringify;
          this.result = new Result(this._processor, void 0, this._opts);
          this.result.css = css;
          let self = this;
          Object.defineProperty(this.result, "root", {
            get() {
              return self.root;
            }
          });
          let map = new MapGenerator(str, void 0, this._opts, css);
          if (map.isMap()) {
            let [generatedCSS, generatedMap] = map.generate();
            if (generatedCSS) {
              this.result.css = generatedCSS;
            }
            if (generatedMap) {
              this.result.map = generatedMap;
            }
          } else {
            map.clearAnnotation();
            this.result.css = map.css;
          }
        }
        async() {
          if (this.error) return Promise.reject(this.error);
          return Promise.resolve(this.result);
        }
        catch(onRejected) {
          return this.async().catch(onRejected);
        }
        finally(onFinally) {
          return this.async().finally(onFinally);
        }
        sync() {
          if (this.error) throw this.error;
          return this.result;
        }
        then(onFulfilled, onRejected) {
          if (true) {
            if (!("from" in this._opts)) {
              warnOnce2(
                "Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning."
              );
            }
          }
          return this.async().then(onFulfilled, onRejected);
        }
        toString() {
          return this._css;
        }
        warnings() {
          return [];
        }
      }
      noWorkResult = NoWorkResult;
      NoWorkResult.default = NoWorkResult;
      return noWorkResult;
    }
    var processor;
    var hasRequiredProcessor;
    function requireProcessor() {
      if (hasRequiredProcessor) return processor;
      hasRequiredProcessor = 1;
      let Document = requireDocument();
      let LazyResult = requireLazyResult();
      let NoWorkResult = requireNoWorkResult();
      let Root = requireRoot();
      class Processor {
        constructor(plugins = []) {
          this.version = "8.5.33";
          this.plugins = this.normalize(plugins);
        }
        normalize(plugins) {
          let normalized = [];
          for (let i of plugins) {
            if (i.postcss === true) {
              i = i();
            } else if (i.postcss) {
              i = i.postcss;
            }
            if (typeof i === "object" && Array.isArray(i.plugins)) {
              normalized = normalized.concat(i.plugins);
            } else if (typeof i === "object" && i.postcssPlugin) {
              normalized.push(i);
            } else if (typeof i === "function") {
              normalized.push(i);
            } else if (typeof i === "object" && (i.parse || i.stringify)) {
              if (true) {
                throw new Error(
                  "PostCSS syntaxes cannot be used as plugins. Instead, please use one of the syntax/parser/stringifier options as outlined in your PostCSS runner documentation."
                );
              }
            } else {
              throw new Error(i + " is not a PostCSS plugin");
            }
          }
          return normalized;
        }
        process(css, opts = {}) {
          if (!this.plugins.length && !opts.parser && !opts.stringifier && !opts.syntax) {
            return new NoWorkResult(this, css, opts);
          } else {
            return new LazyResult(this, css, opts);
          }
        }
        use(plugin) {
          this.plugins = this.plugins.concat(this.normalize([plugin]));
          return this;
        }
      }
      processor = Processor;
      Processor.default = Processor;
      Root.registerProcessor(Processor);
      Document.registerProcessor(Processor);
      return processor;
    }
    var postcss_1;
    var hasRequiredPostcss;
    function requirePostcss() {
      if (hasRequiredPostcss) return postcss_1;
      hasRequiredPostcss = 1;
      let AtRule = requireAtRule();
      let Comment = requireComment();
      let Container = requireContainer();
      let CssSyntaxError = requireCssSyntaxError();
      let Declaration = requireDeclaration();
      let Document = requireDocument();
      let fromJSON = requireFromJSON();
      let Input = requireInput();
      let LazyResult = requireLazyResult();
      let list = requireList();
      let Node2 = requireNode();
      let parse = requireParse();
      let Processor = requireProcessor();
      let Result = requireResult();
      let Root = requireRoot();
      let Rule = requireRule();
      let stringify = requireStringify();
      let Warning = requireWarning();
      function postcss2(...plugins) {
        if (plugins.length === 1 && Array.isArray(plugins[0])) {
          plugins = plugins[0];
        }
        return new Processor(plugins);
      }
      postcss2.plugin = function plugin(name, initializer) {
        let warningPrinted = false;
        function creator(...args) {
          if (console && console.warn && !warningPrinted) {
            warningPrinted = true;
            console.warn(
              name + ": postcss.plugin was deprecated. Migration guide:\nhttps://evilmartians.com/chronicles/postcss-8-plugin-migration"
            );
            if (process.env.LANG && process.env.LANG.startsWith("zh")) {
              console.warn(
                name + ": \u91CC\u9762 postcss.plugin \u88AB\u5F03\u7528. \u8FC1\u79FB\u6307\u5357:\nhttps://www.w3ctech.com/topic/2226"
              );
            }
          }
          let transformer = initializer(...args);
          transformer.postcssPlugin = name;
          transformer.postcssVersion = new Processor().version;
          return transformer;
        }
        let cache;
        Object.defineProperty(creator, "postcss", {
          get() {
            if (!cache) cache = creator();
            return cache;
          }
        });
        creator.process = function(css, processOpts, pluginOpts) {
          return postcss2([creator(pluginOpts)]).process(css, processOpts);
        };
        return creator;
      };
      postcss2.stringify = stringify;
      postcss2.parse = parse;
      postcss2.fromJSON = fromJSON;
      postcss2.list = list;
      postcss2.comment = (defaults) => new Comment(defaults);
      postcss2.atRule = (defaults) => new AtRule(defaults);
      postcss2.decl = (defaults) => new Declaration(defaults);
      postcss2.rule = (defaults) => new Rule(defaults);
      postcss2.root = (defaults) => new Root(defaults);
      postcss2.document = (defaults) => new Document(defaults);
      postcss2.CssSyntaxError = CssSyntaxError;
      postcss2.Declaration = Declaration;
      postcss2.Container = Container;
      postcss2.Processor = Processor;
      postcss2.Document = Document;
      postcss2.Comment = Comment;
      postcss2.Warning = Warning;
      postcss2.AtRule = AtRule;
      postcss2.Result = Result;
      postcss2.Input = Input;
      postcss2.Rule = Rule;
      postcss2.Root = Root;
      postcss2.Node = Node2;
      LazyResult.registerPostcss(postcss2);
      postcss_1 = postcss2;
      postcss2.default = postcss2;
      return postcss_1;
    }
    var postcssExports = requirePostcss();
    var postcss = /* @__PURE__ */ getDefaultExportFromCjs(postcssExports);
    postcss.stringify;
    postcss.fromJSON;
    postcss.plugin;
    postcss.parse;
    postcss.list;
    postcss.document;
    postcss.comment;
    postcss.atRule;
    postcss.rule;
    postcss.decl;
    postcss.root;
    postcss.CssSyntaxError;
    postcss.Declaration;
    postcss.Container;
    postcss.Processor;
    postcss.Document;
    postcss.Comment;
    postcss.Warning;
    postcss.AtRule;
    postcss.Result;
    postcss.Input;
    postcss.Rule;
    postcss.Root;
    postcss.Node;
    exports2.postcss = postcss;
  }
});

// dist/canvas-manager-Cf4W4f0D.cjs
var require_canvas_manager_Cf4W4f0D = __commonJS({
  "dist/canvas-manager-Cf4W4f0D.cjs"(exports2) {
    "use strict";
    var postcss = require_postcss_B2KqD_SW();
    var __defProp = Object.defineProperty;
    var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
    var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
    var NodeType = /* @__PURE__ */ ((NodeType2) => {
      NodeType2[NodeType2["Document"] = 0] = "Document";
      NodeType2[NodeType2["DocumentType"] = 1] = "DocumentType";
      NodeType2[NodeType2["Element"] = 2] = "Element";
      NodeType2[NodeType2["Text"] = 3] = "Text";
      NodeType2[NodeType2["CDATA"] = 4] = "CDATA";
      NodeType2[NodeType2["Comment"] = 5] = "Comment";
      return NodeType2;
    })(NodeType || {});
    function isElement(n) {
      return n.nodeType === n.ELEMENT_NODE;
    }
    function isShadowRoot(n) {
      const host = n?.host;
      return Boolean(host?.shadowRoot === n);
    }
    function isNativeShadowDom(shadowRoot) {
      return Object.prototype.toString.call(shadowRoot) === "[object ShadowRoot]";
    }
    function fixBrowserCompatibilityIssuesInCSS(cssText) {
      if (cssText.includes(" background-clip: text;") && !cssText.includes(" -webkit-background-clip: text;")) {
        cssText = cssText.replace(
          /\sbackground-clip:\s*text;/g,
          " -webkit-background-clip: text; background-clip: text;"
        );
      }
      return cssText;
    }
    function escapeImportStatement(rule) {
      const { cssText } = rule;
      if (cssText.split('"').length < 3) return cssText;
      const statement = ["@import", `url(${JSON.stringify(rule.href)})`];
      if (rule.layerName === "") {
        statement.push(`layer`);
      } else if (rule.layerName) {
        statement.push(`layer(${rule.layerName})`);
      }
      if (rule.supportsText) {
        statement.push(`supports(${rule.supportsText})`);
      }
      if (rule.media.length) {
        statement.push(rule.media.mediaText);
      }
      return statement.join(" ") + ";";
    }
    function stringifyStylesheet(s) {
      try {
        const rules = s.rules || s.cssRules;
        return rules ? fixBrowserCompatibilityIssuesInCSS(
          Array.from(rules, stringifyRule).join("")
        ) : null;
      } catch (error) {
        return null;
      }
    }
    function fixAllCssProperty(rule) {
      let styles = "";
      for (let i2 = 0; i2 < rule.style.length; i2++) {
        const styleDeclaration = rule.style;
        const attribute = styleDeclaration[i2];
        const isImportant = styleDeclaration.getPropertyPriority(attribute);
        styles += `${attribute}:${styleDeclaration.getPropertyValue(attribute)}${isImportant ? ` !important` : ""};`;
      }
      return `${rule.selectorText} { ${styles} }`;
    }
    function stringifyRule(rule) {
      let importStringified;
      if (isCSSImportRule(rule)) {
        try {
          importStringified = // for same-origin stylesheets,
          // we can access the imported stylesheet rules directly
          stringifyStylesheet(rule.styleSheet) || // work around browser issues with the raw string `@import url(...)` statement
          escapeImportStatement(rule);
        } catch (error) {
        }
      } else if (isCSSStyleRule(rule)) {
        let cssText = rule.cssText;
        const needsSafariColonFix = rule.selectorText.includes(":");
        const needsAllFix = typeof rule.style["all"] === "string" && rule.style["all"];
        if (needsAllFix) {
          cssText = fixAllCssProperty(rule);
        }
        if (needsSafariColonFix) {
          cssText = fixSafariColons(cssText);
        }
        if (needsSafariColonFix || needsAllFix) {
          return cssText;
        }
      }
      return importStringified || rule.cssText;
    }
    function fixSafariColons(cssStringified) {
      const regex = /(\[(?:[\w-]+)[^\\])(:(?:[\w-]+)\])/gm;
      return cssStringified.replace(regex, "$1\\$2");
    }
    function isCSSImportRule(rule) {
      return "styleSheet" in rule;
    }
    function isCSSStyleRule(rule) {
      return "selectorText" in rule;
    }
    var Mirror = class {
      constructor() {
        __publicField(this, "idNodeMap", /* @__PURE__ */ new Map());
        __publicField(this, "nodeMetaMap", /* @__PURE__ */ new WeakMap());
      }
      getId(n) {
        if (!n) return -1;
        const id = this.getMeta(n)?.id;
        return id ?? -1;
      }
      getNode(id) {
        return this.idNodeMap.get(id) || null;
      }
      getIds() {
        return Array.from(this.idNodeMap.keys());
      }
      getMeta(n) {
        return this.nodeMetaMap.get(n) || null;
      }
      // removes the node from idNodeMap
      // doesn't remove the node from nodeMetaMap
      removeNodeFromMap(n) {
        const id = this.getId(n);
        this.idNodeMap.delete(id);
        if (n.childNodes) {
          n.childNodes.forEach((childNode) => this.removeNodeFromMap(childNode));
        }
        if (isElement(n) && n.shadowRoot) {
          this.removeNodeFromMap(n.shadowRoot);
        }
      }
      has(id) {
        return this.idNodeMap.has(id);
      }
      hasNode(node) {
        return this.nodeMetaMap.has(node);
      }
      add(n, meta) {
        const id = meta.id;
        this.idNodeMap.set(id, n);
        this.nodeMetaMap.set(n, meta);
      }
      replace(id, n) {
        const oldNode = this.getNode(id);
        if (oldNode) {
          const meta = this.nodeMetaMap.get(oldNode);
          if (meta) this.nodeMetaMap.set(n, meta);
        }
        this.idNodeMap.set(id, n);
      }
      reset() {
        this.idNodeMap = /* @__PURE__ */ new Map();
        this.nodeMetaMap = /* @__PURE__ */ new WeakMap();
      }
    };
    function createMirror() {
      return new Mirror();
    }
    function shouldMaskInput({
      maskInputOptions,
      tagName,
      type
    }) {
      if (tagName === "OPTION") {
        tagName = "SELECT";
      }
      return Boolean(
        maskInputOptions[tagName.toLowerCase()] || type && maskInputOptions[type] || type === "password" || // Default to "text" option for inputs without a "type" attribute defined
        tagName === "INPUT" && !type && maskInputOptions["text"]
      );
    }
    function maskInputValue({
      isMasked,
      element,
      value,
      maskInputFn
    }) {
      let text = value || "";
      if (!isMasked) {
        return text;
      }
      if (maskInputFn) {
        text = maskInputFn(text, element);
      }
      return "*".repeat(text.length);
    }
    function toLowerCase(str) {
      return str.toLowerCase();
    }
    function toUpperCase(str) {
      return str.toUpperCase();
    }
    var ORIGINAL_ATTRIBUTE_NAME = "__rrweb_original__";
    function is2DCanvasBlank(canvas) {
      const ctx = canvas.getContext("2d");
      if (!ctx) return true;
      const chunkSize = 50;
      for (let x = 0; x < canvas.width; x += chunkSize) {
        for (let y = 0; y < canvas.height; y += chunkSize) {
          const getImageData = ctx.getImageData;
          const originalGetImageData = ORIGINAL_ATTRIBUTE_NAME in getImageData ? getImageData[ORIGINAL_ATTRIBUTE_NAME] : getImageData;
          const pixelBuffer = new Uint32Array(
            // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
            originalGetImageData.call(
              ctx,
              x,
              y,
              Math.min(chunkSize, canvas.width - x),
              Math.min(chunkSize, canvas.height - y)
            ).data.buffer
          );
          if (pixelBuffer.some((pixel) => pixel !== 0)) return false;
        }
      }
      return true;
    }
    function isNodeMetaEqual(a, b) {
      if (!a || !b || a.type !== b.type) return false;
      if (a.type === NodeType.Document)
        return a.compatMode === b.compatMode;
      else if (a.type === NodeType.DocumentType)
        return a.name === b.name && a.publicId === b.publicId && a.systemId === b.systemId;
      else if (a.type === NodeType.Comment || a.type === NodeType.Text || a.type === NodeType.CDATA)
        return a.textContent === b.textContent;
      else if (a.type === NodeType.Element)
        return a.tagName === b.tagName && JSON.stringify(a.attributes) === JSON.stringify(b.attributes) && a.isSVG === b.isSVG && a.needBlock === b.needBlock;
      return false;
    }
    function getInputType(element) {
      const type = element.type;
      return element.hasAttribute("data-rr-is-password") ? "password" : type ? (
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
        toLowerCase(type)
      ) : null;
    }
    function getInputValue(el, tagName, type) {
      if (tagName === "INPUT" && (type === "radio" || type === "checkbox")) {
        return el.getAttribute("value") || "";
      }
      return el.value;
    }
    function extractFileExtension(path, baseURL) {
      let url;
      try {
        url = new URL(path, baseURL ?? window.location.href);
      } catch (err) {
        return null;
      }
      const regex = /\.([0-9a-z]+)(?:$)/i;
      const match = url.pathname.match(regex);
      return match?.[1] ?? null;
    }
    var cachedImplementations$1 = {};
    function getImplementation$1(name) {
      const cached = cachedImplementations$1[name];
      if (cached) {
        return cached;
      }
      const windowImpl = window[name].bind(window);
      let impl = windowImpl;
      const document2 = window.document;
      if (document2 && typeof document2.createElement === "function") {
        try {
          const sandbox = document2.createElement("iframe");
          sandbox.hidden = true;
          document2.head.appendChild(sandbox);
          const contentWindow = sandbox.contentWindow;
          if (contentWindow && contentWindow[name]) {
            const sandboxImpl = contentWindow[name].bind(window);
            impl = (...args) => {
              try {
                return sandboxImpl(...args);
              } catch {
                cachedImplementations$1[name] = windowImpl;
                return windowImpl(...args);
              }
            };
          }
          document2.head.removeChild(sandbox);
        } catch (e) {
        }
      }
      return cachedImplementations$1[name] = impl;
    }
    function setTimeout$1(...rest) {
      return getImplementation$1("setTimeout")(...rest);
    }
    function clearTimeout$1(...rest) {
      return getImplementation$1("clearTimeout")(...rest);
    }
    function getIFrameContentDocument(iframe) {
      try {
        return iframe.contentDocument;
      } catch {
      }
    }
    function getIFrameContentWindow(iframe) {
      try {
        return iframe.contentWindow;
      } catch {
      }
    }
    var _id = 1;
    var tagNameRegex = new RegExp("[^a-z0-9-_:]");
    var IGNORED_NODE = -2;
    function genId() {
      return _id++;
    }
    function getValidTagName(element) {
      if (element instanceof HTMLFormElement) {
        return "form";
      }
      const processedTagName = toLowerCase(element.tagName);
      if (tagNameRegex.test(processedTagName)) {
        return "div";
      }
      return processedTagName;
    }
    function extractOrigin(url) {
      let origin = "";
      if (url.indexOf("//") > -1) {
        origin = url.split("/").slice(0, 3).join("/");
      } else {
        origin = url.split("/")[0];
      }
      origin = origin.split("?")[0];
      return origin;
    }
    var canvasService;
    var canvasCtx;
    var URL_IN_CSS_REF = /url\((?:(')([^']*)'|(")(.*?)"|([^)]*))\)/gm;
    var URL_PROTOCOL_MATCH = /^(?:[a-z+]+:)?\/\//i;
    var URL_WWW_MATCH = /^www\..*/i;
    var DATA_URI = /^(data:)([^,]*),(.*)/i;
    function filterCSSPropertiesFromInlineStyle(cssText, ignoredProperties) {
      if (!cssText || ignoredProperties.size === 0) {
        return cssText;
      }
      try {
        const properties = cssText.split(";");
        const filteredProperties = [];
        for (let property of properties) {
          property = property.trim();
          if (!property) continue;
          const colonIndex = property.indexOf(":");
          if (colonIndex === -1) {
            filteredProperties.push(property);
            continue;
          }
          const propertyName = property.slice(0, colonIndex).trim();
          if (!ignoredProperties.has(propertyName)) {
            filteredProperties.push(property);
          }
        }
        return filteredProperties.join("; ") + (filteredProperties.length > 0 && cssText.endsWith(";") ? ";" : "");
      } catch (error) {
        console.warn("Error filtering CSS properties:", error);
        return cssText;
      }
    }
    function absoluteToStylesheet(cssText, href) {
      return (cssText || "").replace(
        URL_IN_CSS_REF,
        (origin, quote1, path1, quote2, path2, path3) => {
          const filePath = path1 || path2 || path3;
          const maybeQuote = quote1 || quote2 || "";
          if (!filePath) {
            return origin;
          }
          if (URL_PROTOCOL_MATCH.test(filePath) || URL_WWW_MATCH.test(filePath)) {
            return `url(${maybeQuote}${filePath}${maybeQuote})`;
          }
          if (DATA_URI.test(filePath)) {
            return `url(${maybeQuote}${filePath}${maybeQuote})`;
          }
          if (filePath[0] === "/") {
            return `url(${maybeQuote}${extractOrigin(href) + filePath}${maybeQuote})`;
          }
          const stack = href.split("/");
          const parts = filePath.split("/");
          stack.pop();
          for (const part of parts) {
            if (part === ".") {
              continue;
            } else if (part === "..") {
              stack.pop();
            } else {
              stack.push(part);
            }
          }
          return `url(${maybeQuote}${stack.join("/")}${maybeQuote})`;
        }
      );
    }
    var SRCSET_NOT_SPACES = /^[^ \t\n\r\u000c]+/;
    var SRCSET_COMMAS_OR_SPACES = /^[, \t\n\r\u000c]+/;
    function getAbsoluteSrcsetString(doc, attributeValue) {
      if (attributeValue.trim() === "") {
        return attributeValue;
      }
      let pos = 0;
      function collectCharacters(regEx) {
        let chars2;
        const match = regEx.exec(attributeValue.substring(pos));
        if (match) {
          chars2 = match[0];
          pos += chars2.length;
          return chars2;
        }
        return "";
      }
      const output = [];
      while (true) {
        collectCharacters(SRCSET_COMMAS_OR_SPACES);
        if (pos >= attributeValue.length) {
          break;
        }
        let url = collectCharacters(SRCSET_NOT_SPACES);
        if (url.slice(-1) === ",") {
          url = absoluteToDoc(doc, url.substring(0, url.length - 1));
          output.push(url);
        } else {
          let descriptorsStr = "";
          url = absoluteToDoc(doc, url);
          let inParens = false;
          while (true) {
            const c = attributeValue.charAt(pos);
            if (c === "") {
              output.push((url + descriptorsStr).trim());
              break;
            } else if (!inParens) {
              if (c === ",") {
                pos += 1;
                output.push((url + descriptorsStr).trim());
                break;
              } else if (c === "(") {
                inParens = true;
              }
            } else {
              if (c === ")") {
                inParens = false;
              }
            }
            descriptorsStr += c;
            pos += 1;
          }
        }
      }
      return output.join(", ");
    }
    var cachedDocument = /* @__PURE__ */ new WeakMap();
    function absoluteToDoc(doc, attributeValue) {
      if (!attributeValue || attributeValue.trim() === "") {
        return attributeValue;
      }
      return getHref(doc, attributeValue);
    }
    function isSVGElement(el) {
      return Boolean(el.tagName === "svg" || el.ownerSVGElement);
    }
    function getHref(doc, customHref) {
      let a = cachedDocument.get(doc);
      if (!a) {
        a = doc.createElement("a");
        cachedDocument.set(doc, a);
      }
      if (!customHref) {
        customHref = "";
      } else if (customHref.startsWith("blob:") || customHref.startsWith("data:")) {
        return customHref;
      }
      a.setAttribute("href", customHref);
      return a.href;
    }
    function transformAttribute(doc, tagName, name, value, element, maskAttributeFn, ignoreCSSAttributes) {
      if (!value) {
        return value;
      }
      if (name === "src" || name === "href" && !(tagName === "use" && value[0] === "#")) {
        return absoluteToDoc(doc, value);
      } else if (name === "xlink:href" && value[0] !== "#") {
        return absoluteToDoc(doc, value);
      } else if (name === "background" && (tagName === "table" || tagName === "td" || tagName === "th")) {
        return absoluteToDoc(doc, value);
      } else if (name === "srcset") {
        return getAbsoluteSrcsetString(doc, value);
      } else if (name === "style") {
        let processedStyle = absoluteToStylesheet(value, getHref(doc));
        if (ignoreCSSAttributes && ignoreCSSAttributes.size > 0) {
          processedStyle = filterCSSPropertiesFromInlineStyle(
            processedStyle,
            ignoreCSSAttributes
          );
        }
        return processedStyle;
      } else if (tagName === "object" && name === "data") {
        return absoluteToDoc(doc, value);
      }
      if (typeof maskAttributeFn === "function") {
        return maskAttributeFn(name, value, element);
      }
      return value;
    }
    function ignoreAttribute(tagName, name, _value) {
      return (tagName === "video" || tagName === "audio") && name === "autoplay";
    }
    function _isBlockedElement(element, blockClass, blockSelector, unblockSelector) {
      try {
        if (unblockSelector && element.matches(unblockSelector)) {
          return false;
        }
        if (typeof blockClass === "string") {
          if (element.classList.contains(blockClass)) {
            return true;
          }
        } else {
          for (let eIndex = element.classList.length; eIndex--; ) {
            const className = element.classList[eIndex];
            if (blockClass.test(className)) {
              return true;
            }
          }
        }
        if (blockSelector) {
          return element.matches(blockSelector);
        }
      } catch (e) {
      }
      return false;
    }
    function elementClassMatchesRegex(el, regex) {
      for (let eIndex = el.classList.length; eIndex--; ) {
        const className = el.classList[eIndex];
        if (regex.test(className)) {
          return true;
        }
      }
      return false;
    }
    function distanceToMatch(node, matchPredicate, limit = Infinity, distance = 0) {
      if (!node) return -1;
      if (isShadowRoot(node)) {
        return distanceToMatch(node.host, matchPredicate, limit, distance + 1);
      }
      if (node.nodeType !== node.ELEMENT_NODE) return -1;
      if (distance > limit) return -1;
      if (matchPredicate(node)) return distance;
      return distanceToMatch(node.parentNode, matchPredicate, limit, distance + 1);
    }
    function createMatchPredicate(className, selector) {
      return (node) => {
        const el = node;
        if (el === null) return false;
        try {
          if (className) {
            if (typeof className === "string") {
              if (el.matches(`.${className}`)) return true;
            } else if (elementClassMatchesRegex(el, className)) {
              return true;
            }
          }
          if (selector && el.matches(selector)) return true;
          return false;
        } catch {
          return false;
        }
      };
    }
    function needMaskingText(node, maskTextClass, maskTextSelector, unmaskTextClass, unmaskTextSelector, maskAllText) {
      try {
        const el = node.nodeType === node.ELEMENT_NODE ? node : node.parentElement;
        if (el === null) return false;
        if (el.tagName === "INPUT") {
          const autocomplete = el.getAttribute("autocomplete");
          const disallowedAutocompleteValues = [
            "current-password",
            "new-password",
            "cc-number",
            "cc-exp",
            "cc-exp-month",
            "cc-exp-year",
            "cc-csc"
          ];
          if (disallowedAutocompleteValues.includes(autocomplete)) {
            return true;
          }
        }
        let maskDistance = -1;
        let unmaskDistance = -1;
        if (maskAllText) {
          unmaskDistance = distanceToMatch(
            el,
            createMatchPredicate(unmaskTextClass, unmaskTextSelector)
          );
          if (unmaskDistance < 0) {
            return true;
          }
          maskDistance = distanceToMatch(
            el,
            createMatchPredicate(maskTextClass, maskTextSelector),
            unmaskDistance >= 0 ? unmaskDistance : Infinity
          );
        } else {
          maskDistance = distanceToMatch(
            el,
            createMatchPredicate(maskTextClass, maskTextSelector)
          );
          if (maskDistance < 0) {
            return false;
          }
          unmaskDistance = distanceToMatch(
            el,
            createMatchPredicate(unmaskTextClass, unmaskTextSelector),
            maskDistance >= 0 ? maskDistance : Infinity
          );
        }
        return maskDistance >= 0 ? unmaskDistance >= 0 ? maskDistance <= unmaskDistance : true : unmaskDistance >= 0 ? false : !!maskAllText;
      } catch (e) {
      }
      return !!maskAllText;
    }
    function onceIframeLoaded(iframeEl, listener, iframeLoadTimeout) {
      const win = getIFrameContentWindow(iframeEl);
      if (!win) {
        return;
      }
      let fired = false;
      let readyState;
      try {
        readyState = win.document.readyState;
      } catch (error) {
        return;
      }
      if (readyState !== "complete") {
        const timer = setTimeout$1(() => {
          if (!fired) {
            listener();
            fired = true;
          }
        }, iframeLoadTimeout);
        iframeEl.addEventListener("load", () => {
          clearTimeout$1(timer);
          fired = true;
          listener();
        });
        return;
      }
      const blankUrl = "about:blank";
      if (win.location.href !== blankUrl || iframeEl.src === blankUrl || iframeEl.src === "") {
        setTimeout$1(listener, 0);
        return iframeEl.addEventListener("load", listener);
      }
      iframeEl.addEventListener("load", listener);
    }
    function onceStylesheetLoaded(link, listener, styleSheetLoadTimeout) {
      let fired = false;
      let styleSheetLoaded;
      try {
        styleSheetLoaded = link.sheet;
      } catch (error) {
        styleSheetLoaded = null;
      }
      if (styleSheetLoaded) return;
      const timer = setTimeout$1(() => {
        if (!fired) {
          listener();
          fired = true;
        }
      }, styleSheetLoadTimeout);
      link.addEventListener("load", () => {
        clearTimeout$1(timer);
        fired = true;
        listener();
      });
    }
    function serializeNode(n, options) {
      const {
        doc,
        mirror,
        blockClass,
        blockSelector,
        unblockSelector,
        maskAllText,
        maskAttributeFn,
        maskTextClass,
        unmaskTextClass,
        maskTextSelector,
        unmaskTextSelector,
        inlineStylesheet,
        maskInputOptions = {},
        maskTextFn,
        maskInputFn,
        dataURLOptions = {},
        inlineImages,
        recordCanvas,
        keepIframeSrcFn,
        newlyAddedElement = false,
        ignoreCSSAttributes
      } = options;
      const rootId = getRootId(doc, mirror);
      switch (n.nodeType) {
        case n.DOCUMENT_NODE:
          if (n.compatMode !== "CSS1Compat") {
            return {
              type: NodeType.Document,
              childNodes: [],
              compatMode: n.compatMode
              // probably "BackCompat"
            };
          } else {
            return {
              type: NodeType.Document,
              childNodes: []
            };
          }
        case n.DOCUMENT_TYPE_NODE:
          return {
            type: NodeType.DocumentType,
            name: n.name,
            publicId: n.publicId,
            systemId: n.systemId,
            rootId
          };
        case n.ELEMENT_NODE:
          return serializeElementNode(n, {
            doc,
            blockClass,
            blockSelector,
            unblockSelector,
            inlineStylesheet,
            maskAttributeFn,
            maskInputOptions,
            maskInputFn,
            dataURLOptions,
            inlineImages,
            recordCanvas,
            keepIframeSrcFn,
            newlyAddedElement,
            rootId,
            maskTextClass,
            unmaskTextClass,
            maskTextSelector,
            unmaskTextSelector,
            ignoreCSSAttributes
          });
        case n.TEXT_NODE:
          return serializeTextNode(n, {
            doc,
            maskAllText,
            maskTextClass,
            unmaskTextClass,
            maskTextSelector,
            unmaskTextSelector,
            maskTextFn,
            maskInputOptions,
            maskInputFn,
            rootId
          });
        case n.CDATA_SECTION_NODE:
          return {
            type: NodeType.CDATA,
            textContent: "",
            rootId
          };
        case n.COMMENT_NODE:
          return {
            type: NodeType.Comment,
            textContent: n.textContent || "",
            rootId
          };
        default:
          return false;
      }
    }
    function getRootId(doc, mirror) {
      if (!mirror.hasNode(doc)) return void 0;
      const docId = mirror.getId(doc);
      return docId === 1 ? void 0 : docId;
    }
    function serializeTextNode(n, options) {
      const {
        maskAllText,
        maskTextClass,
        unmaskTextClass,
        maskTextSelector,
        unmaskTextSelector,
        maskTextFn,
        maskInputOptions,
        maskInputFn,
        rootId
      } = options;
      const parentTagName = n.parentNode && n.parentNode.tagName;
      let textContent = n.textContent;
      const isStyle = parentTagName === "STYLE" ? true : void 0;
      const isScript = parentTagName === "SCRIPT" ? true : void 0;
      const isTextarea = parentTagName === "TEXTAREA" ? true : void 0;
      if (isStyle && textContent) {
        try {
          if (n.nextSibling || n.previousSibling) {
          } else if (n.parentNode.sheet?.cssRules) {
            textContent = stringifyStylesheet(
              n.parentNode.sheet
            );
          }
        } catch (err) {
          console.warn(
            `Cannot get CSS styles from text's parentNode. Error: ${err}`,
            n
          );
        }
        textContent = absoluteToStylesheet(textContent, getHref(options.doc));
      }
      if (isScript) {
        textContent = "SCRIPT_PLACEHOLDER";
      }
      const forceMask = needMaskingText(
        n,
        maskTextClass,
        maskTextSelector,
        unmaskTextClass,
        unmaskTextSelector,
        maskAllText
      );
      if (!isStyle && !isScript && !isTextarea && textContent && forceMask) {
        textContent = maskTextFn ? maskTextFn(textContent, n.parentElement) : textContent.replace(/[\S]/g, "*");
      }
      if (isTextarea && textContent && (maskInputOptions.textarea || forceMask)) {
        textContent = maskInputFn ? maskInputFn(textContent, n.parentNode) : textContent.replace(/[\S]/g, "*");
      }
      if (parentTagName === "OPTION" && textContent) {
        const isInputMasked = shouldMaskInput({
          type: null,
          tagName: parentTagName,
          maskInputOptions
        });
        textContent = maskInputValue({
          isMasked: needMaskingText(
            n,
            maskTextClass,
            maskTextSelector,
            unmaskTextClass,
            unmaskTextSelector,
            isInputMasked
          ),
          element: n,
          value: textContent,
          maskInputFn
        });
      }
      return {
        type: NodeType.Text,
        textContent: textContent || "",
        isStyle,
        rootId
      };
    }
    var warnedTaintedCanvases = /* @__PURE__ */ new WeakSet();
    function serializeElementNode(n, options) {
      const {
        doc,
        blockClass,
        blockSelector,
        unblockSelector,
        inlineStylesheet,
        maskInputOptions = {},
        maskAttributeFn,
        maskInputFn,
        dataURLOptions = {},
        inlineImages,
        recordCanvas,
        keepIframeSrcFn,
        newlyAddedElement = false,
        rootId,
        maskTextClass,
        unmaskTextClass,
        maskTextSelector,
        unmaskTextSelector,
        ignoreCSSAttributes
      } = options;
      const needBlock = _isBlockedElement(
        n,
        blockClass,
        blockSelector,
        unblockSelector
      );
      const tagName = getValidTagName(n);
      let attributes = {};
      const len = n.attributes.length;
      for (let i2 = 0; i2 < len; i2++) {
        const attr = n.attributes[i2];
        if (attr.name && !ignoreAttribute(tagName, attr.name, attr.value)) {
          attributes[attr.name] = transformAttribute(
            doc,
            tagName,
            toLowerCase(attr.name),
            attr.value,
            n,
            maskAttributeFn,
            ignoreCSSAttributes
          );
        }
      }
      if (tagName === "link" && inlineStylesheet) {
        const stylesheet = Array.from(doc.styleSheets).find((s) => {
          return s.href === n.href;
        });
        let cssText = null;
        if (stylesheet) {
          cssText = stringifyStylesheet(stylesheet);
        }
        if (cssText) {
          attributes.rel = null;
          attributes.href = null;
          attributes.crossorigin = null;
          attributes._cssText = absoluteToStylesheet(cssText, stylesheet.href);
        }
      }
      if (tagName === "style" && n.sheet && // TODO: Currently we only try to get dynamic stylesheet when it is an empty style element
      !(n.innerText || n.textContent || "").trim().length) {
        const cssText = stringifyStylesheet(
          n.sheet
        );
        if (cssText) {
          attributes._cssText = absoluteToStylesheet(cssText, getHref(doc));
        }
      }
      if (tagName === "input" || tagName === "textarea" || tagName === "select" || tagName === "option") {
        const el = n;
        const type = getInputType(el);
        const value = getInputValue(el, toUpperCase(tagName), type);
        const checked = el.checked;
        if (type !== "submit" && type !== "button" && (value || attributes.value)) {
          const forceMask = needMaskingText(
            el,
            maskTextClass,
            maskTextSelector,
            unmaskTextClass,
            unmaskTextSelector,
            shouldMaskInput({
              type,
              tagName: toUpperCase(tagName),
              maskInputOptions
            })
          );
          attributes.value = maskInputValue({
            isMasked: forceMask,
            element: el,
            value,
            maskInputFn
          });
        }
        if (checked) {
          attributes.checked = checked;
        }
      }
      if (tagName === "option") {
        if (n.selected && !maskInputOptions["select"]) {
          attributes.selected = true;
        } else {
          delete attributes.selected;
        }
      }
      if (tagName === "canvas" && recordCanvas) {
        try {
          if (n.__context === "2d") {
            if (!is2DCanvasBlank(n)) {
              attributes.rr_dataURL = n.toDataURL(
                dataURLOptions.type,
                dataURLOptions.quality
              );
            }
          } else if (!("__context" in n)) {
            const canvasDataURL = n.toDataURL(
              dataURLOptions.type,
              dataURLOptions.quality
            );
            const blankCanvas = doc.createElement("canvas");
            blankCanvas.width = n.width;
            blankCanvas.height = n.height;
            const blankCanvasDataURL = blankCanvas.toDataURL(
              dataURLOptions.type,
              dataURLOptions.quality
            );
            if (canvasDataURL !== blankCanvasDataURL) {
              attributes.rr_dataURL = canvasDataURL;
            }
          }
        } catch (err) {
          if (!warnedTaintedCanvases.has(n)) {
            warnedTaintedCanvases.add(n);
            console.warn(`Cannot record canvas pixels! Error: ${err}`);
          }
        }
      }
      if (tagName === "img" && inlineImages) {
        if (!canvasService) {
          canvasService = doc.createElement("canvas");
          canvasCtx = canvasService.getContext("2d");
        }
        const image = n;
        const imageSrc = image.currentSrc || image.getAttribute("src") || "<unknown-src>";
        const priorCrossOrigin = image.crossOrigin;
        const recordInlineImage = () => {
          image.removeEventListener("load", recordInlineImage);
          try {
            canvasService.width = image.naturalWidth;
            canvasService.height = image.naturalHeight;
            canvasCtx.drawImage(image, 0, 0);
            attributes.rr_dataURL = canvasService.toDataURL(
              dataURLOptions.type,
              dataURLOptions.quality
            );
          } catch (err) {
            if (image.crossOrigin !== "anonymous") {
              image.crossOrigin = "anonymous";
              if (image.complete && image.naturalWidth !== 0) recordInlineImage();
              else image.addEventListener("load", recordInlineImage);
              return;
            } else {
              console.warn(
                `Cannot inline img src=${imageSrc}! Error: ${err}`
              );
            }
          }
          if (image.crossOrigin === "anonymous") {
            priorCrossOrigin ? attributes.crossOrigin = priorCrossOrigin : image.removeAttribute("crossorigin");
          }
        };
        if (image.complete && image.naturalWidth !== 0) recordInlineImage();
        else image.addEventListener("load", recordInlineImage);
      }
      if (tagName === "audio" || tagName === "video") {
        attributes.rr_mediaState = n.paused ? "paused" : "played";
        attributes.rr_mediaCurrentTime = n.currentTime;
      }
      if (!newlyAddedElement) {
        if (n.scrollLeft) {
          attributes.rr_scrollLeft = n.scrollLeft;
        }
        if (n.scrollTop) {
          attributes.rr_scrollTop = n.scrollTop;
        }
      }
      if (needBlock) {
        const { width, height } = n.getBoundingClientRect();
        attributes = {
          class: attributes.class,
          rr_width: `${width}px`,
          rr_height: `${height}px`
        };
      }
      if (tagName === "iframe" && !keepIframeSrcFn(attributes.src)) {
        if (!needBlock && !getIFrameContentDocument(n)) {
          attributes.rr_src = attributes.src;
        }
        delete attributes.src;
      }
      let isCustomElement;
      try {
        if (customElements.get(tagName)) isCustomElement = true;
      } catch (e) {
      }
      return {
        type: NodeType.Element,
        tagName,
        attributes,
        childNodes: [],
        isSVG: isSVGElement(n) || void 0,
        needBlock,
        rootId,
        isCustom: isCustomElement
      };
    }
    function lowerIfExists(maybeAttr) {
      if (maybeAttr === void 0 || maybeAttr === null) {
        return "";
      } else {
        return maybeAttr.toLowerCase();
      }
    }
    function slimDOMExcluded(sn, slimDOMOptions) {
      if (slimDOMOptions.comment && sn.type === NodeType.Comment) {
        return true;
      } else if (sn.type === NodeType.Element) {
        if (slimDOMOptions.script && // script tag
        (sn.tagName === "script" || // (module)preload link
        sn.tagName === "link" && (sn.attributes.rel === "preload" || sn.attributes.rel === "modulepreload") || // prefetch link
        sn.tagName === "link" && sn.attributes.rel === "prefetch" && typeof sn.attributes.href === "string" && extractFileExtension(sn.attributes.href) === "js")) {
          return true;
        } else if (slimDOMOptions.headFavicon && (sn.tagName === "link" && sn.attributes.rel === "shortcut icon" || sn.tagName === "meta" && (lowerIfExists(sn.attributes.name).match(
          /^msapplication-tile(image|color)$/
        ) || lowerIfExists(sn.attributes.name) === "application-name" || lowerIfExists(sn.attributes.rel) === "icon" || lowerIfExists(sn.attributes.rel) === "apple-touch-icon" || lowerIfExists(sn.attributes.rel) === "shortcut icon"))) {
          return true;
        } else if (sn.tagName === "meta") {
          if (slimDOMOptions.headMetaDescKeywords && lowerIfExists(sn.attributes.name).match(/^description|keywords$/)) {
            return true;
          } else if (slimDOMOptions.headMetaSocial && (lowerIfExists(sn.attributes.property).match(/^(og|twitter|fb):/) || // og = opengraph (facebook)
          lowerIfExists(sn.attributes.name).match(/^(og|twitter):/) || lowerIfExists(sn.attributes.name) === "pinterest")) {
            return true;
          } else if (slimDOMOptions.headMetaRobots && (lowerIfExists(sn.attributes.name) === "robots" || lowerIfExists(sn.attributes.name) === "googlebot" || lowerIfExists(sn.attributes.name) === "bingbot")) {
            return true;
          } else if (slimDOMOptions.headMetaHttpEquiv && sn.attributes["http-equiv"] !== void 0) {
            return true;
          } else if (slimDOMOptions.headMetaAuthorship && (lowerIfExists(sn.attributes.name) === "author" || lowerIfExists(sn.attributes.name) === "generator" || lowerIfExists(sn.attributes.name) === "framework" || lowerIfExists(sn.attributes.name) === "publisher" || lowerIfExists(sn.attributes.name) === "progid" || lowerIfExists(sn.attributes.property).match(/^article:/) || lowerIfExists(sn.attributes.property).match(/^product:/))) {
            return true;
          } else if (slimDOMOptions.headMetaVerification && (lowerIfExists(sn.attributes.name) === "google-site-verification" || lowerIfExists(sn.attributes.name) === "yandex-verification" || lowerIfExists(sn.attributes.name) === "csrf-token" || lowerIfExists(sn.attributes.name) === "p:domain_verify" || lowerIfExists(sn.attributes.name) === "verify-v1" || lowerIfExists(sn.attributes.name) === "verification" || lowerIfExists(sn.attributes.name) === "shopify-checkout-api-token")) {
            return true;
          }
        }
      }
      return false;
    }
    function serializeNodeWithId(n, options) {
      const {
        doc,
        mirror,
        blockClass,
        blockSelector,
        unblockSelector,
        maskAllText,
        maskTextClass,
        unmaskTextClass,
        maskTextSelector,
        unmaskTextSelector,
        skipChild = false,
        inlineStylesheet = true,
        maskInputOptions = {},
        maskAttributeFn,
        maskTextFn,
        maskInputFn,
        slimDOMOptions,
        dataURLOptions = {},
        inlineImages = false,
        recordCanvas = false,
        onSerialize,
        onIframeLoad,
        iframeLoadTimeout = 5e3,
        onBlockedImageLoad,
        onStylesheetLoad,
        stylesheetLoadTimeout = 5e3,
        keepIframeSrcFn = () => false,
        newlyAddedElement = false,
        ignoreCSSAttributes
      } = options;
      let { preserveWhiteSpace = true } = options;
      const _serializedNode = serializeNode(n, {
        doc,
        mirror,
        blockClass,
        blockSelector,
        maskAllText,
        unblockSelector,
        maskTextClass,
        unmaskTextClass,
        maskTextSelector,
        unmaskTextSelector,
        inlineStylesheet,
        maskInputOptions,
        maskAttributeFn,
        maskTextFn,
        maskInputFn,
        dataURLOptions,
        inlineImages,
        recordCanvas,
        keepIframeSrcFn,
        newlyAddedElement,
        ignoreCSSAttributes
      });
      if (!_serializedNode) {
        console.warn(n, "not serialized");
        return null;
      }
      let id;
      if (mirror.hasNode(n)) {
        id = mirror.getId(n);
      } else if (slimDOMExcluded(_serializedNode, slimDOMOptions) || !preserveWhiteSpace && _serializedNode.type === NodeType.Text && !_serializedNode.isStyle && !_serializedNode.textContent.trim().length) {
        id = IGNORED_NODE;
      } else {
        id = genId();
      }
      const serializedNode = Object.assign(_serializedNode, { id });
      mirror.add(n, serializedNode);
      if (id === IGNORED_NODE) {
        return null;
      }
      if (onSerialize) {
        onSerialize(n);
      }
      let recordChild = !skipChild;
      if (serializedNode.type === NodeType.Element) {
        recordChild = recordChild && !serializedNode.needBlock;
        const shadowRoot = n.shadowRoot;
        if (shadowRoot && isNativeShadowDom(shadowRoot))
          serializedNode.isShadowHost = true;
      }
      if ((serializedNode.type === NodeType.Document || serializedNode.type === NodeType.Element) && recordChild) {
        if (slimDOMOptions.headWhitespace && serializedNode.type === NodeType.Element && serializedNode.tagName === "head") {
          preserveWhiteSpace = false;
        }
        const bypassOptions = {
          doc,
          mirror,
          blockClass,
          blockSelector,
          maskAllText,
          unblockSelector,
          maskTextClass,
          unmaskTextClass,
          maskTextSelector,
          unmaskTextSelector,
          skipChild,
          inlineStylesheet,
          maskInputOptions,
          maskAttributeFn,
          maskTextFn,
          maskInputFn,
          slimDOMOptions,
          dataURLOptions,
          inlineImages,
          recordCanvas,
          preserveWhiteSpace,
          onSerialize,
          onIframeLoad,
          iframeLoadTimeout,
          onBlockedImageLoad,
          onStylesheetLoad,
          stylesheetLoadTimeout,
          keepIframeSrcFn,
          ignoreCSSAttributes
        };
        const childNodes = n.childNodes ? Array.from(n.childNodes) : [];
        for (const childN of childNodes) {
          const serializedChildNode = serializeNodeWithId(childN, bypassOptions);
          if (serializedChildNode) {
            serializedNode.childNodes.push(serializedChildNode);
          }
        }
        if (isElement(n) && n.shadowRoot) {
          for (const childN of Array.from(n.shadowRoot.childNodes)) {
            const serializedChildNode = serializeNodeWithId(childN, bypassOptions);
            if (serializedChildNode) {
              isNativeShadowDom(n.shadowRoot) && (serializedChildNode.isShadow = true);
              serializedNode.childNodes.push(serializedChildNode);
            }
          }
        }
      }
      if (n.parentNode && isShadowRoot(n.parentNode) && isNativeShadowDom(n.parentNode)) {
        serializedNode.isShadow = true;
      }
      if (serializedNode.type === NodeType.Element && serializedNode.tagName === "iframe" && !serializedNode.needBlock) {
        onceIframeLoaded(
          n,
          () => {
            const iframeDoc = getIFrameContentDocument(n);
            if (iframeDoc && onIframeLoad) {
              const serializedIframeNode = serializeNodeWithId(iframeDoc, {
                doc: iframeDoc,
                mirror,
                blockClass,
                blockSelector,
                unblockSelector,
                maskAllText,
                maskTextClass,
                unmaskTextClass,
                maskTextSelector,
                unmaskTextSelector,
                skipChild: false,
                inlineStylesheet,
                maskInputOptions,
                maskAttributeFn,
                maskTextFn,
                maskInputFn,
                slimDOMOptions,
                dataURLOptions,
                inlineImages,
                recordCanvas,
                preserveWhiteSpace,
                onSerialize,
                onIframeLoad,
                iframeLoadTimeout,
                onStylesheetLoad,
                stylesheetLoadTimeout,
                keepIframeSrcFn,
                ignoreCSSAttributes
              });
              if (serializedIframeNode) {
                onIframeLoad(
                  n,
                  serializedIframeNode
                );
              }
            }
          },
          iframeLoadTimeout
        );
      }
      if (serializedNode.type === NodeType.Element && serializedNode.tagName === "img" && !n.complete && serializedNode.needBlock) {
        const image = n;
        const updateImageDimensions = () => {
          if (image.isConnected && !image.complete && onBlockedImageLoad) {
            try {
              const rect = image.getBoundingClientRect();
              if (rect.width > 0 && rect.height > 0) {
                onBlockedImageLoad(image, serializedNode, rect);
              }
            } catch (error) {
            }
          }
          image.removeEventListener("load", updateImageDimensions);
        };
        if (image.isConnected) {
          image.addEventListener("load", updateImageDimensions);
        }
      }
      if (serializedNode.type === NodeType.Element && serializedNode.tagName === "link" && typeof serializedNode.attributes.rel === "string" && (serializedNode.attributes.rel === "stylesheet" || serializedNode.attributes.rel === "preload" && typeof serializedNode.attributes.href === "string" && extractFileExtension(serializedNode.attributes.href) === "css")) {
        onceStylesheetLoaded(
          n,
          () => {
            if (onStylesheetLoad) {
              const serializedLinkNode = serializeNodeWithId(n, {
                doc,
                mirror,
                blockClass,
                blockSelector,
                unblockSelector,
                maskAllText,
                maskTextClass,
                unmaskTextClass,
                maskTextSelector,
                unmaskTextSelector,
                skipChild: false,
                inlineStylesheet,
                maskInputOptions,
                maskAttributeFn,
                maskTextFn,
                maskInputFn,
                slimDOMOptions,
                dataURLOptions,
                inlineImages,
                recordCanvas,
                preserveWhiteSpace,
                onSerialize,
                onIframeLoad,
                iframeLoadTimeout,
                onStylesheetLoad,
                stylesheetLoadTimeout,
                keepIframeSrcFn,
                ignoreCSSAttributes
              });
              if (serializedLinkNode) {
                onStylesheetLoad(
                  n,
                  serializedLinkNode
                );
              }
            }
          },
          stylesheetLoadTimeout
        );
      }
      if (serializedNode.type === NodeType.Element) {
        delete serializedNode.needBlock;
      }
      return serializedNode;
    }
    function snapshot(n, options) {
      const {
        mirror = new Mirror(),
        blockClass = "rr-block",
        blockSelector = null,
        unblockSelector = null,
        maskAllText = false,
        maskTextClass = "rr-mask",
        unmaskTextClass = null,
        maskTextSelector = null,
        unmaskTextSelector = null,
        inlineStylesheet = true,
        inlineImages = false,
        recordCanvas = false,
        maskAllInputs = false,
        maskAttributeFn,
        maskTextFn,
        maskInputFn,
        slimDOM = false,
        dataURLOptions,
        preserveWhiteSpace,
        onSerialize,
        onIframeLoad,
        iframeLoadTimeout,
        onBlockedImageLoad,
        onStylesheetLoad,
        stylesheetLoadTimeout,
        keepIframeSrcFn = () => false,
        ignoreCSSAttributes = /* @__PURE__ */ new Set([])
      } = options || {};
      const maskInputOptions = maskAllInputs === true ? {
        color: true,
        date: true,
        "datetime-local": true,
        email: true,
        month: true,
        number: true,
        range: true,
        search: true,
        tel: true,
        text: true,
        time: true,
        url: true,
        week: true,
        hidden: true,
        textarea: true,
        select: true
      } : maskAllInputs === false ? {} : maskAllInputs;
      const slimDOMOptions = slimDOM === true || slimDOM === "all" ? (
        // if true: set of sensible options that should not throw away any information
        {
          script: true,
          comment: true,
          headFavicon: true,
          headWhitespace: true,
          headMetaDescKeywords: slimDOM === "all",
          // destructive
          headMetaSocial: true,
          headMetaRobots: true,
          headMetaHttpEquiv: true,
          headMetaAuthorship: true,
          headMetaVerification: true
        }
      ) : slimDOM === false ? {} : slimDOM;
      return serializeNodeWithId(n, {
        doc: n,
        mirror,
        blockClass,
        blockSelector,
        unblockSelector,
        maskAllText,
        maskTextClass,
        unmaskTextClass,
        maskTextSelector,
        unmaskTextSelector,
        skipChild: false,
        inlineStylesheet,
        maskInputOptions,
        maskAttributeFn,
        maskTextFn,
        maskInputFn,
        slimDOMOptions,
        dataURLOptions,
        inlineImages,
        recordCanvas,
        preserveWhiteSpace,
        onSerialize,
        onIframeLoad,
        iframeLoadTimeout,
        onBlockedImageLoad,
        onStylesheetLoad,
        stylesheetLoadTimeout,
        keepIframeSrcFn,
        newlyAddedElement: false,
        ignoreCSSAttributes
      });
    }
    var MEDIA_SELECTOR = /(max|min)-device-(width|height)/;
    var MEDIA_SELECTOR_GLOBAL = new RegExp(MEDIA_SELECTOR.source, "g");
    var mediaSelectorPlugin = {
      postcssPlugin: "postcss-custom-selectors",
      prepare() {
        return {
          postcssPlugin: "postcss-custom-selectors",
          AtRule: function(atrule) {
            if (atrule.name.toLowerCase() === "media" && atrule.params.match(MEDIA_SELECTOR_GLOBAL)) {
              atrule.params = atrule.params.replace(MEDIA_SELECTOR_GLOBAL, "$1-$2");
            }
          }
        };
      }
    };
    var HOVER_PSEUDO_CLASS = /(\\)?:hover/g;
    function hoverClassSelector(selector) {
      let replaced = false;
      const result = selector.replace(
        HOVER_PSEUDO_CLASS,
        (match, escape) => {
          if (escape) return match;
          replaced = true;
          return ".\\:hover";
        }
      );
      return replaced ? result : null;
    }
    var pseudoClassPlugin = {
      postcssPlugin: "postcss-hover-classes",
      prepare: function() {
        const fixed = /* @__PURE__ */ new WeakSet();
        return {
          Rule: function(rule) {
            if (fixed.has(rule)) {
              return;
            }
            fixed.add(rule);
            rule.selectors.forEach(function(selector) {
              const hoverSelector = hoverClassSelector(selector);
              if (hoverSelector) {
                rule.selector += ",\n" + hoverSelector;
              }
            });
          }
        };
      }
    };
    var tagMap = {
      script: "noscript",
      // camel case svg element tag names
      altglyph: "altGlyph",
      altglyphdef: "altGlyphDef",
      altglyphitem: "altGlyphItem",
      animatecolor: "animateColor",
      animatemotion: "animateMotion",
      animatetransform: "animateTransform",
      clippath: "clipPath",
      feblend: "feBlend",
      fecolormatrix: "feColorMatrix",
      fecomponenttransfer: "feComponentTransfer",
      fecomposite: "feComposite",
      feconvolvematrix: "feConvolveMatrix",
      fediffuselighting: "feDiffuseLighting",
      fedisplacementmap: "feDisplacementMap",
      fedistantlight: "feDistantLight",
      fedropshadow: "feDropShadow",
      feflood: "feFlood",
      fefunca: "feFuncA",
      fefuncb: "feFuncB",
      fefuncg: "feFuncG",
      fefuncr: "feFuncR",
      fegaussianblur: "feGaussianBlur",
      feimage: "feImage",
      femerge: "feMerge",
      femergenode: "feMergeNode",
      femorphology: "feMorphology",
      feoffset: "feOffset",
      fepointlight: "fePointLight",
      fespecularlighting: "feSpecularLighting",
      fespotlight: "feSpotLight",
      fetile: "feTile",
      feturbulence: "feTurbulence",
      foreignobject: "foreignObject",
      glyphref: "glyphRef",
      lineargradient: "linearGradient",
      radialgradient: "radialGradient"
    };
    function getTagName(n) {
      let tagName = tagMap[n.tagName] ? tagMap[n.tagName] : n.tagName;
      if (tagName === "link" && n.attributes._cssText) {
        tagName = "style";
      }
      return tagName;
    }
    var MAX_ADAPT_CSS_LENGTH = 1e6;
    function adaptCssForReplay(cssText, cache) {
      const cachedStyle = cache?.stylesWithHoverClass.get(cssText);
      if (cachedStyle) return cachedStyle;
      if (cssText.length >= MAX_ADAPT_CSS_LENGTH) {
        return cssText;
      }
      let result = cssText;
      try {
        const ast = postcss.postcss([
          mediaSelectorPlugin,
          pseudoClassPlugin
        ]).process(cssText);
        result = ast.css;
      } catch (error) {
        console.warn("Failed to adapt css for replay", error);
      }
      cache?.stylesWithHoverClass.set(cssText, result);
      return result;
    }
    function createCache() {
      const stylesWithHoverClass = /* @__PURE__ */ new Map();
      return {
        stylesWithHoverClass
      };
    }
    function buildNode(n, options) {
      const { doc, hackCss, cache } = options;
      switch (n.type) {
        case NodeType.Document:
          return doc.implementation.createDocument(null, "", null);
        case NodeType.DocumentType:
          return doc.implementation.createDocumentType(
            n.name || "html",
            n.publicId,
            n.systemId
          );
        case NodeType.Element: {
          const tagName = getTagName(n);
          let node;
          if (n.isSVG) {
            node = doc.createElementNS("http://www.w3.org/2000/svg", tagName);
          } else {
            if (
              // If the tag name is a custom element name
              n.isCustom && // If the browser supports custom elements
              doc.defaultView?.customElements && // If the custom element hasn't been defined yet
              !doc.defaultView.customElements.get(n.tagName)
            )
              try {
                doc.defaultView.customElements.define(
                  n.tagName,
                  class extends doc.defaultView.HTMLElement {
                  }
                );
              } catch (e) {
                console.warn("Cannot define custom element", e);
              }
            node = doc.createElement(tagName);
          }
          const specialAttributes = {};
          for (const name in n.attributes) {
            if (!Object.prototype.hasOwnProperty.call(n.attributes, name)) {
              continue;
            }
            let value = n.attributes[name];
            if (tagName === "option" && name === "selected" && value === false) {
              continue;
            }
            if (value === null) {
              continue;
            }
            if (value === true) value = "";
            if (name.startsWith("rr_")) {
              specialAttributes[name] = value;
              continue;
            }
            const isTextarea = tagName === "textarea" && name === "value";
            const isRemoteOrDynamicCss = tagName === "style" && name === "_cssText";
            if (isRemoteOrDynamicCss && hackCss && typeof value === "string") {
              value = adaptCssForReplay(value, cache);
            }
            if ((isTextarea || isRemoteOrDynamicCss) && typeof value === "string") {
              const child = doc.createTextNode(value);
              for (const c of Array.from(node.childNodes)) {
                if (c.nodeType === node.TEXT_NODE) {
                  node.removeChild(c);
                }
              }
              node.appendChild(child);
              continue;
            }
            try {
              if (n.isSVG && name === "xlink:href") {
                node.setAttributeNS(
                  "http://www.w3.org/1999/xlink",
                  name,
                  value.toString()
                );
              } else if (name === "onload" || name === "onclick" || name.substring(0, 7) === "onmouse") {
                node.setAttribute("_" + name, value.toString());
              } else if (tagName === "meta" && n.attributes["http-equiv"] === "Content-Security-Policy" && name === "content") {
                node.setAttribute("csp-content", value.toString());
                continue;
              } else if (tagName === "link" && (n.attributes.rel === "preload" || n.attributes.rel === "modulepreload")) {
              } else if (tagName === "link" && n.attributes.rel === "prefetch" && typeof n.attributes.href === "string" && extractFileExtension(n.attributes.href) === "js") {
              } else if (tagName === "img" && n.attributes.srcset && n.attributes.rr_dataURL) {
                node.setAttribute(
                  "rrweb-original-srcset",
                  n.attributes.srcset
                );
              } else {
                node.setAttribute(name, value.toString());
              }
            } catch (error) {
            }
          }
          for (const name in specialAttributes) {
            const value = specialAttributes[name];
            if (tagName === "canvas" && name === "rr_dataURL") {
              const image = doc.createElement("img");
              image.onload = () => {
                const ctx = node.getContext("2d");
                if (ctx) {
                  ctx.drawImage(image, 0, 0, image.width, image.height);
                }
              };
              image.src = value.toString();
              if (node.RRNodeType)
                node.rr_dataURL = value.toString();
            } else if (tagName === "img" && name === "rr_dataURL") {
              const image = node;
              if (!image.currentSrc.startsWith("data:")) {
                image.setAttribute(
                  "rrweb-original-src",
                  n.attributes.src
                );
                image.src = value.toString();
              }
            }
            if (name === "rr_width") {
              node.style.setProperty("width", value.toString());
            } else if (name === "rr_height") {
              node.style.setProperty("height", value.toString());
            } else if (name === "rr_mediaCurrentTime" && typeof value === "number") {
              node.currentTime = value;
            } else if (name === "rr_mediaState") {
              switch (value) {
                case "played":
                  node.play().catch((e) => console.warn("media playback error", e));
                  break;
                case "paused":
                  node.pause();
                  break;
              }
            }
          }
          if (n.isShadowHost) {
            if (!node.shadowRoot) {
              node.attachShadow({ mode: "open" });
            } else {
              while (node.shadowRoot.firstChild) {
                node.shadowRoot.removeChild(node.shadowRoot.firstChild);
              }
            }
          }
          return node;
        }
        case NodeType.Text:
          return doc.createTextNode(
            n.isStyle && hackCss ? adaptCssForReplay(n.textContent, cache) : n.textContent
          );
        case NodeType.CDATA:
          if (!(doc instanceof XMLDocument)) {
            return null;
          }
          return doc.createCDATASection(n.textContent);
        case NodeType.Comment:
          return doc.createComment(n.textContent);
        default:
          return null;
      }
    }
    function buildNodeWithSN(n, options) {
      const {
        doc,
        mirror,
        skipChild = false,
        hackCss = true,
        afterAppend,
        cache
      } = options;
      if (mirror.has(n.id)) {
        const nodeInMirror = mirror.getNode(n.id);
        const meta = mirror.getMeta(nodeInMirror);
        if (isNodeMetaEqual(meta, n)) return mirror.getNode(n.id);
      }
      let node = buildNode(n, { doc, hackCss, cache });
      if (!node) {
        return null;
      }
      if (n.rootId && mirror.getNode(n.rootId) !== doc) {
        mirror.replace(n.rootId, doc);
      }
      if (n.type === NodeType.Document) {
        doc.close();
        doc.open();
        while (doc.firstChild) {
          doc.removeChild(doc.firstChild);
        }
        if (n.compatMode === "BackCompat" && n.childNodes && n.childNodes[0].type !== NodeType.DocumentType) {
          if (n.childNodes[0].type === NodeType.Element && "xmlns" in n.childNodes[0].attributes && n.childNodes[0].attributes.xmlns === "http://www.w3.org/1999/xhtml") {
            doc.write(
              '<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "">'
            );
          } else {
            doc.write(
              '<!DOCTYPE html PUBLIC "-//W3C//DTD HTML 4.0 Transitional//EN" "">'
            );
          }
        }
        node = doc;
      }
      mirror.add(node, n);
      if ((n.type === NodeType.Document || n.type === NodeType.Element) && !skipChild) {
        for (const childN of n.childNodes) {
          const childNode = buildNodeWithSN(childN, {
            doc,
            mirror,
            skipChild: false,
            hackCss,
            afterAppend,
            cache
          });
          if (!childNode) {
            console.warn("Failed to rebuild", childN);
            continue;
          }
          if (childN.isShadow && isElement(node) && node.shadowRoot) {
            node.shadowRoot.appendChild(childNode);
          } else if (n.type === NodeType.Document && childN.type == NodeType.Element) {
            const htmlElement = childNode;
            let body = null;
            htmlElement.childNodes.forEach((child) => {
              if (child.nodeName === "BODY") body = child;
            });
            if (body) {
              htmlElement.removeChild(body);
              node.appendChild(childNode);
              htmlElement.appendChild(body);
            } else {
              node.appendChild(childNode);
            }
          } else {
            node.appendChild(childNode);
          }
          if (afterAppend) {
            afterAppend(childNode, childN.id);
          }
        }
      }
      return node;
    }
    function visit(mirror, onVisit) {
      function walk(node) {
        onVisit(node);
      }
      for (const id of mirror.getIds()) {
        if (mirror.has(id)) {
          walk(mirror.getNode(id));
        }
      }
    }
    function handleScroll(node, mirror) {
      const n = mirror.getMeta(node);
      if (n?.type !== NodeType.Element) {
        return;
      }
      const el = node;
      for (const name in n.attributes) {
        if (!(Object.prototype.hasOwnProperty.call(n.attributes, name) && name.startsWith("rr_"))) {
          continue;
        }
        const value = n.attributes[name];
        if (name === "rr_scrollLeft") {
          el.scrollLeft = value;
        }
        if (name === "rr_scrollTop") {
          el.scrollTop = value;
        }
      }
    }
    function rebuild(n, options) {
      const {
        doc,
        onVisit,
        hackCss = true,
        afterAppend,
        cache,
        mirror = new Mirror()
      } = options;
      const node = buildNodeWithSN(n, {
        doc,
        mirror,
        skipChild: false,
        hackCss,
        afterAppend,
        cache
      });
      visit(mirror, (visitedNode) => {
        if (onVisit) {
          onVisit(visitedNode);
        }
        handleScroll(visitedNode, mirror);
      });
      return node;
    }
    function on(type, fn, target = document) {
      const options = { capture: true, passive: true };
      target.addEventListener(type, fn, options);
      return () => target.removeEventListener(type, fn, options);
    }
    var DEPARTED_MIRROR_ACCESS_WARNING = "Please stop import mirror directly. Instead of that,\r\nnow you can use replayer.getMirror() to access the mirror instance of a replayer,\r\nor you can use record.mirror to access the mirror instance during recording.";
    var _mirror = {
      map: {},
      getId() {
        console.error(DEPARTED_MIRROR_ACCESS_WARNING);
        return -1;
      },
      getNode() {
        console.error(DEPARTED_MIRROR_ACCESS_WARNING);
        return null;
      },
      removeNodeFromMap() {
        console.error(DEPARTED_MIRROR_ACCESS_WARNING);
      },
      has() {
        console.error(DEPARTED_MIRROR_ACCESS_WARNING);
        return false;
      },
      reset() {
        console.error(DEPARTED_MIRROR_ACCESS_WARNING);
      }
    };
    if (typeof window !== "undefined" && window.Proxy && window.Reflect) {
      _mirror = new Proxy(_mirror, {
        get(target, prop, receiver) {
          if (prop === "map") {
            console.error(DEPARTED_MIRROR_ACCESS_WARNING);
          }
          return Reflect.get(target, prop, receiver);
        }
      });
    }
    function throttle(func, wait, options = {}) {
      let timeout = null;
      let previous = 0;
      return function(...args) {
        const now = Date.now();
        if (!previous && options.leading === false) {
          previous = now;
        }
        const remaining = wait - (now - previous);
        const context = this;
        if (remaining <= 0 || remaining > wait) {
          if (timeout) {
            clearTimeout(timeout);
            timeout = null;
          }
          previous = now;
          func.apply(context, args);
        } else if (!timeout && options.trailing !== false) {
          timeout = setTimeout(() => {
            previous = options.leading === false ? 0 : Date.now();
            timeout = null;
            func.apply(context, args);
          }, remaining);
        }
      };
    }
    function hookSetter(target, key, d, isRevoked, win = window) {
      const original = win.Object.getOwnPropertyDescriptor(target, key);
      win.Object.defineProperty(
        target,
        key,
        isRevoked ? d : {
          set(value) {
            setTimeout(() => {
              d.set.call(this, value);
            }, 0);
            if (original && original.set) {
              original.set.call(this, value);
            }
          }
        }
      );
      return () => hookSetter(target, key, original || {}, true);
    }
    function patch(source, name, replacement) {
      try {
        if (!(name in source)) {
          return () => {
          };
        }
        const original = source[name];
        const wrapped = replacement(original);
        if (typeof wrapped === "function") {
          wrapped.prototype = wrapped.prototype || {};
          Object.defineProperties(wrapped, {
            __rrweb_original__: {
              enumerable: false,
              value: original
            }
          });
        }
        source[name] = wrapped;
        return () => {
          source[name] = original;
        };
      } catch {
        return () => {
        };
      }
    }
    exports2.nowTimestamp = Date.now;
    if (!/* @__PURE__ */ /[1-9][0-9]{12}/.test(Date.now().toString())) {
      exports2.nowTimestamp = () => (/* @__PURE__ */ new Date()).getTime();
    }
    function getWindowScroll(win) {
      const doc = win.document;
      return {
        left: doc.scrollingElement ? doc.scrollingElement.scrollLeft : win.pageXOffset !== void 0 ? win.pageXOffset : doc?.documentElement.scrollLeft || doc?.body?.parentElement?.scrollLeft || doc?.body?.scrollLeft || 0,
        top: doc.scrollingElement ? doc.scrollingElement.scrollTop : win.pageYOffset !== void 0 ? win.pageYOffset : doc?.documentElement.scrollTop || doc?.body?.parentElement?.scrollTop || doc?.body?.scrollTop || 0
      };
    }
    function getWindowHeight() {
      return window.innerHeight || document.documentElement && document.documentElement.clientHeight || document.body && document.body.clientHeight;
    }
    function getWindowWidth() {
      return window.innerWidth || document.documentElement && document.documentElement.clientWidth || document.body && document.body.clientWidth;
    }
    function closestElementOfNode(node) {
      if (!node) {
        return null;
      }
      try {
        const el = node.nodeType === node.ELEMENT_NODE ? node : node.parentElement;
        return el;
      } catch (error) {
        return null;
      }
    }
    function isBlocked(node, blockClass, blockSelector, unblockSelector, checkAncestors) {
      if (!node) {
        return false;
      }
      const el = closestElementOfNode(node);
      if (!el) {
        return false;
      }
      const blockedPredicate = createMatchPredicate(blockClass, blockSelector);
      if (!checkAncestors) {
        const isUnblocked = unblockSelector && el.matches(unblockSelector);
        return blockedPredicate(el) && !isUnblocked;
      }
      const blockDistance = distanceToMatch(el, blockedPredicate);
      let unblockDistance = -1;
      if (blockDistance < 0) {
        return false;
      }
      if (unblockSelector) {
        unblockDistance = distanceToMatch(
          el,
          createMatchPredicate(null, unblockSelector)
        );
      }
      if (blockDistance > -1 && unblockDistance < 0) {
        return true;
      }
      return blockDistance < unblockDistance;
    }
    function isSerialized(n, mirror) {
      return mirror.getId(n) !== -1;
    }
    function isIgnored(n, mirror) {
      return mirror.getId(n) === IGNORED_NODE;
    }
    function isAncestorRemoved(target, mirror) {
      if (isShadowRoot(target)) {
        return false;
      }
      const id = mirror.getId(target);
      if (!mirror.has(id)) {
        return true;
      }
      if (target.parentNode && target.parentNode.nodeType === target.DOCUMENT_NODE) {
        return false;
      }
      if (!target.parentNode) {
        return true;
      }
      return isAncestorRemoved(target.parentNode, mirror);
    }
    function legacy_isTouchEvent(event) {
      return Boolean(event.changedTouches);
    }
    function polyfill(win = window) {
      if ("NodeList" in win && !win.NodeList.prototype.forEach) {
        win.NodeList.prototype.forEach = Array.prototype.forEach;
      }
      if ("DOMTokenList" in win && !win.DOMTokenList.prototype.forEach) {
        win.DOMTokenList.prototype.forEach = Array.prototype.forEach;
      }
      if (!Node.prototype.contains) {
        Node.prototype.contains = (...args) => {
          let node = args[0];
          if (!(0 in args)) {
            throw new TypeError("1 argument is required");
          }
          do {
            if (this === node) {
              return true;
            }
          } while (node = node && node.parentNode);
          return false;
        };
      }
    }
    function queueToResolveTrees(queue) {
      const queueNodeMap = {};
      const putIntoMap = (m, parent) => {
        const nodeInTree = {
          value: m,
          parent,
          children: []
        };
        queueNodeMap[m.node.id] = nodeInTree;
        return nodeInTree;
      };
      const queueNodeTrees = [];
      for (const mutation of queue) {
        const { nextId, parentId } = mutation;
        if (nextId && nextId in queueNodeMap) {
          const nextInTree = queueNodeMap[nextId];
          if (nextInTree.parent) {
            const idx = nextInTree.parent.children.indexOf(nextInTree);
            nextInTree.parent.children.splice(
              idx,
              0,
              putIntoMap(mutation, nextInTree.parent)
            );
          } else {
            const idx = queueNodeTrees.indexOf(nextInTree);
            queueNodeTrees.splice(idx, 0, putIntoMap(mutation, null));
          }
          continue;
        }
        if (parentId in queueNodeMap) {
          const parentInTree = queueNodeMap[parentId];
          parentInTree.children.push(putIntoMap(mutation, parentInTree));
          continue;
        }
        queueNodeTrees.push(putIntoMap(mutation, null));
      }
      return queueNodeTrees;
    }
    function iterateResolveTree(tree, cb) {
      cb(tree.value);
      for (let i2 = tree.children.length - 1; i2 >= 0; i2--) {
        iterateResolveTree(tree.children[i2], cb);
      }
    }
    function isSerializedIframe(n, mirror) {
      return Boolean(n.nodeName === "IFRAME" && mirror.getMeta(n));
    }
    function isSerializedStylesheet(n, mirror) {
      return Boolean(
        n.nodeName === "LINK" && n.nodeType === n.ELEMENT_NODE && n.getAttribute && n.getAttribute("rel") === "stylesheet" && mirror.getMeta(n)
      );
    }
    function getBaseDimension(node, rootIframe) {
      const frameElement = node.ownerDocument?.defaultView?.frameElement;
      if (!frameElement || frameElement === rootIframe) {
        return {
          x: 0,
          y: 0,
          relativeScale: 1,
          absoluteScale: 1
        };
      }
      const frameDimension = frameElement.getBoundingClientRect();
      const frameBaseDimension = getBaseDimension(frameElement, rootIframe);
      const relativeScale = frameDimension.height / frameElement.clientHeight;
      return {
        x: frameDimension.x * frameBaseDimension.relativeScale + frameBaseDimension.x,
        y: frameDimension.y * frameBaseDimension.relativeScale + frameBaseDimension.y,
        relativeScale,
        absoluteScale: frameBaseDimension.absoluteScale * relativeScale
      };
    }
    function hasShadowRoot(n) {
      return Boolean(n?.shadowRoot);
    }
    function getNestedRule(rules, position) {
      const rule = rules[position[0]];
      if (position.length === 1) {
        return rule;
      } else {
        return getNestedRule(
          rule.cssRules[position[1]].cssRules,
          position.slice(2)
        );
      }
    }
    function getPositionsAndIndex(nestedIndex) {
      const positions = [...nestedIndex];
      const index = positions.pop();
      return { positions, index };
    }
    function uniqueTextMutations(mutations) {
      const idSet = /* @__PURE__ */ new Set();
      const uniqueMutations = [];
      for (let i2 = mutations.length; i2--; ) {
        const mutation = mutations[i2];
        if (!idSet.has(mutation.id)) {
          uniqueMutations.push(mutation);
          idSet.add(mutation.id);
        }
      }
      return uniqueMutations;
    }
    var StyleSheetMirror = class {
      constructor() {
        this.id = 1;
        this.styleIDMap = /* @__PURE__ */ new WeakMap();
        this.idStyleMap = /* @__PURE__ */ new Map();
      }
      getId(stylesheet) {
        return this.styleIDMap.get(stylesheet) ?? -1;
      }
      has(stylesheet) {
        return this.styleIDMap.has(stylesheet);
      }
      /**
       * @returns If the stylesheet is in the mirror, returns the id of the stylesheet. If not, return the new assigned id.
       */
      add(stylesheet, id) {
        if (this.has(stylesheet)) return this.getId(stylesheet);
        let newId;
        if (id === void 0) {
          newId = this.id++;
        } else newId = id;
        this.styleIDMap.set(stylesheet, newId);
        this.idStyleMap.set(newId, stylesheet);
        return newId;
      }
      getStyle(id) {
        return this.idStyleMap.get(id) || null;
      }
      reset() {
        this.styleIDMap = /* @__PURE__ */ new WeakMap();
        this.idStyleMap = /* @__PURE__ */ new Map();
        this.id = 1;
      }
      generateId() {
        return this.id++;
      }
    };
    function getShadowHost(n) {
      let shadowHost = null;
      if (n.getRootNode?.()?.nodeType === Node.DOCUMENT_FRAGMENT_NODE && n.getRootNode().host)
        shadowHost = n.getRootNode().host;
      return shadowHost;
    }
    function getRootShadowHost(n) {
      let rootShadowHost = n;
      let shadowHost;
      while (shadowHost = getShadowHost(rootShadowHost))
        rootShadowHost = shadowHost;
      return rootShadowHost;
    }
    function shadowHostInDom(n) {
      const doc = n.ownerDocument;
      if (!doc) return false;
      const shadowHost = getRootShadowHost(n);
      return doc.contains(shadowHost);
    }
    function inDom(n) {
      const doc = n.ownerDocument;
      if (!doc) return false;
      return doc.contains(n) || shadowHostInDom(n);
    }
    var cachedImplementations = {};
    function getImplementation(name) {
      const cached = cachedImplementations[name];
      if (cached) {
        return cached;
      }
      const windowImpl = window[name].bind(window);
      let impl = windowImpl;
      const document2 = window.document;
      if (document2 && typeof document2.createElement === "function") {
        try {
          const sandbox = document2.createElement("iframe");
          sandbox.hidden = true;
          document2.head.appendChild(sandbox);
          const contentWindow = sandbox.contentWindow;
          if (contentWindow && contentWindow[name]) {
            const sandboxImpl = contentWindow[name].bind(window);
            impl = (...args) => {
              try {
                return sandboxImpl(...args);
              } catch {
                cachedImplementations[name] = windowImpl;
                return windowImpl(...args);
              }
            };
          }
          document2.head.removeChild(sandbox);
        } catch (e) {
        }
      }
      return cachedImplementations[name] = impl;
    }
    function onRequestAnimationFrame(...rest) {
      return getImplementation("requestAnimationFrame")(...rest);
    }
    function setTimeout(...rest) {
      return getImplementation("setTimeout")(...rest);
    }
    function clearTimeout(...rest) {
      return getImplementation("clearTimeout")(...rest);
    }
    function runAll(handlers) {
      const errors = [];
      for (const handler of handlers) {
        try {
          handler();
        } catch (error) {
          errors.push(error);
        }
      }
      return errors;
    }
    var utils = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
      __proto__: null,
      StyleSheetMirror,
      get _mirror() {
        return _mirror;
      },
      clearTimeout,
      closestElementOfNode,
      getBaseDimension,
      getNestedRule,
      getPositionsAndIndex,
      getRootShadowHost,
      getShadowHost,
      getWindowHeight,
      getWindowScroll,
      getWindowWidth,
      hasShadowRoot,
      hookSetter,
      inDom,
      isAncestorRemoved,
      isBlocked,
      isIgnored,
      isSerialized,
      isSerializedIframe,
      isSerializedStylesheet,
      iterateResolveTree,
      legacy_isTouchEvent,
      get nowTimestamp() {
        return exports2.nowTimestamp;
      },
      on,
      onRequestAnimationFrame,
      patch,
      polyfill,
      queueToResolveTrees,
      runAll,
      setTimeout,
      shadowHostInDom,
      throttle,
      uniqueTextMutations
    }, Symbol.toStringTag, { value: "Module" }));
    var EventType = /* @__PURE__ */ ((EventType2) => {
      EventType2[EventType2["DomContentLoaded"] = 0] = "DomContentLoaded";
      EventType2[EventType2["Load"] = 1] = "Load";
      EventType2[EventType2["FullSnapshot"] = 2] = "FullSnapshot";
      EventType2[EventType2["IncrementalSnapshot"] = 3] = "IncrementalSnapshot";
      EventType2[EventType2["Meta"] = 4] = "Meta";
      EventType2[EventType2["Custom"] = 5] = "Custom";
      EventType2[EventType2["Plugin"] = 6] = "Plugin";
      return EventType2;
    })(EventType || {});
    var IncrementalSource = /* @__PURE__ */ ((IncrementalSource2) => {
      IncrementalSource2[IncrementalSource2["Mutation"] = 0] = "Mutation";
      IncrementalSource2[IncrementalSource2["MouseMove"] = 1] = "MouseMove";
      IncrementalSource2[IncrementalSource2["MouseInteraction"] = 2] = "MouseInteraction";
      IncrementalSource2[IncrementalSource2["Scroll"] = 3] = "Scroll";
      IncrementalSource2[IncrementalSource2["ViewportResize"] = 4] = "ViewportResize";
      IncrementalSource2[IncrementalSource2["Input"] = 5] = "Input";
      IncrementalSource2[IncrementalSource2["TouchMove"] = 6] = "TouchMove";
      IncrementalSource2[IncrementalSource2["MediaInteraction"] = 7] = "MediaInteraction";
      IncrementalSource2[IncrementalSource2["StyleSheetRule"] = 8] = "StyleSheetRule";
      IncrementalSource2[IncrementalSource2["CanvasMutation"] = 9] = "CanvasMutation";
      IncrementalSource2[IncrementalSource2["Font"] = 10] = "Font";
      IncrementalSource2[IncrementalSource2["Log"] = 11] = "Log";
      IncrementalSource2[IncrementalSource2["Drag"] = 12] = "Drag";
      IncrementalSource2[IncrementalSource2["StyleDeclaration"] = 13] = "StyleDeclaration";
      IncrementalSource2[IncrementalSource2["Selection"] = 14] = "Selection";
      IncrementalSource2[IncrementalSource2["AdoptedStyleSheet"] = 15] = "AdoptedStyleSheet";
      IncrementalSource2[IncrementalSource2["CustomElement"] = 16] = "CustomElement";
      return IncrementalSource2;
    })(IncrementalSource || {});
    var MouseInteractions = /* @__PURE__ */ ((MouseInteractions2) => {
      MouseInteractions2[MouseInteractions2["MouseUp"] = 0] = "MouseUp";
      MouseInteractions2[MouseInteractions2["MouseDown"] = 1] = "MouseDown";
      MouseInteractions2[MouseInteractions2["Click"] = 2] = "Click";
      MouseInteractions2[MouseInteractions2["ContextMenu"] = 3] = "ContextMenu";
      MouseInteractions2[MouseInteractions2["DblClick"] = 4] = "DblClick";
      MouseInteractions2[MouseInteractions2["Focus"] = 5] = "Focus";
      MouseInteractions2[MouseInteractions2["Blur"] = 6] = "Blur";
      MouseInteractions2[MouseInteractions2["TouchStart"] = 7] = "TouchStart";
      MouseInteractions2[MouseInteractions2["TouchMove_Departed"] = 8] = "TouchMove_Departed";
      MouseInteractions2[MouseInteractions2["TouchEnd"] = 9] = "TouchEnd";
      MouseInteractions2[MouseInteractions2["TouchCancel"] = 10] = "TouchCancel";
      return MouseInteractions2;
    })(MouseInteractions || {});
    var PointerTypes = /* @__PURE__ */ ((PointerTypes2) => {
      PointerTypes2[PointerTypes2["Mouse"] = 0] = "Mouse";
      PointerTypes2[PointerTypes2["Pen"] = 1] = "Pen";
      PointerTypes2[PointerTypes2["Touch"] = 2] = "Touch";
      return PointerTypes2;
    })(PointerTypes || {});
    var CanvasContext = /* @__PURE__ */ ((CanvasContext2) => {
      CanvasContext2[CanvasContext2["2D"] = 0] = "2D";
      CanvasContext2[CanvasContext2["WebGL"] = 1] = "WebGL";
      CanvasContext2[CanvasContext2["WebGL2"] = 2] = "WebGL2";
      return CanvasContext2;
    })(CanvasContext || {});
    var MediaInteractions = /* @__PURE__ */ ((MediaInteractions2) => {
      MediaInteractions2[MediaInteractions2["Play"] = 0] = "Play";
      MediaInteractions2[MediaInteractions2["Pause"] = 1] = "Pause";
      MediaInteractions2[MediaInteractions2["Seeked"] = 2] = "Seeked";
      MediaInteractions2[MediaInteractions2["VolumeChange"] = 3] = "VolumeChange";
      MediaInteractions2[MediaInteractions2["RateChange"] = 4] = "RateChange";
      return MediaInteractions2;
    })(MediaInteractions || {});
    var ReplayerEvents = /* @__PURE__ */ ((ReplayerEvents2) => {
      ReplayerEvents2["Start"] = "start";
      ReplayerEvents2["Pause"] = "pause";
      ReplayerEvents2["Resume"] = "resume";
      ReplayerEvents2["Resize"] = "resize";
      ReplayerEvents2["Finish"] = "finish";
      ReplayerEvents2["FullsnapshotRebuilded"] = "fullsnapshot-rebuilded";
      ReplayerEvents2["LoadStylesheetStart"] = "load-stylesheet-start";
      ReplayerEvents2["LoadStylesheetEnd"] = "load-stylesheet-end";
      ReplayerEvents2["SkipStart"] = "skip-start";
      ReplayerEvents2["SkipEnd"] = "skip-end";
      ReplayerEvents2["MouseInteraction"] = "mouse-interaction";
      ReplayerEvents2["EventCast"] = "event-cast";
      ReplayerEvents2["CustomEvent"] = "custom-event";
      ReplayerEvents2["Flush"] = "flush";
      ReplayerEvents2["StateChange"] = "state-change";
      ReplayerEvents2["PlayBack"] = "play-back";
      ReplayerEvents2["Destroy"] = "destroy";
      return ReplayerEvents2;
    })(ReplayerEvents || {});
    var errorHandler;
    function registerErrorHandler(handler) {
      errorHandler = handler;
    }
    function unregisterErrorHandler() {
      errorHandler = void 0;
    }
    var callbackWrapper = (cb) => {
      if (!errorHandler) {
        return cb;
      }
      const rrwebWrapped = ((...rest) => {
        try {
          return cb(...rest);
        } catch (error) {
          if (errorHandler && errorHandler(error) === true) {
            return () => {
            };
          }
          throw error;
        }
      });
      return rrwebWrapped;
    };
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var lookup = typeof Uint8Array === "undefined" ? [] : new Uint8Array(256);
    for (i = 0; i < chars.length; i++) {
      lookup[chars.charCodeAt(i)] = i;
    }
    var i;
    var encode = function(arraybuffer) {
      var bytes = new Uint8Array(arraybuffer), i2, len = bytes.length, base64 = "";
      for (i2 = 0; i2 < len; i2 += 3) {
        base64 += chars[bytes[i2] >> 2];
        base64 += chars[(bytes[i2] & 3) << 4 | bytes[i2 + 1] >> 4];
        base64 += chars[(bytes[i2 + 1] & 15) << 2 | bytes[i2 + 2] >> 6];
        base64 += chars[bytes[i2 + 2] & 63];
      }
      if (len % 3 === 2) {
        base64 = base64.substring(0, base64.length - 1) + "=";
      } else if (len % 3 === 1) {
        base64 = base64.substring(0, base64.length - 2) + "==";
      }
      return base64;
    };
    var decode = function(base64) {
      var bufferLength = base64.length * 0.75, len = base64.length, i2, p = 0, encoded1, encoded2, encoded3, encoded4;
      if (base64[base64.length - 1] === "=") {
        bufferLength--;
        if (base64[base64.length - 2] === "=") {
          bufferLength--;
        }
      }
      var arraybuffer = new ArrayBuffer(bufferLength), bytes = new Uint8Array(arraybuffer);
      for (i2 = 0; i2 < len; i2 += 4) {
        encoded1 = lookup[base64.charCodeAt(i2)];
        encoded2 = lookup[base64.charCodeAt(i2 + 1)];
        encoded3 = lookup[base64.charCodeAt(i2 + 2)];
        encoded4 = lookup[base64.charCodeAt(i2 + 3)];
        bytes[p++] = encoded1 << 2 | encoded2 >> 4;
        bytes[p++] = (encoded2 & 15) << 4 | encoded3 >> 2;
        bytes[p++] = (encoded3 & 3) << 6 | encoded4 & 63;
      }
      return arraybuffer;
    };
    var canvasVarMap = /* @__PURE__ */ new Map();
    function variableListFor(ctx, ctor) {
      let contextMap = canvasVarMap.get(ctx);
      if (!contextMap) {
        contextMap = /* @__PURE__ */ new Map();
        canvasVarMap.set(ctx, contextMap);
      }
      if (!contextMap.has(ctor)) {
        contextMap.set(ctor, []);
      }
      return contextMap.get(ctor);
    }
    var saveWebGLVar = (value, win, ctx) => {
      if (!value || !(isInstanceOfWebGLObject(value, win) || typeof value === "object"))
        return;
      const name = value.constructor.name;
      const list = variableListFor(ctx, name);
      let index = list.indexOf(value);
      if (index === -1) {
        index = list.length;
        list.push(value);
      }
      return index;
    };
    function serializeArg(value, win, ctx) {
      if (value instanceof Array) {
        return value.map((arg) => serializeArg(arg, win, ctx));
      } else if (value === null) {
        return value;
      } else if (value instanceof Float32Array || value instanceof Float64Array || value instanceof Int32Array || value instanceof Uint32Array || value instanceof Uint8Array || value instanceof Uint16Array || value instanceof Int16Array || value instanceof Int8Array || value instanceof Uint8ClampedArray) {
        const name = value.constructor.name;
        return {
          rr_type: name,
          args: [Object.values(value)]
        };
      } else if (
        // SharedArrayBuffer disabled on most browsers due to spectre.
        // More info: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer/SharedArrayBuffer
        // value instanceof SharedArrayBuffer ||
        value instanceof ArrayBuffer
      ) {
        const name = value.constructor.name;
        const base64 = encode(value);
        return {
          rr_type: name,
          base64
        };
      } else if (value instanceof DataView) {
        const name = value.constructor.name;
        return {
          rr_type: name,
          args: [
            serializeArg(value.buffer, win, ctx),
            value.byteOffset,
            value.byteLength
          ]
        };
      } else if (value instanceof HTMLImageElement) {
        const name = value.constructor.name;
        const { src } = value;
        return {
          rr_type: name,
          src
        };
      } else if (value instanceof HTMLCanvasElement) {
        const name = "HTMLImageElement";
        const src = value.toDataURL();
        return {
          rr_type: name,
          src
        };
      } else if (value instanceof ImageData) {
        const name = value.constructor.name;
        return {
          rr_type: name,
          args: [serializeArg(value.data, win, ctx), value.width, value.height]
        };
      } else if (isInstanceOfWebGLObject(value, win) || typeof value === "object") {
        const name = value.constructor.name;
        const index = saveWebGLVar(value, win, ctx);
        return {
          rr_type: name,
          index
        };
      }
      return value;
    }
    var serializeArgs = (args, win, ctx) => {
      return args.map((arg) => serializeArg(arg, win, ctx));
    };
    var isInstanceOfWebGLObject = (value, win) => {
      const webGLConstructorNames = [
        "WebGLActiveInfo",
        "WebGLBuffer",
        "WebGLFramebuffer",
        "WebGLProgram",
        "WebGLRenderbuffer",
        "WebGLShader",
        "WebGLShaderPrecisionFormat",
        "WebGLTexture",
        "WebGLUniformLocation",
        "WebGLVertexArrayObject",
        // In old Chrome versions, value won't be an instanceof WebGLVertexArrayObject.
        "WebGLVertexArrayObjectOES"
      ];
      const supportedWebGLConstructorNames = webGLConstructorNames.filter(
        (name) => typeof win[name] === "function"
      );
      return Boolean(
        supportedWebGLConstructorNames.find(
          (name) => value instanceof win[name]
        )
      );
    };
    function initCanvas2DMutationObserver(cb, win, blockClass, blockSelector, unblockSelector) {
      const handlers = [];
      const props2D = Object.getOwnPropertyNames(
        win.CanvasRenderingContext2D.prototype
      );
      for (const prop of props2D) {
        try {
          if (typeof win.CanvasRenderingContext2D.prototype[prop] !== "function") {
            continue;
          }
          const restoreHandler = patch(
            win.CanvasRenderingContext2D.prototype,
            prop,
            function(original) {
              return function(...args) {
                if (!isBlocked(
                  this.canvas,
                  blockClass,
                  blockSelector,
                  unblockSelector,
                  true
                )) {
                  setTimeout(() => {
                    const recordArgs = serializeArgs(args, win, this);
                    cb(this.canvas, {
                      type: CanvasContext["2D"],
                      property: prop,
                      args: recordArgs
                    });
                  }, 0);
                }
                return original.apply(this, args);
              };
            }
          );
          handlers.push(restoreHandler);
        } catch {
          const hookHandler = hookSetter(
            win.CanvasRenderingContext2D.prototype,
            prop,
            {
              set(v) {
                cb(this.canvas, {
                  type: CanvasContext["2D"],
                  property: prop,
                  args: [v],
                  setter: true
                });
              }
            }
          );
          handlers.push(hookHandler);
        }
      }
      return () => {
        handlers.forEach((h) => h());
      };
    }
    var NON_DRAWING_METHODS = /* @__PURE__ */ new Set([
      // path building; pixels only change on fill/stroke
      "beginPath",
      "closePath",
      "moveTo",
      "lineTo",
      "arc",
      "arcTo",
      "ellipse",
      "bezierCurveTo",
      "quadraticCurveTo",
      "rect",
      "roundRect",
      // state and transforms
      "save",
      "restore",
      "translate",
      "rotate",
      "scale",
      "transform",
      "setTransform",
      "resetTransform",
      "setLineDash",
      "clip",
      // reads and factories
      "getImageData",
      "measureText",
      "isPointInPath",
      "isPointInStroke",
      "getTransform",
      "getLineDash",
      "getContextAttributes",
      "isContextLost",
      "createLinearGradient",
      "createRadialGradient",
      "createConicGradient",
      "createPattern",
      "createImageData"
    ]);
    function initCanvas2DDrawObserver(onDraw, lastDrawn, win) {
      const handlers = [];
      const prototype = win.CanvasRenderingContext2D.prototype;
      for (const prop of Object.getOwnPropertyNames(prototype)) {
        if (NON_DRAWING_METHODS.has(prop)) {
          continue;
        }
        try {
          if (typeof prototype[prop] !== "function") {
            continue;
          }
          handlers.push(
            patch(
              prototype,
              prop,
              function(original) {
                return function() {
                  const canvas = this.canvas;
                  if (canvas && canvas !== lastDrawn.canvas) {
                    lastDrawn.canvas = canvas;
                    onDraw(canvas);
                  }
                  return original.apply(this, arguments);
                };
              }
            )
          );
        } catch {
        }
      }
      return () => {
        handlers.forEach((h) => h());
      };
    }
    function getNormalizedContextName(contextType) {
      return contextType === "experimental-webgl" ? "webgl" : contextType;
    }
    function initCanvasContextObserver(win, blockClass, blockSelector, unblockSelector, setPreserveDrawingBufferToTrue) {
      const handlers = [];
      try {
        const restoreHandler = patch(
          win.HTMLCanvasElement.prototype,
          "getContext",
          function(original) {
            return function(contextType, ...args) {
              if (!isBlocked(this, blockClass, blockSelector, unblockSelector, true)) {
                const ctxName = getNormalizedContextName(contextType);
                if (!("__context" in this)) this.__context = ctxName;
                if (setPreserveDrawingBufferToTrue && ["webgl", "webgl2"].includes(ctxName)) {
                  if (args[0] && typeof args[0] === "object") {
                    const contextAttributes = args[0];
                    if (!contextAttributes.preserveDrawingBuffer) {
                      contextAttributes.preserveDrawingBuffer = true;
                    }
                  } else {
                    args.splice(0, 1, {
                      preserveDrawingBuffer: true
                    });
                  }
                }
              }
              return original.apply(this, [contextType, ...args]);
            };
          }
        );
        handlers.push(restoreHandler);
      } catch {
        console.error("failed to patch HTMLCanvasElement.prototype.getContext");
      }
      return () => {
        handlers.forEach((h) => h());
      };
    }
    function patchGLPrototype(prototype, type, cb, blockClass, blockSelector, unblockSelector, _mirror2, win) {
      const handlers = [];
      const props = Object.getOwnPropertyNames(prototype);
      for (const prop of props) {
        if (
          //prop.startsWith('get') ||  // e.g. getProgramParameter, but too risky
          [
            "isContextLost",
            "canvas",
            "drawingBufferWidth",
            "drawingBufferHeight"
          ].includes(prop)
        ) {
          continue;
        }
        try {
          if (typeof prototype[prop] !== "function") {
            continue;
          }
          const restoreHandler = patch(
            prototype,
            prop,
            function(original) {
              return function(...args) {
                const result = original.apply(this, args);
                saveWebGLVar(result, win, this);
                if ("tagName" in this.canvas && !isBlocked(
                  this.canvas,
                  blockClass,
                  blockSelector,
                  unblockSelector,
                  true
                )) {
                  const recordArgs = serializeArgs(args, win, this);
                  const mutation = {
                    type,
                    property: prop,
                    args: recordArgs
                  };
                  cb(this.canvas, mutation);
                }
                return result;
              };
            }
          );
          handlers.push(restoreHandler);
        } catch {
          const hookHandler = hookSetter(prototype, prop, {
            set(v) {
              cb(this.canvas, {
                type,
                property: prop,
                args: [v],
                setter: true
              });
            }
          });
          handlers.push(hookHandler);
        }
      }
      return handlers;
    }
    function initCanvasWebGLMutationObserver(cb, win, blockClass, blockSelector, unblockSelector, mirror) {
      const handlers = [];
      handlers.push(
        ...patchGLPrototype(
          win.WebGLRenderingContext.prototype,
          CanvasContext.WebGL,
          cb,
          blockClass,
          blockSelector,
          unblockSelector,
          mirror,
          win
        )
      );
      if (typeof win.WebGL2RenderingContext !== "undefined") {
        handlers.push(
          ...patchGLPrototype(
            win.WebGL2RenderingContext.prototype,
            CanvasContext.WebGL2,
            cb,
            blockClass,
            blockSelector,
            unblockSelector,
            mirror,
            win
          )
        );
      }
      return () => {
        handlers.forEach((h) => h());
      };
    }
    var r = `for(var e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",t="undefined"==typeof Uint8Array?[]:new Uint8Array(256),a=0;a<64;a++)t[e.charCodeAt(a)]=a;var n=function(t){var a,n=new Uint8Array(t),r=n.length,s="";for(a=0;a<r;a+=3)s+=e[n[a]>>2],s+=e[(3&n[a])<<4|n[a+1]>>4],s+=e[(15&n[a+1])<<2|n[a+2]>>6],s+=e[63&n[a+2]];return r%3==2?s=s.substring(0,s.length-1)+"=":r%3==1&&(s=s.substring(0,s.length-2)+"=="),s};const r=new Map,s=new Map;const i=self;i.onmessage=async function(e){if(!("OffscreenCanvas"in globalThis))return i.postMessage({id:e.data.id});{const{id:t,bitmap:a,width:o,height:f,maxCanvasSize:c,dataURLOptions:g}=e.data,u=async function(e,t,a){const r=e+"-"+t;if("OffscreenCanvas"in globalThis){if(s.has(r))return s.get(r);const i=new OffscreenCanvas(e,t);i.getContext("2d");const o=await i.convertToBlob(a),f=await o.arrayBuffer(),c=n(f);return s.set(r,c),c}return""}(o,f,g),[h,d]=function(e,t,a){if(!a)return[e,t];const[n,r]=a;if(e<=n&&t<=r)return[e,t];let s=e,i=t;return s>n&&(i=Math.floor(n*t/e),s=n),i>r&&(s=Math.floor(r*e/t),i=r),[s,i]}(o,f,c),l=new OffscreenCanvas(h,d),w=l.getContext("bitmaprenderer"),p=h===o&&d===f?a:await createImageBitmap(a,{resizeWidth:h,resizeHeight:d,resizeQuality:"low"});w?.transferFromImageBitmap(p),a.close();const y=await l.convertToBlob(g),v=y.type,b=await y.arrayBuffer(),m=n(b);if(p.close(),!r.has(t)&&await u===m)return r.set(t,m),i.postMessage({id:t});if(r.get(t)===m)return i.postMessage({id:t});i.postMessage({id:t,type:v,base64:m,width:o,height:f}),r.set(t,m)}};`;
    function t() {
      const t2 = new Blob([r]);
      return URL.createObjectURL(t2);
    }
    var CanvasManagerNoop = class {
      reset() {
      }
      freeze() {
      }
      unfreeze() {
      }
      lock() {
      }
      unlock() {
      }
      snapshot() {
      }
      addWindow() {
      }
      addShadowRoot() {
      }
      resetShadowRoots() {
      }
    };
    var CanvasManager = class {
      constructor(options) {
        this.pendingCanvasMutations = /* @__PURE__ */ new Map();
        this.rafStamps = { latestId: 0, invokeId: null };
        this.shadowDoms = /* @__PURE__ */ new Set();
        this.windowsSet = /* @__PURE__ */ new WeakSet();
        this.windows = [];
        this.restoreHandlers = [];
        this.frozen = false;
        this.locked = false;
        this.snapshotInProgressMap = /* @__PURE__ */ new Map();
        this.worker = null;
        this.lastSnapshotTime = 0;
        this.canvas2DState = /* @__PURE__ */ new WeakMap();
        this.lastDrawnCanvas = { canvas: null };
        this.processMutation = (target, mutation) => {
          const newFrame = this.rafStamps.invokeId && this.rafStamps.latestId !== this.rafStamps.invokeId;
          if (newFrame || !this.rafStamps.invokeId)
            this.rafStamps.invokeId = this.rafStamps.latestId;
          if (!this.pendingCanvasMutations.has(target)) {
            this.pendingCanvasMutations.set(target, []);
          }
          this.pendingCanvasMutations.get(target).push(mutation);
        };
        const {
          enableManualSnapshot,
          sampling = "all",
          win,
          recordCanvas,
          errorHandler: errorHandler2
        } = options;
        options.sampling = sampling;
        this.mutationCb = options.mutationCb;
        this.mirror = options.mirror;
        this.options = options;
        if (errorHandler2) {
          registerErrorHandler(errorHandler2);
        }
        if (recordCanvas && typeof sampling === "number" || enableManualSnapshot) {
          this.worker = this.initFPSWorker();
        }
        this.addWindow(win);
        if (enableManualSnapshot) {
          return;
        }
        callbackWrapper(() => {
          if (recordCanvas && sampling === "all") {
            this.startRAFTimestamping();
            this.startPendingCanvasMutationFlusher();
          }
          if (recordCanvas && typeof sampling === "number") {
            this.initCanvasFPSObserver();
          }
        })();
      }
      reset() {
        this.pendingCanvasMutations.clear();
        this.restoreHandlers.forEach((handler) => {
          try {
            handler();
          } catch (e) {
          }
        });
        this.restoreHandlers = [];
        this.windowsSet = /* @__PURE__ */ new WeakSet();
        this.windows = [];
        this.shadowDoms = /* @__PURE__ */ new Set();
        this.worker?.terminate();
        this.worker = null;
        this.snapshotInProgressMap = /* @__PURE__ */ new Map();
      }
      freeze() {
        this.frozen = true;
      }
      unfreeze() {
        this.frozen = false;
      }
      lock() {
        this.locked = true;
      }
      unlock() {
        this.locked = false;
      }
      addWindow(win) {
        const {
          sampling = "all",
          blockClass,
          blockSelector,
          unblockSelector,
          recordCanvas,
          enableManualSnapshot
        } = this.options;
        if (this.windowsSet.has(win)) return;
        if (enableManualSnapshot) {
          this.windowsSet.add(win);
          this.windows.push(new WeakRef(win));
          return;
        }
        callbackWrapper(() => {
          if (recordCanvas && sampling === "all") {
            this.initCanvasMutationObserver(
              win,
              blockClass,
              blockSelector,
              unblockSelector
            );
          }
          if (recordCanvas && typeof sampling === "number") {
            const canvasContextReset = initCanvasContextObserver(
              win,
              blockClass,
              blockSelector,
              unblockSelector,
              true
            );
            const canvas2DDrawReset = initCanvas2DDrawObserver(
              (canvas) => {
                const state = this.canvas2DState.get(canvas);
                if (state) {
                  state.dirty = true;
                } else {
                  this.canvas2DState.set(canvas, {
                    dirty: true,
                    width: 0,
                    height: 0
                  });
                }
              },
              this.lastDrawnCanvas,
              win
            );
            this.restoreHandlers.push(() => {
              canvasContextReset();
              canvas2DDrawReset();
            });
          }
        })();
        this.windowsSet.add(win);
        this.windows.push(new WeakRef(win));
      }
      addShadowRoot(shadowRoot) {
        this.shadowDoms.add(new WeakRef(shadowRoot));
      }
      resetShadowRoots() {
        this.shadowDoms = /* @__PURE__ */ new Set();
      }
      snapshot(canvasElement, options) {
        if (options?.skipRequestAnimationFrame) {
          this.takeSnapshot(performance.now(), canvasElement);
          return;
        }
        onRequestAnimationFrame(
          (timestamp) => this.takeSnapshot(timestamp, canvasElement)
        );
      }
      initFPSWorker() {
        const { getTrustedScriptURL } = this.options;
        const workerUrl = t();
        const worker = new Worker(
          getTrustedScriptURL ? getTrustedScriptURL(workerUrl) : workerUrl
        );
        worker.onmessage = (e) => {
          const data = e.data;
          const { id } = data;
          this.snapshotInProgressMap.set(id, false);
          if (!("base64" in data)) return;
          const { base64, type, width, height } = data;
          this.mutationCb({
            id,
            type: CanvasContext["2D"],
            commands: [
              {
                property: "clearRect",
                // wipe canvas
                args: [0, 0, width, height]
              },
              {
                property: "drawImage",
                // draws (semi-transparent) image
                args: [
                  {
                    rr_type: "ImageBitmap",
                    args: [
                      {
                        rr_type: "Blob",
                        data: [{ rr_type: "ArrayBuffer", base64 }],
                        type
                      }
                    ]
                  },
                  0,
                  0,
                  // The below args are needed if we enforce a max size, we want to
                  // retain the original size when drawing the image (which should be smaller)
                  width,
                  height
                ]
              }
            ]
          });
        };
        return worker;
      }
      initCanvasFPSObserver() {
        let rafId;
        if (!this.windows.length && !this.shadowDoms.size) {
          return;
        }
        const rafCallback = (timestamp) => {
          this.takeSnapshot(timestamp, void 0, true);
          rafId = onRequestAnimationFrame(rafCallback);
        };
        rafId = onRequestAnimationFrame(rafCallback);
        this.restoreHandlers.push(() => {
          if (rafId) {
            cancelAnimationFrame(rafId);
          }
        });
      }
      initCanvasMutationObserver(win, blockClass, blockSelector, unblockSelector) {
        const canvasContextReset = initCanvasContextObserver(
          win,
          blockClass,
          blockSelector,
          unblockSelector,
          false
        );
        const canvas2DReset = initCanvas2DMutationObserver(
          this.processMutation.bind(this),
          win,
          blockClass,
          blockSelector,
          unblockSelector
        );
        const canvasWebGL1and2Reset = initCanvasWebGLMutationObserver(
          this.processMutation.bind(this),
          win,
          blockClass,
          blockSelector,
          unblockSelector,
          this.mirror
        );
        this.restoreHandlers.push(() => {
          canvasContextReset();
          canvas2DReset();
          canvasWebGL1and2Reset();
        });
      }
      /**
       * Returns all `canvas` elements that are not blocked by the given selectors. Searches all windows and shadow roots.
       */
      getCanvasElements(blockClass, blockSelector, unblockSelector) {
        const matchedCanvas = [];
        const searchCanvas = (root) => {
          root.querySelectorAll("canvas").forEach((canvas) => {
            if (!isBlocked(canvas, blockClass, blockSelector, unblockSelector, true)) {
              matchedCanvas.push(canvas);
            }
          });
        };
        for (const item of this.windows) {
          const window2 = item.deref();
          let _document;
          try {
            _document = window2 && window2.document;
          } catch {
          }
          if (_document) {
            searchCanvas(_document);
          }
        }
        for (const item of this.shadowDoms) {
          const shadowRoot = item.deref();
          if (shadowRoot) {
            searchCanvas(shadowRoot);
          }
        }
        return matchedCanvas;
      }
      /**
       * Takes a snapshot of the provided canvas element, or will search all windows/shadow roots for canvases. Will self-throttle based on `options.sampling`.
       *
       * With `skipUnchanged`, canvases that are hidden or were neither drawn to nor
       * resized since their last snapshot are skipped. Only the sampling loop sets
       * it: it samples again later, while a manual `snapshot()` does not.
       *
       * @returns `true` if the snapshot was taken, `false` if it was throttled.
       */
      takeSnapshot(timestamp, canvasElement, skipUnchanged = false) {
        const {
          sampling,
          blockClass,
          blockSelector,
          unblockSelector,
          dataURLOptions,
          maxCanvasSize
        } = this.options;
        const fps = sampling === "all" ? 2 : sampling || 2;
        const timeBetweenSnapshots = 1e3 / fps;
        const shouldThrottle = this.lastSnapshotTime && timestamp - this.lastSnapshotTime < timeBetweenSnapshots;
        if (shouldThrottle) {
          return false;
        }
        this.lastSnapshotTime = timestamp;
        const canvases = canvasElement ? [canvasElement] : this.getCanvasElements(blockClass, blockSelector, unblockSelector);
        canvases.forEach((canvas) => {
          const id = this.mirror.getId(canvas);
          if (!canvas.width || !canvas.height) {
            const state = this.canvas2DState.get(canvas);
            if (state) {
              state.dirty = true;
            }
          }
          if (!this.mirror.hasNode(canvas) || !canvas.width || !canvas.height || this.snapshotInProgressMap.get(id)) {
            return;
          }
          if (skipUnchanged) {
            if (typeof canvas.checkVisibility === "function" && !canvas.checkVisibility()) {
              return;
            }
            const state = this.canvas2DState.get(canvas);
            if (state) {
              if (!state.dirty && state.width === canvas.width && state.height === canvas.height) {
                return;
              }
              state.dirty = false;
              if (this.lastDrawnCanvas.canvas === canvas) {
                this.lastDrawnCanvas.canvas = null;
              }
              state.width = canvas.width;
              state.height = canvas.height;
            }
          }
          this.snapshotInProgressMap.set(id, true);
          createImageBitmap(canvas).then((bitmap) => {
            this.worker?.postMessage(
              {
                id,
                bitmap,
                width: canvas.width,
                height: canvas.height,
                dataURLOptions,
                maxCanvasSize
              },
              [bitmap]
            );
          }).catch((error) => {
            callbackWrapper(() => {
              this.snapshotInProgressMap.delete(id);
              const state = this.canvas2DState.get(canvas);
              if (state) {
                state.dirty = true;
              }
              throw error;
            })();
          });
        });
        return true;
      }
      startPendingCanvasMutationFlusher() {
        onRequestAnimationFrame(() => this.flushPendingCanvasMutations());
      }
      startRAFTimestamping() {
        const setLatestRAFTimestamp = (timestamp) => {
          this.rafStamps.latestId = timestamp;
          onRequestAnimationFrame(setLatestRAFTimestamp);
        };
        onRequestAnimationFrame(setLatestRAFTimestamp);
      }
      flushPendingCanvasMutations() {
        this.pendingCanvasMutations.forEach(
          (_values, canvas) => {
            const id = this.mirror.getId(canvas);
            this.flushPendingCanvasMutationFor(canvas, id);
          }
        );
        onRequestAnimationFrame(() => this.flushPendingCanvasMutations());
      }
      flushPendingCanvasMutationFor(canvas, id) {
        if (this.frozen || this.locked) {
          return;
        }
        const valuesWithType = this.pendingCanvasMutations.get(canvas);
        if (!valuesWithType || id === -1) return;
        const values = valuesWithType.map((value) => {
          const { type: type2, ...rest } = value;
          return rest;
        });
        const { type } = valuesWithType[0];
        this.mutationCb({ id, type, commands: values });
        this.pendingCanvasMutations.delete(canvas);
      }
    };
    exports2.CanvasContext = CanvasContext;
    exports2.CanvasManager = CanvasManager;
    exports2.CanvasManagerNoop = CanvasManagerNoop;
    exports2.EventType = EventType;
    exports2.IGNORED_NODE = IGNORED_NODE;
    exports2.IncrementalSource = IncrementalSource;
    exports2.MediaInteractions = MediaInteractions;
    exports2.MouseInteractions = MouseInteractions;
    exports2.NodeType = NodeType;
    exports2.PointerTypes = PointerTypes;
    exports2.ReplayerEvents = ReplayerEvents;
    exports2.StyleSheetMirror = StyleSheetMirror;
    exports2.buildNodeWithSN = buildNodeWithSN;
    exports2.callbackWrapper = callbackWrapper;
    exports2.clearTimeout = clearTimeout;
    exports2.closestElementOfNode = closestElementOfNode;
    exports2.createCache = createCache;
    exports2.createMirror = createMirror;
    exports2.decode = decode;
    exports2.genId = genId;
    exports2.getBaseDimension = getBaseDimension;
    exports2.getInputType = getInputType;
    exports2.getInputValue = getInputValue;
    exports2.getNestedRule = getNestedRule;
    exports2.getPositionsAndIndex = getPositionsAndIndex;
    exports2.getShadowHost = getShadowHost;
    exports2.getWindowHeight = getWindowHeight;
    exports2.getWindowScroll = getWindowScroll;
    exports2.getWindowWidth = getWindowWidth;
    exports2.hasShadowRoot = hasShadowRoot;
    exports2.hookSetter = hookSetter;
    exports2.ignoreAttribute = ignoreAttribute;
    exports2.inDom = inDom;
    exports2.isAncestorRemoved = isAncestorRemoved;
    exports2.isBlocked = isBlocked;
    exports2.isIgnored = isIgnored;
    exports2.isNativeShadowDom = isNativeShadowDom;
    exports2.isSerialized = isSerialized;
    exports2.isSerializedIframe = isSerializedIframe;
    exports2.isSerializedStylesheet = isSerializedStylesheet;
    exports2.isShadowRoot = isShadowRoot;
    exports2.iterateResolveTree = iterateResolveTree;
    exports2.legacy_isTouchEvent = legacy_isTouchEvent;
    exports2.maskInputValue = maskInputValue;
    exports2.needMaskingText = needMaskingText;
    exports2.on = on;
    exports2.onRequestAnimationFrame = onRequestAnimationFrame;
    exports2.patch = patch;
    exports2.polyfill = polyfill;
    exports2.queueToResolveTrees = queueToResolveTrees;
    exports2.rebuild = rebuild;
    exports2.registerErrorHandler = registerErrorHandler;
    exports2.runAll = runAll;
    exports2.serializeNodeWithId = serializeNodeWithId;
    exports2.setTimeout = setTimeout;
    exports2.shouldMaskInput = shouldMaskInput;
    exports2.snapshot = snapshot;
    exports2.stringifyRule = stringifyRule;
    exports2.throttle = throttle;
    exports2.toLowerCase = toLowerCase;
    exports2.toUpperCase = toUpperCase;
    exports2.transformAttribute = transformAttribute;
    exports2.uniqueTextMutations = uniqueTextMutations;
    exports2.unregisterErrorHandler = unregisterErrorHandler;
    exports2.utils = utils;
  }
});

// dist/canvas-manager.cjs
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
var canvasManager = require_canvas_manager_Cf4W4f0D();
exports.CanvasManager = canvasManager.CanvasManager;
;if (typeof module.exports == "object" && typeof exports == "object") {
  var __cp = (to, from, except, desc) => {
    if ((from && typeof from === "object") || typeof from === "function") {
      for (let key of Object.getOwnPropertyNames(from)) {
        if (!Object.prototype.hasOwnProperty.call(to, key) && key !== except)
        Object.defineProperty(to, key, {
          get: () => from[key],
          enumerable: !(desc = Object.getOwnPropertyDescriptor(from, key)) || desc.enumerable,
        });
      }
    }
    return to;
  };
  module.exports = __cp(module.exports, exports);
}
return module.exports;
}))
//# sourceMappingURL=canvas-manager.umd.cjs.map
