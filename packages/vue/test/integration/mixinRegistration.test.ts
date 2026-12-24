/**
 * @vitest-environment jsdom
 */

import type * as BugTrackCore from '@bugtrack/core';
import { spanToJSON } from '@bugtrack/core';
import type { MockInstance } from 'vitest';
import { afterEach, beforeEach, describe, expect, it as baseIt, vi } from 'vitest';
import type { App, Component, Ref } from 'vue';
import { createApp, defineAsyncComponent, h, nextTick, ref } from 'vue';
import * as BugTrack from '../../src';
import type { Options, TracingOptions } from '../../src/types';

vi.mock('@bugtrack/core', async importOriginal => {
  return {
    ...(await importOriginal<typeof BugTrackCore>()),
    timestampInSeconds: () => Date.now() / 1000,
  };
});

const PUBLIC_DSN = 'https://username@domain/123';
const ROOT_SPAN_TIMEOUT_MS = 100;

// Not imported from `@bugtrack/conventions` to catch changed OPs
const BUGTRACK_OP_ATTRIBUTE = 'bugtrack.op';
const BUGTRACK_ORIGIN_ATTRIBUTE = 'bugtrack.origin';
const VUE_SPAN_ORIGIN = 'auto.ui.vue';
const UI_MOUNT_SPAN_OP = 'ui.mount';
const UI_RENDER_SPAN_OP = 'ui.render';
const UI_UPDATE_SPAN_OP = 'ui.update';

interface UiSpan {
  name: string;
  op: unknown;
}

/**
 * A two-component app where `<Root>` renders `<ChildComponent>`. Both use render functions, so the
 * tree mounts the same way with and without the Options API.
 */
function createTestApp(): App {
  const child = { name: 'ChildComponent', render: () => h('p', 'child') };
  return createApp({ name: 'RootComponent', render: () => h('div', [h(child)]) });
}

/** Like `createTestApp`, but the root render reads a ref, so mutating it re-renders the root. */
function createReactiveTestApp(): { app: App; message: Ref<string> } {
  const message = ref('initial message');
  const child = { name: 'ChildComponent', render: () => h('p', 'child') };
  const app = createApp({ name: 'RootComponent', render: () => h('div', [h('span', message.value), h(child)]) });
  return { app, message };
}

/** An app whose only child mounts when the returned `resolveChild` is called. */
function createAppWithDeferredChild(): { app: App; resolveChild: () => void } {
  let resolve: (component: Component) => void = () => {};
  const asyncChild = defineAsyncComponent(
    () =>
      new Promise<Component>(resolveLoader => {
        resolve = resolveLoader;
      }),
  );
  const app = createApp({ name: 'RootComponent', render: () => h('div', [h(asyncChild)]) });
  return { app, resolveChild: () => resolve({ render: () => h('p', 'child') }) };
}

/** Reads the mixins Vue accepted. `app.mixin()` is a silent no-op without the Options API. */
function getRegisteredMixins(app: App): unknown[] {
  return (app as unknown as { _context: { mixins: unknown[] } })._context.mixins;
}

/** Mounts `app` inside an active root span, because the Vue UI spans use `onlyIfParent`. */
function mountUnderActiveSpan(app: App): HTMLElement {
  const container = document.createElement('div');

  BugTrack.startSpan({ name: 'pageload' }, () => {
    app.mount(container);
    vi.advanceTimersByTime(ROOT_SPAN_TIMEOUT_MS + 1);
  });

  return container;
}

interface Fixtures {
  fakeTimers: void;
  app: App;
  /** Vue UI spans that ended, in the order they ended. `initBugTrack` starts the recording. */
  uiSpans: UiSpan[];
  initBugTrack: (overrides?: { tracing?: Partial<TracingOptions>; sdk?: Partial<Options> }) => void;
}

// Vitest reads the destructured keys of the first parameter to resolve fixture dependencies, so a
// fixture without dependencies has to spell out an empty pattern.
/* oxlint-disable no-empty-pattern */
const it = baseIt.extend<Fixtures>({
  // The root render span ends on a debounce, so the tests need to drive the clock.
  fakeTimers: [
    async ({}, use) => {
      vi.useFakeTimers();
      await use();
      vi.useRealTimers();
    },
    { auto: true },
  ],

  app: async ({}, use) => {
    await use(createTestApp());
  },

  uiSpans: async ({}, use) => {
    await use([]);
  },

  initBugTrack: async ({ app, uiSpans }, use) => {
    await use(({ tracing, sdk } = {}) => {
      const client = BugTrack.init({
        dsn: PUBLIC_DSN,
        defaultIntegrations: false,
        traceLifecycle: 'static',
        tracesSampleRate: 1,
        app,
        integrations: [BugTrack.vueIntegration({ tracingOptions: { timeout: ROOT_SPAN_TIMEOUT_MS, ...tracing } })],
        ...sdk,
      });

      client?.on('spanEnd', span => {
        const { name, attributes } = spanToJSON(span);
        if (attributes?.[BUGTRACK_ORIGIN_ATTRIBUTE] === VUE_SPAN_ORIGIN) {
          uiSpans.push({ name, op: attributes[BUGTRACK_OP_ATTRIBUTE] });
        }
      });
    });
    BugTrack.getCurrentScope().setClient(undefined);
  },
});
/* oxlint-enable no-empty-pattern */

