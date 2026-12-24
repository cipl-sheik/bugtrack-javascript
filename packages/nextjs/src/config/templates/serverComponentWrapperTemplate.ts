// @ts-expect-error Because we cannot be sure if the RequestAsyncStorage module exists (it is not part of the Next.js public
// API) we use a shim if it doesn't exist. The logic for this is in the wrapping loader.
import * as origModule from '__BUGTRACK_NEXTJS_REQUEST_ASYNC_STORAGE_SHIM__';
// @ts-expect-error We use `__BUGTRACK_WRAPPING_TARGET_FILE__` as a placeholder for the path to the file being wrapped.
import * as serverComponentModule from '__BUGTRACK_WRAPPING_TARGET_FILE__';
import type { WebFetchHeaders } from '@bugtrack/core';
import * as BugTrack from '@bugtrack/nextjs';
import type { RequestAsyncStorage } from './requestAsyncStorageShim';

type NextAsyncStorageModule =
  | {
      workUnitAsyncStorage: RequestAsyncStorage;
    }
  | {
      requestAsyncStorage: RequestAsyncStorage;
    };

const asyncStorageModule = { ...origModule } as NextAsyncStorageModule;

const requestAsyncStorage: RequestAsyncStorage | undefined =
  'workUnitAsyncStorage' in asyncStorageModule
    ? asyncStorageModule.workUnitAsyncStorage
    : 'requestAsyncStorage' in asyncStorageModule
      ? asyncStorageModule.requestAsyncStorage
      : undefined;

declare const serverComponentModule: {
  default: unknown;
  generateMetadata?: () => unknown;
  generateImageMetadata?: () => unknown;
  generateViewport?: () => unknown;
};

const serverComponent = serverComponentModule.default;

let wrappedServerComponent;
if (typeof serverComponent === 'function') {
  // For some odd Next.js magic reason, `headers()` will not work if used inside `wrapServerComponentsWithBugTrack`.
  // Current assumption is that Next.js applies some loader magic to userfiles, but not files in node_modules. This file
  // is technically a userfile so it gets the loader magic applied.
  wrappedServerComponent = new Proxy(serverComponent, {
    apply: (originalFunction: (...args: unknown[]) => unknown, thisArg, args) => {
      let bugtrackTraceHeader: string | undefined | null = undefined;
      let baggageHeader: string | undefined | null = undefined;
      let headers: WebFetchHeaders | undefined = undefined;

      // We try-catch here just in `requestAsyncStorage` is undefined since it may not be defined
      try {
        const requestAsyncStore = requestAsyncStorage?.getStore();
        bugtrackTraceHeader = requestAsyncStore?.headers.get('bugtrack-trace') ?? undefined;
        baggageHeader = requestAsyncStore?.headers.get('baggage') ?? undefined;
        headers = requestAsyncStore?.headers;
      } catch {
        /** empty */
      }

      return BugTrack.wrapServerComponentWithBugTrack(originalFunction, {
        componentRoute: '__ROUTE__',
        // @ts-expect-error Used as a placeholder
        componentType: '__COMPONENT_TYPE__',
        bugtrackTraceHeader,
        baggageHeader,
        headers,
      }).apply(thisArg, args);
    },
  });
} else {
  wrappedServerComponent = serverComponent;
}

export const generateMetadata = serverComponentModule.generateMetadata
  ? BugTrack.wrapGenerationFunctionWithBugTrack(serverComponentModule.generateMetadata, {
      componentRoute: '__ROUTE__',
      componentType: '__COMPONENT_TYPE__',
      generationFunctionIdentifier: 'generateMetadata',
      requestAsyncStorage,
    })
  : undefined;

export const generateImageMetadata = serverComponentModule.generateImageMetadata
  ? BugTrack.wrapGenerationFunctionWithBugTrack(serverComponentModule.generateImageMetadata, {
      componentRoute: '__ROUTE__',
      componentType: '__COMPONENT_TYPE__',
      generationFunctionIdentifier: 'generateImageMetadata',
      requestAsyncStorage,
    })
  : undefined;

export const generateViewport = serverComponentModule.generateViewport
  ? BugTrack.wrapGenerationFunctionWithBugTrack(serverComponentModule.generateViewport, {
      componentRoute: '__ROUTE__',
      componentType: '__COMPONENT_TYPE__',
      generationFunctionIdentifier: 'generateViewport',
      requestAsyncStorage,
    })
  : undefined;

// Re-export anything exported by the page module we're wrapping. When processing this code, Rollup is smart enough to
// not include anything whose name matches something we've explicitly exported above.
// @ts-expect-error See above
export * from '__BUGTRACK_WRAPPING_TARGET_FILE__';

export default wrappedServerComponent;
