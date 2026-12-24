import { describe, expect, test, it, vi } from 'vitest';
import {
  baggageHeaderToDynamicSamplingContext,
  dynamicSamplingContextToBugTrackBaggageHeader,
  mergeBaggageHeaders,
  parseBaggageHeader,
  objectToBaggageHeader,
} from '../../../src/utils/baggage';

const DEBUG_WARNS: string[] = [];

vi.mock(import('../../../src/debug-build'), () => ({ DEBUG_BUILD: true }));
vi.mock('../../../src/utils/debug-logger', () => ({
  debug: {
    warn(msg: string) {
      DEBUG_WARNS.push(msg);
    },
  },
}));

test.each([
  ['', undefined],
  ['     ', undefined],
  ['bugtrack-environment=production,bugtrack-release=10.0.2', { environment: 'production', release: '10.0.2' }],
  [
    'userId=alice,serverNode=DF%2028,isProduction=false,bugtrack-environment=production,bugtrack-release=10.0.2',
    { environment: 'production', release: '10.0.2' },
  ],
  ['userId=alice,serverNode=DF%2028,isProduction=false', undefined],
  [
    'userId=alice,    serverNode=DF%2028   , isProduction=false,   ,,bugtrack-environment=production,,bugtrack-release=10.0.2',
    { environment: 'production', release: '10.0.2' },
  ],
  [['userId=alice', 'bugtrack-environment=production', 'foo=bar'], { environment: 'production' }],
  [
    ['userId=alice,   userName=bob', 'bugtrack-environment=production,bugtrack-release=1.0.1', 'foo=bar'],
    { environment: 'production', release: '1.0.1' },
  ],
  [
    ['', 'bugtrack-environment=production,bugtrack-release=1.0.1', '    ', 'foo=bar'],
    { environment: 'production', release: '1.0.1' },
  ],
  [42, undefined],
])('baggageHeaderToDynamicSamplingContext(%j) should return %j', (input, expectedOutput) => {
  expect(baggageHeaderToDynamicSamplingContext(input)).toStrictEqual(expectedOutput);
});

test.each([
  [undefined, undefined],
  [{}, undefined],
  [{ release: 'abcdf' }, 'bugtrack-release=abcdf'],
  [{ release: 'abcdf', environment: '1234' }, 'bugtrack-release=abcdf,bugtrack-environment=1234'],
  [
    { release: 'abcdf', environment: '1234', someRandomKey: 'foo' },
    'bugtrack-release=abcdf,bugtrack-environment=1234,bugtrack-someRandomKey=foo',
  ],
])('dynamicSamplingContextToBugTrackBaggageHeader(%j) should return %j', (input, expectedOutput) => {
  expect(dynamicSamplingContextToBugTrackBaggageHeader(input)).toStrictEqual(expectedOutput);
});

describe('parseBaggageHeader', () => {
  test.each([
    [undefined, undefined],
    [1, undefined],
    [true, undefined],
    [false, undefined],
    [null, undefined],
    [NaN, undefined],
    [Infinity, undefined],
    [0, undefined],
    ['', undefined],
    ['foo', {}],
    [
      'bugtrack-environment=production,bugtrack-release=10.0.2,foo=bar',
      { 'bugtrack-environment': 'production', 'bugtrack-release': '10.0.2', foo: 'bar' },
    ],
    [
      ['bugtrack-environment=production,bugtrack-release=10.0.2,foo=bar', 'foo2=bar2'],
      { 'bugtrack-environment': 'production', 'bugtrack-release': '10.0.2', foo: 'bar', foo2: 'bar2' },
    ],
    // ignores malformed baggage entries
    ['foo=bar,foo2=%3G', { foo: 'bar' }],
  ])('parseBaggageHeader(%j) should return %j', (input, expectedOutput) => {
    const actual = parseBaggageHeader(input);
    expect(actual).toStrictEqual(expectedOutput);
  });

  test('should preserve property values with equal signs', () => {
    // see https://www.w3.org/TR/baggage/#example
    const baggageHeader = 'key1=value1;property1;property2, key2 = value2, key3=value3; propertyKey=propertyValue';
    const result = parseBaggageHeader(baggageHeader);

    expect(result).toStrictEqual({
      key1: 'value1;property1;property2',
      key2: 'value2',
      key3: 'value3; propertyKey=propertyValue',
    });
  });
});

describe('objectToBaggageHeader', () => {
  it('does not create a baggage header that is too big', () => {
    const obj: Record<string, string> = {};
    // it takes this many to exceed the limit
    for (let i = 0; i < 765; i++) {
      obj[`foo${i}`] = String(i);
    }
    const header = objectToBaggageHeader(obj);
    expect(header?.endsWith(',foo764=764')).toBe(false);
    expect(Number(header?.length) < 8192).toBe(true);
    expect(DEBUG_WARNS).toStrictEqual([
      'Not adding key: foo764 with val: 764 to baggage header due to exceeding baggage size limits.',
    ]);
  });
});

