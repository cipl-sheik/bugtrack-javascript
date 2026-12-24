import { describe, expect, it } from 'vitest';
import { getMiddlewareSpanOptions } from '../../src/server/utils';

describe('getMiddlewareSpanOptions', () => {
  it('returns correct span options', () => {
    const options = getMiddlewareSpanOptions('testMiddleware');
    expect(options).toEqual({
      name: 'testMiddleware',
      attributes: {
        'bugtrack.op': 'middleware',
        'bugtrack.origin': 'auto.middleware.tanstackstart',
      },
    });
  });
});
