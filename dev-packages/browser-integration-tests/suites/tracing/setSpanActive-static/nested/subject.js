const checkoutSpan = BugTrack.startInactiveSpan({ name: 'checkout-flow' });
BugTrack.setActiveSpanInBrowser(checkoutSpan);

BugTrack.startSpan({ name: 'checkout-step-1' }, () => {});

const checkoutStep2 = BugTrack.startInactiveSpan({ name: 'checkout-step-2' });
BugTrack.setActiveSpanInBrowser(checkoutStep2);

BugTrack.startSpan({ name: 'checkout-step-2-1' }, () => {
  // ... `
});
checkoutStep2.end();

BugTrack.startSpan({ name: 'checkout-step-3' }, () => {});

checkoutSpan.end();

BugTrack.startSpan({ name: 'post-checkout' }, () => {
  BugTrack.startSpan({ name: 'post-checkout-1' }, () => {
    // ... `
  });
});
