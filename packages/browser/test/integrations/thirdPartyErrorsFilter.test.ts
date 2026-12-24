import type { Client, Event } from '@bugtrack/core';
import { thirdPartyErrorFilterIntegration } from '@bugtrack/core';
import { afterEach, describe, expect, it } from 'vitest';
import { defaultStackParser } from '../../src/stack-parsers';

// The stacks in these tests were recorded with Playwright in real browsers.
//
// `app.js` is a minified first-party bundle that holds the SDK, so `bugtrackWrapped` is named `r`.
// `third.js` is a third-party script, loaded as-is:
//
//   setTimeout(wrap(function thirdPartyTimeout() { throw new Error('timeout'); }), 0);
//   img.addEventListener('error', wrap(function thirdPartyAsyncListener() { throw new Error('async'); }));
//   function setup() {
//     iframe.addEventListener('load', wrap(function thirdPartyListener() { throw new Error('sync'); }));
//     document.body.appendChild(iframe); // fires `load` right away
//   }
//   setup();
//
// `errorStack` is the stack of the thrown error.
// `catchSiteStack` is the stack of the error that `bugtrackWrapped` creates in its `catch` block.

const APP_METADATA = { '_bugtrackBundlerPluginAppKey:my-app': true };
const client = { getOptions: () => ({ stackParser: defaultStackParser }) } as unknown as Client;

