import { describe, expect, it } from 'vitest';
import bugtrackAstroIntegration from '../../src/index.integration';
// oxlint-disable-next-line typescript/no-deprecated
import bugtrackAstro from '../../src/index.server';

describe('server SDK', () => {
  it('exports the astro integration as a default export', () => {
    expect(bugtrackAstro).toBe(bugtrackAstroIntegration);
  });
});
