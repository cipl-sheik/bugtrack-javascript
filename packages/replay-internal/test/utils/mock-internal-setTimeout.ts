import { vi } from 'vitest';

vi.mock('@bugtrack/browser-utils', async () => ({
  ...(await vi.importActual('@bugtrack/browser-utils')),
  setTimeout: (...args: any[]) => {
    return setTimeout.call(global, ...args);
  },
}));
