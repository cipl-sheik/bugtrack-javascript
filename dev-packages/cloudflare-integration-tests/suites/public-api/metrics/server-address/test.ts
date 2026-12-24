import type { SerializedMetricContainer } from '@bugtrack/core';
import { expect, it } from 'vitest';
import { createRunner } from '../../../../runner';

it('should add server.address attribute to metrics when serverName is set', async ({ signal }) => {
  const runner = createRunner(__dirname)
    .expect(envelope => {
      const metric = envelope[1]?.[0]?.[1] as SerializedMetricContainer;

      expect(metric.items[0]).toEqual(
        expect.objectContaining({
          name: 'test.counter',
          type: 'counter',
          value: 1,
          timestamp: expect.any(Number),
          trace_id: expect.any(String),
          attributes: {
            endpoint: {
              type: 'string',
              value: '/api/test',
            },
            'bugtrack.environment': {
              type: 'string',
              value: 'test',
            },
            'bugtrack.release': {
              type: 'string',
              value: expect.any(String),
            },
            'bugtrack.sdk.name': {
              type: 'string',
              value: 'bugtrack.javascript.cloudflare',
            },
            'bugtrack.sdk.version': {
              type: 'string',
              value: expect.any(String),
            },
            'bugtrack.timestamp.sequence': {
              type: 'integer',
              value: expect.any(Number),
            },
            'server.address': {
              type: 'string',
              value: 'mi-servidor.com',
            },
          },
        }),
      );
    })
    .start(signal);
  await runner.makeRequest('get', '/');
  await runner.completed();
});
