const bugtrackCarrier = window?.__BUGTRACK__;

/**
 * Simulate an old pre v8 SDK obtaining the hub from the global bugtrack carrier
 * and checking for the hub version.
 */
const res = bugtrackCarrier.acs?.getCurrentScope();

// Write back result into the document
document.getElementById('currentScope').innerText = res && 'scope';
