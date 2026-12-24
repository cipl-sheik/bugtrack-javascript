import { createFetchIntegration } from '@bugtrack/core';

/**
 * Traces outgoing `fetch` requests, records breadcrumbs for them, and attaches trace propagation headers.
 */
export const fetchIntegration = createFetchIntegration({
  name: 'Fetch',
  spanOrigin: 'auto.http.fetch',
});
