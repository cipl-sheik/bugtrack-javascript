import { describe, expectTypeOf, it } from 'vitest';
import type { BugTrackHandleRequestOptions } from '../../src/server/createBugTrackHandleRequest';
import type { BugTrackWebStreamHandleRequestOptions } from '../../src/server/handleRequestTypes';

describe('handleRequest options', () => {
  it('keeps the Node-specific options required', () => {
    expectTypeOf<BugTrackHandleRequestOptions>().toHaveProperty('renderToPipeableStream');
    expectTypeOf<BugTrackHandleRequestOptions>().toHaveProperty('createReadableStreamFromReadable');
    expectTypeOf<undefined>().not.toExtend<BugTrackHandleRequestOptions['renderToPipeableStream']>();
    expectTypeOf<undefined>().not.toExtend<BugTrackHandleRequestOptions['createReadableStreamFromReadable']>();
  });

  it('keeps the shared options optional except ServerRouter', () => {
    expectTypeOf<{ ServerRouter: BugTrackHandleRequestOptions['ServerRouter'] }>().toExtend<
      Pick<BugTrackHandleRequestOptions, 'ServerRouter'>
    >();
    expectTypeOf<Pick<BugTrackHandleRequestOptions, 'streamTimeout' | 'botRegex' | 'getNonce'>>().toEqualTypeOf<
      Partial<Pick<BugTrackHandleRequestOptions, 'streamTimeout' | 'botRegex' | 'getNonce'>>
    >();
  });

  it('shares the same base options between the Node and Web Streams handlers', () => {
    expectTypeOf<BugTrackHandleRequestOptions['ServerRouter']>().toEqualTypeOf<
      BugTrackWebStreamHandleRequestOptions['ServerRouter']
    >();
    expectTypeOf<BugTrackHandleRequestOptions['getNonce']>().toEqualTypeOf<
      BugTrackWebStreamHandleRequestOptions['getNonce']
    >();
  });
});
