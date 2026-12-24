import { describe, expect, it } from 'vitest';
import type { LoaderThis } from '../../src/config/loaders/types';
import type { ValueInjectionLoaderOptions } from '../../src/config/loaders/valueInjectionLoader';
import valueInjectionLoader from '../../src/config/loaders/valueInjectionLoader';

const defaultLoaderThis = {
  addDependency: () => undefined,
  async: () => undefined,
  cacheable: () => undefined,
  callback: () => undefined,
  getOptions() {
    return {
      values: {
        foo: 'bar',
      },
    };
  },
};

const clientConfigLoaderThis = {
  ...defaultLoaderThis,
  resourcePath: './bugtrack.client.config.ts',
} satisfies LoaderThis<ValueInjectionLoaderOptions>;

const instrumentationLoaderThis = {
  ...defaultLoaderThis,
  resourcePath: './instrumentation-client.js',
} satisfies LoaderThis<ValueInjectionLoaderOptions>;

describe.each([[clientConfigLoaderThis], [instrumentationLoaderThis]])('valueInjectionLoader', loaderThis => {
  it('should correctly insert values for basic config', () => {
    const userCode = `
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values with directive', () => {
    const userCode = `
      "use client"
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values with directive and semicolon', () => {
    const userCode = `
      "use client";
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values with a single-quoted directive', () => {
    const userCode = `
      'use client';
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    const injectionIndex = result.indexOf(';globalThis["foo"] = "bar";');
    const clientDirectiveIndex = result.indexOf("'use client'");
    const importIndex = result.indexOf("import * as BugTrack from '@bugtrack/nextjs';");

    expect(injectionIndex).toBeGreaterThan(clientDirectiveIndex);
    expect(injectionIndex).toBeLessThan(importIndex);
  });

  it('should correctly insert values with directive and inline comments', () => {
    const userCode = `
      // test
      "use client";
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values with directive and block comments', () => {
    const userCode = `
      /* test */
      "use client";
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values with directive and multiline block comments', () => {
    const userCode = `
      /*
        test
      */
      "use client";
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values with directive and multiline block comments and a bunch of whitespace', () => {
    const userCode = `
      /*
        test
      */




      "use client";



      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values with a misplaced directive', () => {
    const userCode = `
      console.log('This will render the directive useless');
      "use client";



      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toMatchSnapshot();
    expect(result).toMatch(';globalThis["foo"] = "bar";');
  });

  it('should correctly insert values after multiple directives', () => {
    const userCode = `
      "use strict";
      "use client";
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    const injectionIndex = result.indexOf(';globalThis["foo"] = "bar";');
    const clientDirectiveIndex = result.indexOf('"use client"');
    const importIndex = result.indexOf("import * as BugTrack from '@bugtrack/nextjs';");

    expect(injectionIndex).toBeGreaterThan(clientDirectiveIndex);
    expect(injectionIndex).toBeLessThan(importIndex);
  });

  it('should correctly insert values after comments between multiple directives', () => {
    const userCode = `
      "use strict";
      /* keep */
      "use client";
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    const injectionIndex = result.indexOf(';globalThis["foo"] = "bar";');
    const clientDirectiveIndex = result.indexOf('"use client"');

    expect(injectionIndex).toBeGreaterThan(clientDirectiveIndex);
  });

  it('should correctly insert values after semicolon-free directives', () => {
    const userCode = `
      "use strict"
      "use client"
      import * as BugTrack from '@bugtrack/nextjs';
      BugTrack.init();
    `;

    const result = valueInjectionLoader.call(loaderThis, userCode);

    const injectionIndex = result.indexOf(';globalThis["foo"] = "bar";');
    const clientDirectiveIndex = result.indexOf('"use client"');

    expect(injectionIndex).toBeGreaterThan(clientDirectiveIndex);
  });

  it('inserts values after a directive with a Unicode line separator', () => {
    const userCode = '"use client"\u2028startApp();';

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toBe('"use client"\u2028;globalThis["foo"] = "bar";startApp();');
  });

  it('separates an EOF injection from a trailing line comment', () => {
    const userCode = '"use client" // trailing';

    const result = valueInjectionLoader.call(loaderThis, userCode);

    expect(result).toBe('"use client" // trailing\n;globalThis["foo"] = "bar";');
  });
});
