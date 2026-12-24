// Load the third-party script after `BugTrack.init`, so that its callbacks get wrapped.
const script = document.createElement('script');
script.src = 'thirdPartyScript.js';
document.body.appendChild(script);