describe('mergeBaggageHeaders', () => {
  it('returns new baggage when existing is undefined', () => {
    const result = mergeBaggageHeaders(undefined, 'foo=bar');
    expect(result).toBe('foo=bar');
  });

  it('returns existing baggage when new baggage is empty', () => {
    const result = mergeBaggageHeaders('foo=bar', '');
    expect(result).toBe('foo=bar');
  });

  it('returns existing baggage when new baggage is invalid', () => {
    const result = mergeBaggageHeaders('foo=bar', 'invalid');
    expect(result).toBe('foo=bar');
  });

  it('handles empty existing baggage', () => {
    const result = mergeBaggageHeaders('', 'foo=bar,bugtrack-release=1.0.0');
    expect(result).toBe('foo=bar,bugtrack-release=1.0.0');
  });

  it('preserves existing non-BugTrack entries', () => {
    const result = mergeBaggageHeaders('foo=bar,other=vendor', 'foo=newvalue,third=party');

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('third=party');
    expect(entries).not.toContain('foo=newvalue');
  });

  it('overwrites existing BugTrack entries with new ones', () => {
    const result = mergeBaggageHeaders(
      'bugtrack-release=1.0.0,bugtrack-environment=prod',
      'bugtrack-release=2.0.0,bugtrack-environment=staging',
    );

    const entries = result?.split(',');
    expect(entries).toContain('bugtrack-release=2.0.0');
    expect(entries).toContain('bugtrack-environment=staging');
    expect(entries).not.toContain('bugtrack-release=1.0.0');
    expect(entries).not.toContain('bugtrack-environment=prod');
  });

  it('merges BugTrack and non-BugTrack entries correctly', () => {
    const result = mergeBaggageHeaders('foo=bar,bugtrack-release=1.0.0,other=vendor', 'bugtrack-release=2.0.0,third=party');

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('third=party');
    expect(entries).toContain('bugtrack-release=2.0.0');
    expect(entries).not.toContain('bugtrack-release=1.0.0');
  });

  it('handles third-party baggage with BugTrack entries', () => {
    const result = mergeBaggageHeaders(
      'other=vendor,foo=bar,third=party,bugtrack-release=9.9.9,bugtrack-environment=staging,bugtrack-sample_rate=0.54,last=item',
      'bugtrack-release=2.1.0,bugtrack-environment=myEnv',
    );

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('last=item');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('third=party');
    expect(entries).toContain('bugtrack-environment=myEnv');
    expect(entries).toContain('bugtrack-release=2.1.0');
    expect(entries).not.toContain('bugtrack-environment=staging');
    expect(entries).not.toContain('bugtrack-release=9.9.9');
  });

  it('adds new BugTrack entries when they do not exist', () => {
    const result = mergeBaggageHeaders('foo=bar,other=vendor', 'bugtrack-release=1.0.0,bugtrack-environment=prod');

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('bugtrack-release=1.0.0');
    expect(entries).toContain('bugtrack-environment=prod');
  });

  it('handles array-type existing baggage', () => {
    const result = mergeBaggageHeaders(['foo=bar', 'other=vendor'], 'bugtrack-release=1.0.0');

    const entries = (result as string)?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('bugtrack-release=1.0.0');
  });

  it('preserves order of existing entries', () => {
    const result = mergeBaggageHeaders('first=1,second=2,third=3', 'fourth=4');
    expect(result).toBe('first=1,second=2,third=3,fourth=4');
  });

  it('handles complex scenario with multiple BugTrack keys', () => {
    const result = mergeBaggageHeaders(
      'foo=bar,bugtrack-release=old,bugtrack-environment=old,other=vendor',
      'bugtrack-release=new,bugtrack-environment=new,bugtrack-transaction=test,new=entry',
    );

    const entries = result?.split(',');
    expect(entries).toContain('foo=bar');
    expect(entries).toContain('other=vendor');
    expect(entries).toContain('bugtrack-release=new');
    expect(entries).toContain('bugtrack-environment=new');
    expect(entries).toContain('bugtrack-transaction=test');
    expect(entries).toContain('new=entry');
    expect(entries).not.toContain('bugtrack-release=old');
    expect(entries).not.toContain('bugtrack-environment=old');
  });

  it('overwrites existing BugTrack entries with new SDK values', () => {
    const result = mergeBaggageHeaders(
      'bugtrack-trace_id=abc123,bugtrack-sampled=false,non-bugtrack=keep',
      'bugtrack-trace_id=xyz789,bugtrack-sampled=true',
    );

    const entries = result?.split(',');
    expect(entries).toContain('bugtrack-trace_id=xyz789');
    expect(entries).toContain('bugtrack-sampled=true');
    expect(entries).toContain('non-bugtrack=keep');
    expect(entries).not.toContain('bugtrack-trace_id=abc123');
    expect(entries).not.toContain('bugtrack-sampled=false');
  });

  it('merges non-conflicting baggage entries', () => {
    const existing = 'custom-key=value';
    const newBaggage = 'bugtrack-environment=production';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toBe('custom-key=value,bugtrack-environment=production');
  });

  it('overwrites existing BugTrack entries when keys conflict', () => {
    const existing = 'bugtrack-environment=staging';
    const newBaggage = 'bugtrack-environment=production';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toBe('bugtrack-environment=production');
  });

  it('handles multiple entries with BugTrack conflicts', () => {
    const existing = 'custom-key=value1,bugtrack-environment=staging';
    const newBaggage = 'bugtrack-environment=production,bugtrack-trace_id=123';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toContain('custom-key=value1');
    expect(result).toContain('bugtrack-environment=production');
    expect(result).toContain('bugtrack-trace_id=123');
    expect(result).not.toContain('bugtrack-environment=staging');
  });

  it('removes all bugtrack- values from old baggage and only adds new ones (if at least one new bugtrack- value is present)', () => {
    const existing = 'bugtrack-trace_id=old,bugtrack-sampled=false,non-bugtrack=keep';
    const newBaggage = 'bugtrack-trace_id=new,bugtrack-environment=new';
    const result = mergeBaggageHeaders(existing, newBaggage);
    expect(result).toBe('non-bugtrack=keep,bugtrack-trace_id=new,bugtrack-environment=new');
  });

  it('preserves existing bugtrack entries when new baggage has no bugtrack entries', () => {
    const result = mergeBaggageHeaders('bugtrack-release=1.0.0,foo=bar', 'baz=qux');

    expect(result).toBe('bugtrack-release=1.0.0,foo=bar,baz=qux');
  });
});