describe('tracing mixin registration', () => {
  it('registers the tracing mixin on the app when tracing is enabled', ({ app, initBugTrack }) => {
    initBugTrack();

    expect(getRegisteredMixins(app)).toHaveLength(1);
  });

  it('registers no mixin when tracing is disabled', ({ app, initBugTrack }) => {
    initBugTrack({ sdk: { tracesSampleRate: undefined } });

    expect(getRegisteredMixins(app)).toEqual([]);
  });

  it('registers the tracing mixin on every app when an array of apps is passed', ({ initBugTrack }) => {
    const firstApp = createTestApp();
    const secondApp = createTestApp();

    initBugTrack({ sdk: { app: [firstApp, secondApp] } });

    expect(getRegisteredMixins(firstApp)).toHaveLength(1);
    expect(getRegisteredMixins(secondApp)).toHaveLength(1);
  });

  it('registers the tracing mixin on the constructor passed as `Vue` (Vue 2 setup)', ({ app, initBugTrack }) => {
    initBugTrack({ sdk: { app: undefined, Vue: app } });

    // The tracing mixin, plus the one that picks up the router for the route provider.
    expect(getRegisteredMixins(app)).toHaveLength(2);
  });
});

describe('tracing mixin span creation', () => {
  it('creates a root render span and a root component span when trackComponents is off', ({
    app,
    uiSpans,
    initBugTrack,
  }) => {
    initBugTrack();

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  it('creates a component span for a name listed in trackComponents', ({ app, uiSpans, initBugTrack }) => {
    initBugTrack({ tracing: { trackComponents: ['ChildComponent'] } });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Vue <ChildComponent>', op: UI_MOUNT_SPAN_OP },
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  it('creates no component span for a name missing from trackComponents', ({ app, uiSpans, initBugTrack }) => {
    initBugTrack({ tracing: { trackComponents: ['SomeOtherComponent'] } });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  // The mixin always tracks the root component: `isRootComponent || …` short-circuits before the
  // `trackComponents` filter runs. The following tests record what that means for each hook.

  it('tracks the root component for update hooks without trackComponents', async ({ uiSpans, initBugTrack }) => {
    const { app, message } = createReactiveTestApp();
    initBugTrack({ tracing: { hooks: ['update'] }, sdk: { app } });
    const container = document.createElement('div');

    await BugTrack.startSpan({ name: 'pageload' }, async () => {
      app.mount(container);
      message.value = 'updated message';
      // Works under fake timers: Vue flushes re-renders through microtasks, not timers.
      await nextTick();
      vi.advanceTimersByTime(ROOT_SPAN_TIMEOUT_MS + 1);
    });

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
      { name: 'Vue <Root>', op: UI_UPDATE_SPAN_OP },
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  // The mixin creates the root render span in the same `beforeCreate` handler, so the `create`
  // span has a parent even this early in `app.mount()`. The `create` operation maps to `ui.mount`.
  it('tracks the root component for create hooks without trackComponents', ({ app, uiSpans, initBugTrack }) => {
    initBugTrack({ tracing: { hooks: ['create'] } });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP }, // create
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP }, // mount (DEFAULT_HOOKS is always merged in)
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  // `activate` maps to the `activated`/`deactivated` hooks, which Vue only calls inside
  // `<KeepAlive>`. A root component is never kept alive, so `activate` produces no root span.
  it('does not track the root component for activate hooks', ({ app, uiSpans, initBugTrack }) => {
    initBugTrack({ tracing: { hooks: ['activate'] } });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  // Component spans are keyed by operation, not by span op, so `create` and `mount` each emit their
  // own root span even though both map to `ui.mount`.
  it('emits two root mount spans when both create and mount hooks are enabled', ({ app, uiSpans, initBugTrack }) => {
    initBugTrack({ tracing: { hooks: ['create', 'mount'] } });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP }, // create
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP }, // mount
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  // The debounce only waits for recorded render activity, so a child that never mounts records
  // none and cannot keep the root render span open.
  it('ends the root render span before a deferred child mounts', ({ uiSpans, initBugTrack }) => {
    const { app } = createAppWithDeferredChild();
    initBugTrack({ sdk: { app } });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  it('extends the root render span while children keep mounting within the timeout', async ({
    uiSpans,
    initBugTrack,
  }) => {
    const showChild = ref(false);
    const child = { name: 'ChildComponent', render: () => h('p', 'child') };
    const app = createApp({ name: 'RootComponent', render: () => h('div', [showChild.value ? h(child) : null]) });
    initBugTrack({ sdk: { app } });
    const container = document.createElement('div');

    await BugTrack.startSpan({ name: 'pageload' }, async () => {
      app.mount(container);

      vi.advanceTimersByTime(ROOT_SPAN_TIMEOUT_MS - 1);
      showChild.value = true;
      await nextTick();

      // The original deadline passes, but the child's mount pushed it out.
      vi.advanceTimersByTime(2);
      expect(uiSpans.map(span => span.op)).not.toContain(UI_RENDER_SPAN_OP);

      vi.advanceTimersByTime(ROOT_SPAN_TIMEOUT_MS + 1);
    });

    expect(uiSpans).toEqual([
      { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
      { name: 'Application Render', op: UI_RENDER_SPAN_OP },
    ]);
  });

  it('names UI spans after the component and preserves the original description when span streaming is enabled', ({
    app,
    uiSpans,
    initBugTrack,
  }) => {
    initBugTrack({ tracing: { trackComponents: ['ChildComponent'] }, sdk: { traceLifecycle: 'stream' } });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'ChildComponent', op: UI_MOUNT_SPAN_OP },
      { name: 'Root', op: UI_MOUNT_SPAN_OP },
      { name: 'Root', op: UI_RENDER_SPAN_OP },
    ]);
  });

  it('uses the component mount fallback for anonymous components when span streaming is enabled', ({
    uiSpans,
    initBugTrack,
  }) => {
    const anonymousChild = { render: () => h('p', 'child') };
    const app = createApp({ render: () => h('div', [h(anonymousChild)]) });
    initBugTrack({
      tracing: { trackComponents: true },
      sdk: { app, traceLifecycle: 'stream' },
    });

    mountUnderActiveSpan(app);

    expect(uiSpans).toEqual([
      { name: 'Component mount', op: UI_MOUNT_SPAN_OP },
      { name: 'Root', op: UI_MOUNT_SPAN_OP },
      { name: 'Root', op: UI_RENDER_SPAN_OP },
    ]);
  });

  // Vue 3 compiles `app.mixin()` down to a no-op returning the app when the `__VUE_OPTIONS_API__`
  // build flag is `false`. Nuxt 5 sets that flag by default (nuxt/nuxt#35791), so this stub matches
  // what those users run. The real build is covered by the `vue-3 (no Options API)` e2e variant.
  describe('when the Options API is disabled', () => {
    function disableOptionsApi(app: App): void {
      app.mixin = () => app;
    }

    it('creates the same UI spans as with the Options API enabled', ({ app, uiSpans, initBugTrack }) => {
      disableOptionsApi(app);
      initBugTrack();

      mountUnderActiveSpan(app);

      expect(uiSpans).toEqual([
        { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
        { name: 'Application Render', op: UI_RENDER_SPAN_OP },
      ]);
    });

    it('mounts the component tree', ({ app, initBugTrack }) => {
      disableOptionsApi(app);
      initBugTrack();

      const container = mountUnderActiveSpan(app);

      expect(container.innerHTML).toBe('<div><p>child</p></div>');
    });

    // Users rely on `const instance = app.mount(container)`; the wrap must not swallow it.
    it('returns the root instance from the wrapped mount', ({ app, initBugTrack }) => {
      disableOptionsApi(app);
      initBugTrack();
      const container = document.createElement('div');

      const rootInstance = app.mount(container);

      expect(rootInstance.$el).toBe(container.firstElementChild);
    });

    // Unlike the mixin path, the `app.mount()` wrap only observes the root, so a late child can
    // never extend the root render span here.
    it('ends the root render span before a deferred child mounts', ({ uiSpans, initBugTrack }) => {
      const { app } = createAppWithDeferredChild();
      disableOptionsApi(app);
      initBugTrack({ sdk: { app } });

      mountUnderActiveSpan(app);

      expect(uiSpans).toEqual([
        { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
        { name: 'Application Render', op: UI_RENDER_SPAN_OP },
      ]);
    });

    it('records no further spans when a child mounts after the root span ended', async ({ uiSpans, initBugTrack }) => {
      const { app, resolveChild } = createAppWithDeferredChild();
      disableOptionsApi(app);
      initBugTrack({ sdk: { app } });
      const container = mountUnderActiveSpan(app);

      resolveChild();
      // Async component resolution hops through several real microtasks before the re-render
      // flush, so poll until the child rendered; `vi.waitFor` advances the fake timers itself.
      await vi.waitFor(() => expect(container.innerHTML).toBe('<div><p>child</p></div>'));
      vi.advanceTimersByTime(ROOT_SPAN_TIMEOUT_MS + 1);
      expect(uiSpans).toEqual([
        { name: 'Vue <Root>', op: UI_MOUNT_SPAN_OP },
        { name: 'Application Render', op: UI_RENDER_SPAN_OP },
      ]);
    });

    it('attaches the Vue error handler', ({ app, initBugTrack }) => {
      disableOptionsApi(app);

      initBugTrack();

      expect(app.config.errorHandler).toBeDefined();
    });
  });
});

describe('Options API detection guard', () => {
  const OPTIONS_API_WARNING = expect.stringContaining('The Vue Options API is disabled');

  let consoleWarn: MockInstance<Console['warn']>;

  beforeEach(() => {
    consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleWarn.mockRestore();
  });

  // The default spans survive without the mixin (see the fallback tests above), so warning about a
  // default config would be noise on every Nuxt 5 app.
  it('does not warn with default options when the app dropped the tracing mixin', ({ app, initBugTrack }) => {
    app.mixin = () => app;

    initBugTrack();

    expect(consoleWarn).not.toHaveBeenCalledWith(OPTIONS_API_WARNING);
  });

  it('warns when trackComponents is enabled and the app dropped the tracing mixin', ({ app, initBugTrack }) => {
    app.mixin = () => app;

    initBugTrack({ tracing: { trackComponents: true } });

    expect(consoleWarn).toHaveBeenCalledWith(OPTIONS_API_WARNING);
  });

  it('warns when a tracked component list is configured and the app dropped the tracing mixin', ({
    app,
    initBugTrack,
  }) => {
    app.mixin = () => app;

    initBugTrack({ tracing: { trackComponents: ['ChildComponent'] } });

    expect(consoleWarn).toHaveBeenCalledWith(OPTIONS_API_WARNING);
  });

  // A custom `hooks` config also degrades without the mixin, but the fallback still covers
  // `mount` for the root, so only `trackComponents` is worth a warning.
  it('does not warn when only hooks are configured', ({ app, initBugTrack }) => {
    app.mixin = () => app;

    initBugTrack({ tracing: { hooks: ['update'] } });

    expect(consoleWarn).not.toHaveBeenCalledWith(OPTIONS_API_WARNING);
  });

  it('points a plain Vue app at its bundler config', ({ app, initBugTrack }) => {
    app.mixin = () => app;

    initBugTrack({ tracing: { trackComponents: true } });

    expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('`define` config of your bundler'));
    expect(consoleWarn).not.toHaveBeenCalledWith(expect.stringContaining('nuxt.config.ts'));
  });

  // `createNuxtApp()` sets `$nuxt` on the Vue app before the `app:created` hook the Nuxt SDK uses.
  it('points a Nuxt app at `nuxt.config.ts`', ({ app, initBugTrack }) => {
    app.mixin = () => app;
    Object.defineProperty(app, '$nuxt', { get: () => ({}) });

    initBugTrack({ tracing: { trackComponents: true } });

    expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('`vue: { optionsApi: true }`'));
  });

  it('does not warn when the app accepted the tracing mixin', ({ initBugTrack }) => {
    initBugTrack({ tracing: { trackComponents: true } });

    expect(consoleWarn).not.toHaveBeenCalledWith(OPTIONS_API_WARNING);
  });

  it('does not warn when tracing is disabled, because no mixin is registered', ({ app, initBugTrack }) => {
    app.mixin = () => app;

    initBugTrack({ tracing: { trackComponents: true }, sdk: { tracesSampleRate: undefined } });

    expect(consoleWarn).not.toHaveBeenCalledWith(OPTIONS_API_WARNING);
  });

  // A Vue 2 constructor has no `_context`, so the guard has nothing to read back and must stay quiet.
  it('does not warn for a Vue 2 constructor', ({ initBugTrack }) => {
    const vue2Constructor = { config: {}, mixin: () => {} };

    initBugTrack({ tracing: { trackComponents: true }, sdk: { app: undefined, Vue: vue2Constructor } });

    expect(consoleWarn).not.toHaveBeenCalledWith(OPTIONS_API_WARNING);
  });
});
