import { CULTURE_CALENDAR, CULTURE_LOCALE, CULTURE_TIMEZONE } from '@bugtrack/conventions/attributes';
import type { CultureContext, IntegrationFn } from '@bugtrack/core';
import { defineIntegration, safeSetSpanJSONAttributes } from '@bugtrack/core';
import { WINDOW } from '../helpers';

const INTEGRATION_NAME = 'CultureContext' as const;

const _cultureContextIntegration = (() => {
  return {
    name: INTEGRATION_NAME,
    preprocessEvent(event) {
      const culture = getCultureContext();

      if (culture) {
        event.contexts = {
          ...event.contexts,
          culture: { ...culture, ...event.contexts?.culture },
        };
      }
    },
    processSegmentSpan(span) {
      const culture = getCultureContext();

      if (culture) {
        safeSetSpanJSONAttributes(span, {
          [CULTURE_LOCALE]: culture.locale,
          [CULTURE_TIMEZONE]: culture.timezone,
          [CULTURE_CALENDAR]: culture.calendar,
        });
      }
    },
  };
}) satisfies IntegrationFn;

/**
 * Adds the user's locale, timezone and calendar to events.
 *
 * @example
 * ```js
 * import * as BugTrack from '@bugtrack/browser';
 *
 * BugTrack.init({
 *   integrations: [BugTrack.cultureContextIntegration()],
 * });
 * ```
 */
export const cultureContextIntegration = defineIntegration(_cultureContextIntegration);

/**
 * Returns the culture context from the browser's Intl API.
 */
function getCultureContext(): CultureContext | undefined {
  try {
    const intl = (WINDOW as { Intl?: typeof Intl }).Intl;
    if (!intl) {
      return undefined;
    }

    const options = intl.DateTimeFormat().resolvedOptions();

    return {
      locale: options.locale,
      timezone: options.timeZone,
      calendar: options.calendar,
    };
  } catch {
    // Ignore errors
    return undefined;
  }
}
