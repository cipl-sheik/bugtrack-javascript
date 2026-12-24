import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { bundleReferencesModule } from '@bugtrack-internal/test-utils';
import { RUNTIME } from './constants';

// `@bugtrack/core` is a direct dependency of this app so that Vite resolves it from the app root and
// keeps it external, as in an npm install. Bundled into the server build, it hides the case where
// bundled CommonJS `require()`s `@bugtrack/core`: Vite 5-7 turn that into a default import, and
// `@bugtrack/core` has no default export, so the server crashes at startup.
test.describe('server build', () => {
  test.skip(RUNTIME === 'cloudflare', 'The Cloudflare build bundles all dependencies.');

  test('imports the external @bugtrack/core by name only', () => {
    const root = path.join(process.cwd(), 'build/server');
    const serverBundle = readdirSync(root, { recursive: true, encoding: 'utf8' })
      .filter(file => file.endsWith('.js'))
      .map(file => readFileSync(path.join(root, file), 'utf8'))
      .join('\n');

    expect(bundleReferencesModule(serverBundle, '@bugtrack/core'), 'Vite must keep @bugtrack/core external').toBe(true);
    expect(serverBundle.match(/\bimport\s+[\w$]+\s*(?:,\s*\{[^}]*\})?\s*from\s*["']@bugtrack\/[^"']+["']/g)).toBeNull();
  });
});
