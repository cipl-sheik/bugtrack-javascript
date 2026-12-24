import { describe, expect, it, vi } from 'vitest';
import * as loaderUtils from '../../src/loader-utils';

vi.mock('bugtrack', () => {
  throw new Error('`loader-utils` must not import the `bugtrack` CLI');
});

describe('loader-utils', () => {
  it('exports the loader helpers without loading the bugtrack CLI', () => {
    expect(loaderUtils.getCodeInjectionPosition).toBeInstanceOf(Function);
  });
});
