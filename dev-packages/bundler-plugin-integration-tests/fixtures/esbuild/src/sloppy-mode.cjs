globalThis.sloppyModePreserved =
  (function () {
    return this;
  })() === globalThis;

console.log(
  JSON.stringify({
    sloppyModePreserved: globalThis.sloppyModePreserved,
    releaseInjected: globalThis.BUGTRACK_RELEASE?.id === "strict-mode-release",
    debugIdInjected: Object.keys(globalThis._bugtrackDebugIds || {}).length === 1,
  })
);
