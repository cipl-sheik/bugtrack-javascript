import {
  browserTracingIntegration as originalBrowserTracingIntegration,
  startBrowserTracingPageLoadSpan,
  WINDOW,
} from '@bugtrack/browser';
import type { Client, Integration, TransactionSource } from '@bugtrack/core';
import { defineIntegration, debug, hasSpanStreamingEnabled, PAGELOAD_SPAN_NAME_FALLBACK } from '@bugtrack/core';
import { _INTERNAL_withCacheOrigin } from '@bugtrack/core/browser';
import { DEBUG_BUILD } from '../debug-build';
import { BUGTRACK_SEGMENT_NAME_SOURCE, URL_TEMPLATE, BUGTRACK_ORIGIN } from '@bugtrack/conventions/attributes';

/**
 * Returns the value of a meta-tag
 */
function getMetaContent(metaName: string): string | undefined {
  const optionalDocument = WINDOW.document as (typeof WINDOW)['document'] | undefined;
  const metaTag = optionalDocument?.querySelector(`meta[name=${metaName}]`);
  return metaTag?.getAttribute('content') || undefined;
}

function _browserTracingIntegration(
  options: Parameters<typeof originalBrowserTracingIntegration>[0] = {},
): Integration {
  const integration = originalBrowserTracingIntegration({ ...options, instrumentPageLoad: false });

  return {
    ...integration,
    afterAllSetup(client) {
      // Original integration afterAllSetup call
      integration.afterAllSetup?.(client);

      if (WINDOW.location) {
        if (options.instrumentPageLoad != false) {
          const { name, source } = getPageloadSpanName(client);

          startBrowserTracingPageLoadSpan(
            client,
            _INTERNAL_withCacheOrigin(
              {
                name,
                attributes: {
                  [BUGTRACK_SEGMENT_NAME_SOURCE]: source,
                  [BUGTRACK_ORIGIN]: 'auto.pageload.astro',
                  ...(source === 'route' && { [URL_TEMPLATE]: name }),
                },
              },
              'static',
            ),
          );
        }
      }
    },
  };
}

/**
 * Traces pageloads and navigations in Astro apps, with spans named after the route.
 */
export const browserTracingIntegration: typeof _browserTracingIntegration =
  defineIntegration(_browserTracingIntegration);

function getPageloadSpanName(client: Client): { name: string; source: TransactionSource } {
  try {
    const routeNameFromMetaTags = getMetaContent('bugtrack-route-name');
    if (routeNameFromMetaTags) {
      const decodedRouteName = decodeURIComponent(routeNameFromMetaTags);

      DEBUG_BUILD && debug.log(`[Tracing] Using route name from BugTrack HTML meta-tag: ${decodedRouteName}`);

      return {
        name: decodedRouteName,
        source: 'route',
      };
    }
  } catch {
    // fail silently if decoding or reading the meta tag fails
  }
  return {
    // With span streaming, span names have to be low cardinality, so we can't fall back to the URL.
    name: hasSpanStreamingEnabled(client) ? PAGELOAD_SPAN_NAME_FALLBACK : WINDOW.location.pathname,
    source: 'url',
  };
}