describe('thirdPartyErrorFilterIntegration with ignoreBugTrackInternalFrames', () => {
  const originalStackTraceLimit = Error.stackTraceLimit;

  afterEach(() => {
    Error.stackTraceLimit = originalStackTraceLimit;
  });

  describe('Chrome', () => {
    it('skips the wrapper frame of a setTimeout callback', async () => {
      const errorStack = [
        'Error: timeout',
        '    at thirdPartyTimeout (http://example.com/third.js:2:54)',
        '    at r (http://example.com/app.js:3:69)', // bugtrackWrapped
      ];
      const catchSiteStack = ['Error', '    at r (http://example.com/app.js:3:118)'];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });

    it('skips the wrapper frame of an async event listener', async () => {
      // Chrome adds the receiver to the name of the wrapper frame: `Image.r`.
      const errorStack = [
        'Error: async',
        '    at Image.thirdPartyAsyncListener (http://example.com/third.js:5:79)',
        '    at Image.r (http://example.com/app.js:3:69)', // bugtrackWrapped
      ];
      const catchSiteStack = ['Error', '    at Image.r (http://example.com/app.js:3:118)'];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });

    it('skips the wrapper frame of a sync event listener', async () => {
      // The listener runs inside `appendChild`, so the wrapper is not the oldest frame.
      const errorStack = [
        'Error: sync',
        '    at HTMLIFrameElement.thirdPartyListener (http://example.com/third.js:9:78)',
        '    at HTMLIFrameElement.r (http://example.com/app.js:3:69)', // bugtrackWrapped
        '    at setup (http://example.com/third.js:10:17)',
        '    at http://example.com/third.js:12:1',
      ];
      const catchSiteStack = [
        'Error',
        '    at HTMLIFrameElement.r (http://example.com/app.js:3:118)',
        '    at setup (http://example.com/third.js:10:17)',
        '    at http://example.com/third.js:12:1',
      ];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });

    it('does not skip an app frame when the stack was cut at Error.stackTraceLimit', async () => {
      // The wrapper calls an app function, also named `r`, that calls a third-party function 9 frames deep:
      //
      //   window.appTask = function r() { return thirdPartyDeep(8); };
      //   setTimeout(wrap(appTask), 0);
      //
      // Chrome keeps only the 10 newest frames, so the wrapper is not in the stack. The oldest frame is now the
      // app's `r`, with the same name and file as the wrapper. It must not be skipped.
      Error.stackTraceLimit = 10;
      const errorStack = [
        'Error: deep',
        '    at thirdPartyDeep (http://example.com/third.js:1:44)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at thirdPartyDeep (http://example.com/third.js:1:70)',
        '    at r (http://example.com/app.js:5:40)', // appTask, not bugtrackWrapped
      ];
      const catchSiteStack = ['Error', '    at r (http://example.com/app.js:3:118)'];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toBeUndefined();
    });
  });

  describe('Firefox', () => {
    it('skips the wrapper frame of a setTimeout callback', async () => {
      // Firefox adds the `setTimeout` call as an async frame, so the wrapper is not the oldest frame.
      const errorStack = [
        'thirdPartyTimeout@http://example.com/third.js:2:54',
        'r@http://example.com/app.js:3:69', // bugtrackWrapped
        'setTimeout handler*@http://example.com/third.js:2:11',
      ];
      const catchSiteStack = [
        'r@http://example.com/app.js:3:118',
        'setTimeout handler*@http://example.com/third.js:2:11',
      ];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });

    it('skips the wrapper frame of an async event listener', async () => {
      // Firefox adds the `addEventListener` call as an async frame, so the wrapper is not the oldest frame.
      const errorStack = [
        'thirdPartyAsyncListener@http://example.com/third.js:5:79',
        'r@http://example.com/app.js:3:69', // bugtrackWrapped
        'EventListener.handleEvent*@http://example.com/third.js:5:5',
      ];
      const catchSiteStack = [
        'r@http://example.com/app.js:3:118',
        'EventListener.handleEvent*@http://example.com/third.js:5:5',
      ];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });

    it('skips the wrapper frame of a sync event listener', async () => {
      const errorStack = [
        'thirdPartyListener@http://example.com/third.js:9:78',
        'r@http://example.com/app.js:3:69', // bugtrackWrapped
        'setup@http://example.com/third.js:10:17',
        '@http://example.com/third.js:12:1',
      ];
      const catchSiteStack = [
        'r@http://example.com/app.js:3:118',
        'setup@http://example.com/third.js:10:17',
        '@http://example.com/third.js:12:1',
      ];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });
  });

  describe('WebKit', () => {
    it('skips the wrapper frame of a setTimeout callback', async () => {
      const errorStack = [
        'thirdPartyTimeout@http://example.com/third.js:2:63',
        'r@http://example.com/app.js:3:74', // bugtrackWrapped
      ];
      const catchSiteStack = ['r@http://example.com/app.js:3:127'];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });

    it('skips the wrapper frame of an async event listener', async () => {
      const errorStack = [
        'thirdPartyAsyncListener@http://example.com/third.js:5:88',
        'r@http://example.com/app.js:3:74', // bugtrackWrapped
      ];
      const catchSiteStack = ['r@http://example.com/app.js:3:127'];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });

    it('skips the wrapper frame of a sync event listener', async () => {
      // The listener runs inside `appendChild`, so the wrapper is not the oldest frame.
      const errorStack = [
        'thirdPartyListener@http://example.com/third.js:9:87',
        'r@http://example.com/app.js:3:74', // bugtrackWrapped
        'appendChild@[native code]',
        'setup@http://example.com/third.js:10:28',
        'global code@http://example.com/third.js:12:6',
      ];
      const catchSiteStack = [
        'r@http://example.com/app.js:3:127',
        'appendChild@[native code]',
        'setup@http://example.com/third.js:10:28',
        'global code@http://example.com/third.js:12:6',
      ];

      const frames = defaultStackParser(errorStack.join('\n')).map(frame =>
        frame.filename === 'http://example.com/app.js' ? { ...frame, module_metadata: APP_METADATA } : frame,
      );
      const event: Event = { exception: { values: [{ type: 'Error', stacktrace: { frames } }] } };
      const catchSite = new Error();
      catchSite.stack = catchSiteStack.join('\n');

      const integration = thirdPartyErrorFilterIntegration({
        behaviour: 'apply-tag-if-exclusively-contains-third-party-frames',
        filterKeys: ['my-app'],
        ignoreBugTrackInternalFrames: true,
      });
      const result = await integration.processEvent?.(event, { bugtrackWrappedCatchSite: catchSite }, client);

      expect(result?.tags).toEqual({ third_party_code: true });
    });
  });
});
