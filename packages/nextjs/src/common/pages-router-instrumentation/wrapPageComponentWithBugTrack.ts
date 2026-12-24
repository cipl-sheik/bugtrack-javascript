import {
  isObjectLike,
  addNonEnumerableProperty,
  captureException,
  extractTraceparentData,
  getCurrentScope,
  withIsolationScope,
} from '@bugtrack/core';

interface FunctionComponent {
  (...args: unknown[]): unknown;
}

interface ClassComponent {
  new (...args: unknown[]): {
    props?: unknown;
    render(...args: unknown[]): unknown;
  };
}

function storeCapturedEventIdOnError(error: unknown, eventId: string | undefined): void {
  if (isObjectLike(error)) {
    addNonEnumerableProperty(error, '__bugtrack_event_id__', eventId);
  }
}

function isReactClassComponent(target: unknown): target is ClassComponent {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  return typeof target === 'function' && target?.prototype?.isReactComponent;
}

/**
 * Wraps a page component with BugTrack error instrumentation.
 */
export function wrapPageComponentWithBugTrack(pageComponent: FunctionComponent | ClassComponent): unknown {
  if (isReactClassComponent(pageComponent)) {
    return class BugTrackWrappedPageComponent extends pageComponent {
      public render(...args: unknown[]): unknown {
        return withIsolationScope(() => {
          const scope = getCurrentScope();
          // We extract the bugtrack trace data that is put in the component props by datafetcher wrappers
          const bugtrackTraceData =
            isObjectLike(this.props) &&
            '_bugtrackTraceData' in this.props &&
            typeof this.props._bugtrackTraceData === 'string'
              ? this.props._bugtrackTraceData
              : undefined;

          if (bugtrackTraceData) {
            const traceparentData = extractTraceparentData(bugtrackTraceData);
            scope.setContext('trace', {
              span_id: traceparentData?.parentSpanId,
              trace_id: traceparentData?.traceId,
            });
          }

          try {
            return super.render(...args);
          } catch (e) {
            const eventId = captureException(e, {
              mechanism: {
                handled: false,
                type: 'auto.function.nextjs.page_class',
              },
            });
            storeCapturedEventIdOnError(e, eventId);
            throw e;
          }
        });
      }
    };
  } else if (typeof pageComponent === 'function') {
    return new Proxy(pageComponent, {
      apply(target, thisArg, argArray: [{ _bugtrackTraceData?: string } | undefined]) {
        return withIsolationScope(() => {
          const scope = getCurrentScope();
          // We extract the bugtrack trace data that is put in the component props by datafetcher wrappers
          const bugtrackTraceData = argArray?.[0]?._bugtrackTraceData;

          if (bugtrackTraceData) {
            const traceparentData = extractTraceparentData(bugtrackTraceData);
            scope.setContext('trace', {
              span_id: traceparentData?.parentSpanId,
              trace_id: traceparentData?.traceId,
            });
          }

          try {
            return target.apply(thisArg, argArray);
          } catch (e) {
            const eventId = captureException(e, {
              mechanism: {
                handled: false,
                type: 'auto.function.nextjs.page_function',
              },
            });
            storeCapturedEventIdOnError(e, eventId);
            throw e;
          }
        });
      },
    });
  } else {
    return pageComponent;
  }
}
