import type { H3Event } from 'h3';
import type { NitroAppPlugin } from 'nitropack';
import type { NuxtRenderHTMLContext } from 'nuxt/app';
import { bugtrackCaptureErrorHook } from '../hooks/captureErrorHook';
import { addBugTrackPageMetaTags, recordRequestStart } from '../utils/pageMetaTags';

export default (nitroApp => {
  nitroApp.hooks.hook('error', bugtrackCaptureErrorHook);

  nitroApp.hooks.hook('request', recordRequestStart);
  nitroApp.hooks.hook('render:html', (html: NuxtRenderHTMLContext, { event }: { event: H3Event }) => {
    addBugTrackPageMetaTags(html.head, event);
  });
}) satisfies NitroAppPlugin;
