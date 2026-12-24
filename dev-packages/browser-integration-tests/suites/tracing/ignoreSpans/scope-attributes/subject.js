BugTrack.getGlobalScope().setAttribute('document_hid_once', false);

BugTrack.startSpan({ name: 'before-hidden' }, () => {
  // The filter runs at span start, so this change does not affect the active span
  BugTrack.getGlobalScope().setAttribute('document_hid_once', true);
});

BugTrack.startSpan({ name: 'after-hidden' }, () => {
  BugTrack.startSpan({ name: 'child-of-ignored' }, () => {});
});

// The attributes of the span take precedence over scope attributes
BugTrack.startSpan({ name: 'span-attribute-wins', attributes: { document_hid_once: false } }, () => {});

// An undefined attribute is not sent, so the scope attribute applies
BugTrack.startSpan({ name: 'undefined-span-attribute', attributes: { document_hid_once: undefined } }, () => {});

BugTrack.withScope(scope => {
  scope.setAttributes({ document_hid_once: false, render_duration: { value: 150, unit: 'millisecond' } });
  BugTrack.startSpan({ name: 'scope-attribute-with-unit' }, () => {});
});
