const checkoutSpan = BugTrack.startInactiveSpan({ name: 'checkout-flow' });
BugTrack.setActiveSpanInBrowser(checkoutSpan);

BugTrack.startSpan({ name: 'checkout-step-1' }, () => {
  BugTrack.startSpan({ name: 'checkout-step-1-1' }, () => {
    // ... `
  });
});

BugTrack.startSpan({ name: 'checkout-step-2' }, () => {
  // ... `
});

checkoutSpan.end();
