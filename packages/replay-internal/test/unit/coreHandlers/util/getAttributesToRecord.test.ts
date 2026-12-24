import { expect, it } from 'vitest';
import { getAttributesToRecord } from '../../../../src/coreHandlers/util/getAttributesToRecord';

it('records only included attributes', function () {
  expect(
    getAttributesToRecord({
      id: 'foo',
      class: 'btn btn-primary',
    }),
  ).toEqual({
    id: 'foo',
    class: 'btn btn-primary',
  });

  expect(
    getAttributesToRecord({
      id: 'foo',
      class: 'btn btn-primary',
      tabIndex: 2,
      ariaDescribedBy: 'tooltip-1',
    }),
  ).toEqual({
    id: 'foo',
    class: 'btn btn-primary',
  });

  expect(
    getAttributesToRecord({
      tabIndex: 2,
      ariaDescribedBy: 'tooltip-1',
    }),
  ).toEqual({});
});

it('records data-bugtrack-element as data-bugtrack-component when appropriate', function () {
  expect(
    getAttributesToRecord({
      ['data-bugtrack-component']: 'component',
      ['data-bugtrack-element']: 'element',
    }),
  ).toEqual({
    ['data-bugtrack-component']: 'component',
  });
  expect(
    getAttributesToRecord({
      ['data-bugtrack-element']: 'element',
    }),
  ).toEqual({
    ['data-bugtrack-component']: 'element',
  });
});

it('does not write the data-bugtrack-component fallback back onto the passed attributes', function () {
  // These are rrweb's serialized attributes, shared with events that may not be serialized yet.
  const attributes = { ['data-bugtrack-element']: 'element' };

  getAttributesToRecord(attributes);

  expect(attributes).toEqual({ ['data-bugtrack-element']: 'element' });
});
