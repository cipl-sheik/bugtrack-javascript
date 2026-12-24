import { expect, test } from '@playwright/test';
import { collectStreamedSpans, getSpanOp, waitForStreamedSpan } from '@bugtrack-internal/test-utils';

test('sends a pageload span with a parameterized URL', async ({ page }) => {
  const pageloadSpanPromise = waitForStreamedSpan('ember-classic', span => {
    return span.is_segment && getSpanOp(span) === 'pageload';
  });

  await page.goto(`/`);

  const pageloadSpan = await pageloadSpanPromise;

  expect(pageloadSpan).toMatchObject({
    name: 'route:index',
    is_segment: true,
    attributes: {
      'bugtrack.op': { type: 'string', value: 'pageload' },
      'bugtrack.origin': { type: 'string', value: 'auto.pageload.ember' },
      'bugtrack.segment.name.source': { type: 'string', value: 'route' },
      'url.template': { type: 'string', value: '/' },
      'url.path': { type: 'string', value: '/' },
      'url.full': { type: 'string', value: expect.stringMatching(/^https?:\/\/localhost:\d+\/$/) },
    },
  });
});

test('sends a navigation span with a parameterized URL', async ({ page }) => {
  const pageloadSpanPromise = waitForStreamedSpan('ember-classic', span => {
    return span.is_segment && getSpanOp(span) === 'pageload';
  });

  const navigationSpanPromise = waitForStreamedSpan('ember-classic', span => {
    return span.is_segment && getSpanOp(span) === 'navigation';
  });

  await page.goto(`/`);
  await pageloadSpanPromise;

  const [_, navigationSpan] = await Promise.all([page.getByText('Tracing').click(), navigationSpanPromise]);

  expect(navigationSpan).toMatchObject({
    name: 'route:tracing',
    is_segment: true,
    attributes: {
      'bugtrack.op': { type: 'string', value: 'navigation' },
      'bugtrack.origin': { type: 'string', value: 'auto.navigation.ember' },
      'bugtrack.segment.name.source': { type: 'string', value: 'route' },
      'url.template': { type: 'string', value: '/tracing' },
      'url.path': { type: 'string', value: '/tracing' },
      'url.full': { type: 'string', value: expect.stringMatching(/^https?:\/\/localhost:\d+\/tracing$/) },
    },
  });
});

test('sends a navigation span even if the pageload span is still active', async ({ page }) => {
  const pageloadSpanPromise = waitForStreamedSpan('ember-classic', span => {
    return span.is_segment && getSpanOp(span) === 'pageload';
  });

  const navigationSpanPromise = waitForStreamedSpan('ember-classic', span => {
    return span.is_segment && getSpanOp(span) === 'navigation';
  });

  await page.goto(`/`);

  // immediately navigate to a different route
  const [_, pageloadSpan, navigationSpan] = await Promise.all([
    page.getByText('Tracing').click(),
    pageloadSpanPromise,
    navigationSpanPromise,
  ]);

  expect(pageloadSpan).toMatchObject({
    name: 'route:index',
    is_segment: true,
    attributes: {
      'bugtrack.op': { type: 'string', value: 'pageload' },
      'bugtrack.origin': { type: 'string', value: 'auto.pageload.ember' },
      'bugtrack.segment.name.source': { type: 'string', value: 'route' },
      'url.template': { type: 'string', value: '/' },
      'url.path': { type: 'string', value: '/' },
      'url.full': { type: 'string', value: expect.stringMatching(/^https?:\/\/localhost:\d+\/$/) },
    },
  });

  expect(navigationSpan).toMatchObject({
    name: 'route:tracing',
    is_segment: true,
    attributes: {
      'bugtrack.op': { type: 'string', value: 'navigation' },
      'bugtrack.origin': { type: 'string', value: 'auto.navigation.ember' },
      'bugtrack.segment.name.source': { type: 'string', value: 'route' },
      'url.template': { type: 'string', value: '/tracing' },
      'url.path': { type: 'string', value: '/tracing' },
      'url.full': { type: 'string', value: expect.stringMatching(/^https?:\/\/localhost:\d+\/tracing$/) },
    },
  });
});

