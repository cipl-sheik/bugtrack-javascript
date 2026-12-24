/**
 * @vitest-environment jsdom
 */

import * as BugTrackCore from '@bugtrack/core';
import * as browserUtils from '@bugtrack/browser-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { breadcrumbsIntegration, BrowserClient, flush } from '../../src';
import { getDefaultBrowserClientOptions } from '../helper/browser-client-options';

describe('Breadcrumbs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    BugTrackCore.getCurrentScope().setClient(undefined);
  });

  it('Should add bugtrack breadcrumb', async () => {
    const client = new BrowserClient({
      ...getDefaultBrowserClientOptions(),
      dsn: 'https://username@domain/123',
      integrations: [breadcrumbsIntegration()],
    });

    BugTrackCore.setCurrentClient(client);
    client.init();

    const addBreadcrumbSpy = vi.spyOn(BugTrackCore, 'addBreadcrumb').mockImplementation(() => {});

    client.captureMessage('test');
    await flush(2000);

    expect(addBreadcrumbSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        category: 'bugtrack.event',
        message: 'test',
      }),
      expect.anything(),
    );
  });

  describe('empty request URLs', () => {
    function setup() {
      let fetchHandler: ((data: BugTrackCore.HandlerDataFetch) => void) | undefined;
      let xhrHandler: ((data: browserUtils.HandlerDataXhr) => void) | undefined;

      vi.spyOn(BugTrackCore, 'addFetchInstrumentationHandler').mockImplementation(handler => {
        fetchHandler = handler;
      });
      vi.spyOn(browserUtils, 'addXhrInstrumentationHandler').mockImplementation(handler => {
        xhrHandler = handler;
      });
      const addBreadcrumbSpy = vi.spyOn(BugTrackCore, 'addBreadcrumb').mockImplementation(() => {});

      const client = new BrowserClient({
        ...getDefaultBrowserClientOptions(),
        dsn: 'https://username@domain/123',
        integrations: [breadcrumbsIntegration()],
      });
      BugTrackCore.setCurrentClient(client);
      client.init();

      return { addBreadcrumbSpy, fetchHandler: fetchHandler!, xhrHandler: xhrHandler! };
    }

    const pageHref = 'https://app.example.com/users/42?token=secret#section';
    const expectedBreadcrumbUrl = 'https://app.example.com/users/42?token=[Filtered]';

    it('resolves an empty fetch URL against location.href, drops fragment, and filters query params', () => {
      vi.stubGlobal('location', { href: pageHref });
      const { addBreadcrumbSpy, fetchHandler } = setup();

      fetchHandler({
        fetchData: { method: 'GET', url: '' },
        args: [''],
        startTimestamp: 1,
        endTimestamp: 2,
        response: { status: 200 } as Response,
      });

      expect(addBreadcrumbSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ url: expectedBreadcrumbUrl }),
        }),
        expect.anything(),
      );
    });

    it('resolves an empty failed fetch URL against location.href, drops fragment, and filters query params', () => {
      vi.stubGlobal('location', { href: pageHref });
      const { addBreadcrumbSpy, fetchHandler } = setup();

      fetchHandler({
        fetchData: { method: 'GET', url: '' },
        args: [''],
        startTimestamp: 1,
        endTimestamp: 2,
        error: new TypeError('Failed to fetch'),
      });

      expect(addBreadcrumbSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ url: expectedBreadcrumbUrl }),
        }),
        expect.anything(),
      );
    });

    it('resolves an empty XHR URL against location.href, drops fragment, and filters query params', () => {
      vi.stubGlobal('location', { href: pageHref });
      const { addBreadcrumbSpy, xhrHandler } = setup();

      xhrHandler({
        xhr: {
          [browserUtils.BUGTRACK_XHR_DATA_KEY]: { method: 'GET', url: '', status_code: 200, request_headers: {} },
        },
        startTimestamp: 1,
        endTimestamp: 2,
      } as browserUtils.HandlerDataXhr);

      expect(addBreadcrumbSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ url: expectedBreadcrumbUrl }),
        }),
        expect.anything(),
      );
    });

    it('leaves non-empty URLs unchanged', () => {
      vi.stubGlobal('location', { href: pageHref });
      const { addBreadcrumbSpy, fetchHandler } = setup();

      fetchHandler({
        fetchData: { method: 'GET', url: '/api/users' },
        args: ['/api/users'],
        startTimestamp: 1,
        endTimestamp: 2,
        response: { status: 200 } as Response,
      });

      expect(addBreadcrumbSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ url: '/api/users' }),
        }),
        expect.anything(),
      );
    });
  });
  describe('dom breadcrumbs', () => {
    it('passes serialized attributes through dom.maskAttribute', () => {
      let domHandler: ((data: browserUtils.HandlerDataDom) => void) | undefined;
      vi.spyOn(browserUtils, 'addClickKeypressInstrumentationHandler').mockImplementation(handler => {
        domHandler = handler;
      });
      const addBreadcrumbSpy = vi.spyOn(BugTrackCore, 'addBreadcrumb').mockImplementation(() => {});
      const maskAttribute = vi.fn((key: string, value: string) =>
        ['aria-label', 'title'].includes(key) ? '***' : value,
      );

      const client = new BrowserClient({
        ...getDefaultBrowserClientOptions(),
        dsn: 'https://username@domain/123',
        integrations: [breadcrumbsIntegration({ dom: { maskAttribute } })],
      });
      BugTrackCore.setCurrentClient(client);
      client.init();

      document.body.innerHTML =
        '<div class="pane"><button id="reply" class="btn" type="button" aria-label="Reply to Jane" title="Jane Doe"></button></div>';
      const button = document.querySelector('button')!;

      domHandler!({ event: { target: button } as unknown as Event, name: 'click' });

      expect(addBreadcrumbSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'ui.click',
          message: 'div.pane > button#reply.btn[aria-label="***"][type="button"][title="***"]',
        }),
        expect.anything(),
      );
      expect(maskAttribute).toHaveBeenCalledWith('aria-label', 'Reply to Jane', button);
    });
  });
});
