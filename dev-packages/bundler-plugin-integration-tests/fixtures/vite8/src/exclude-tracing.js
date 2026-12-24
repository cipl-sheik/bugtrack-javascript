const tracing = typeof __BUGTRACK_TRACING__ === "undefined" || __BUGTRACK_TRACING__;
console.log(tracing ? "tracing kept" : "tracing excluded");