test('captures correct spans for navigation', async ({ page }) => {
  const pageloadSpanPromise = waitForStreamedSpan('ember-classic', span => {
    return span.is_segment && getSpanOp(span) === 'pageload';
  });

  const spansPromise = collectStreamedSpans('ember-classic', spans => {
    const navigationSpan = spans.find(
      span => span.is_segment && getSpanOp(span) === 'navigation' && span.name === 'route:slow-loading-route.index',
    );

    return (
      !!navigationSpan &&
      spans.some(span => getSpanOp(span) === 'router' && span.parent_span_id === navigationSpan.span_id) &&
      spans.filter(
        span => getSpanOp(span) === 'function' && span.attributes['code.function.name']?.value === 'beforeModel',
      ).length >= 2 &&
      spans.filter(span => getSpanOp(span) === 'function' && span.attributes['code.function.name']?.value === 'model')
        .length >= 2 &&
      spans.filter(
        span => getSpanOp(span) === 'function' && span.attributes['code.function.name']?.value === 'afterModel',
      ).length >= 2 &&
      spans.filter(span => getSpanOp(span) === 'ui.task' && span.attributes['ember.runloop.queue']?.value === 'render')
        .length > 1
    );
  });

  await page.goto(`/tracing`);
  await pageloadSpanPromise;

  const [_, spans] = await Promise.all([page.getByText('Measure Things!').click(), spansPromise]);

  const navigationSpan = spans.find(
    span => span.is_segment && getSpanOp(span) === 'navigation' && span.name === 'route:slow-loading-route.index',
  );

  expect(navigationSpan).toMatchObject({
    name: 'route:slow-loading-route.index',
    is_segment: true,
    attributes: {
      'bugtrack.op': { type: 'string', value: 'navigation' },
      'bugtrack.origin': { type: 'string', value: 'auto.navigation.ember' },
      'bugtrack.segment.name.source': { type: 'string', value: 'route' },
      'url.template': { type: 'string', value: '/slow-loading-route' },
      'url.path': { type: 'string', value: '/slow-loading-route' },
      'url.full': { type: 'string', value: expect.stringMatching(/^https?:\/\/localhost:\d+\/slow-loading-route$/) },
    },
  });

  const transitionSpans = spans.filter(
    span => getSpanOp(span) === 'router' && span.parent_span_id === navigationSpan?.span_id,
  );
  const beforeModelSpans = spans.filter(
    span => getSpanOp(span) === 'function' && span.attributes['code.function.name']?.value === 'beforeModel',
  );
  const modelSpans = spans.filter(
    span => getSpanOp(span) === 'function' && span.attributes['code.function.name']?.value === 'model',
  );
  const afterModelSpans = spans.filter(
    span => getSpanOp(span) === 'function' && span.attributes['code.function.name']?.value === 'afterModel',
  );
  const renderSpans = spans.filter(
    span => getSpanOp(span) === 'ui.task' && span.attributes['ember.runloop.queue']?.value === 'render',
  );

  expect(transitionSpans).toHaveLength(1);
  expect(beforeModelSpans).toHaveLength(2);
  expect(modelSpans).toHaveLength(2);
  expect(afterModelSpans).toHaveLength(2);
  expect(renderSpans.length).toBeGreaterThan(1);

  expect(transitionSpans[0]).toMatchObject({
    name: 'Router',
    attributes: expect.objectContaining({
      'bugtrack.op': { type: 'string', value: 'router' },
      'bugtrack.origin': { type: 'string', value: 'auto.ui.ember' },
    }),
  });

  expect(beforeModelSpans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: 'beforeModel',
        attributes: expect.objectContaining({
          'code.function.name': { type: 'string', value: 'beforeModel' },
          'bugtrack.description': { type: 'string', value: 'slow-loading-route' },
          'bugtrack.op': { type: 'string', value: 'function' },
          'bugtrack.origin': { type: 'string', value: 'auto.ui.ember' },
        }),
      }),
      expect.objectContaining({
        name: 'beforeModel',
        attributes: expect.objectContaining({
          'code.function.name': { type: 'string', value: 'beforeModel' },
          'bugtrack.description': { type: 'string', value: 'slow-loading-route.index' },
          'bugtrack.op': { type: 'string', value: 'function' },
          'bugtrack.origin': { type: 'string', value: 'auto.ui.ember' },
        }),
      }),
    ]),
  );

  expect(modelSpans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: 'model',
        attributes: expect.objectContaining({
          'code.function.name': { type: 'string', value: 'model' },
          'bugtrack.description': { type: 'string', value: 'slow-loading-route' },
        }),
      }),
      expect.objectContaining({
        name: 'model',
        attributes: expect.objectContaining({
          'code.function.name': { type: 'string', value: 'model' },
          'bugtrack.description': { type: 'string', value: 'slow-loading-route.index' },
        }),
      }),
    ]),
  );

  expect(afterModelSpans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: 'afterModel',
        attributes: expect.objectContaining({
          'code.function.name': { type: 'string', value: 'afterModel' },
          'bugtrack.description': { type: 'string', value: 'slow-loading-route' },
        }),
      }),
      expect.objectContaining({
        name: 'afterModel',
        attributes: expect.objectContaining({
          'code.function.name': { type: 'string', value: 'afterModel' },
          'bugtrack.description': { type: 'string', value: 'slow-loading-route.index' },
        }),
      }),
    ]),
  );

  expect(renderSpans).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: 'UI task',
        attributes: expect.objectContaining({
          'ember.runloop.queue': { type: 'string', value: 'render' },
          'bugtrack.op': { type: 'string', value: 'ui.task' },
          'bugtrack.origin': { type: 'string', value: 'auto.ui.ember' },
          'bugtrack.description': { type: 'string', value: 'runloop' },
        }),
      }),
    ]),
  );
});

test('captures a `ui.resolve` span alongside the `ui.render` span for a component', async ({ page }) => {
  const spansPromise = collectStreamedSpans('ember-classic', spans => {
    return spans.some(span => getSpanOp(span) === 'ui.resolve') && spans.some(span => getSpanOp(span) === 'ui.render');
  });

  await page.goto(`/tracing`);

  const spans = await spansPromise;

  const resolveSpan = spans.find(span => getSpanOp(span) === 'ui.resolve')!;
  const renderSpan = spans.find(span => getSpanOp(span) === 'ui.render')!;

  expect(resolveSpan).toMatchObject({
    attributes: expect.objectContaining({
      'bugtrack.op': { type: 'string', value: 'ui.resolve' },
      'bugtrack.origin': { type: 'string', value: 'auto.ui.ember' },
      'ui.component_name': { type: 'string', value: resolveSpan.name },
    }),
  });

  expect(renderSpan).toMatchObject({
    attributes: expect.objectContaining({
      'bugtrack.op': { type: 'string', value: 'ui.render' },
      'bugtrack.origin': { type: 'string', value: 'auto.ui.ember' },
      'ui.component_name': { type: 'string', value: renderSpan.name },
    }),
  });
});
