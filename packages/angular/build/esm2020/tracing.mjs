import { Directive, Injectable, Input, NgModule } from '@angular/core';
// Duplicated import to work around a TypeScript bug where it'd complain that `Router` isn't imported as a type.
// We need to import it as a value to satisfy Angular dependency injection. So:
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { NavigationCancel, NavigationError } from '@angular/router';
import { NavigationEnd, NavigationStart, ResolveEnd } from '@angular/router';
import { browserTracingIntegration as originalBrowserTracingIntegration, getActiveSpan, getClient, getCurrentScope, getRootSpan, spanToJSON, startBrowserTracingNavigationSpan, startInactiveSpan, getAbsoluteUrl, } from '@bugtrack/browser';
import { BUGTRACK_SEGMENT_NAME_SOURCE, CODE_FUNCTION_NAME, BUGTRACK_OP, URL_FULL, URL_PATH, URL_TEMPLATE, BUGTRACK_DESCRIPTION, UI_COMPONENT_NAME, BUGTRACK_ORIGIN, } from '@bugtrack/conventions/attributes';
import { FUNCTION, ROUTER } from '@bugtrack/conventions/op';
import { defineIntegration, debug, hasSpanStreamingEnabled, NAVIGATION_SPAN_NAME_FALLBACK, parseStringToURLObject, ROUTER_SPAN_NAME_FALLBACK, stripUrlQueryAndFragment, timestampInSeconds, filterCollectedUrl, FUNCTION_SPAN_NAME_FALLBACK, UI_MOUNT_SPAN_NAME_FALLBACK, } from '@bugtrack/core';
import { Subscription } from 'rxjs';
import { filter, tap } from 'rxjs/operators';
import { UI_MOUNT } from '@bugtrack/conventions/op';
import { IS_DEBUG_BUILD } from './flags';
import { runOutsideAngular } from './zone';
import * as i0 from "@angular/core";
import * as i1 from "@angular/router";
let instrumentationInitialized;
function _browserTracingIntegration(options = {}) {
    // If the user opts out to set this up, we just don't initialize this.
    // That way, the TraceService will not actually do anything, functionally disabling this.
    if (options.instrumentNavigation !== false) {
        instrumentationInitialized = true;
    }
    return originalBrowserTracingIntegration({
        ...options,
        instrumentNavigation: false,
    });
}
/**
 * Traces pageloads and navigations in Angular apps, with spans named after the Angular Router route.
 *
 * Use this integration in combination with `TraceService`.
 */
export const browserTracingIntegration = defineIntegration(_browserTracingIntegration);
/**
 * This function is extracted to make unit testing easier.
 */
export function _updateSpanAttributesForParametrizedUrl(route, url, span) {
    if (!span) {
        return;
    }
    const attributes = spanToJSON(span).attributes;
    if (!attributes || attributes[BUGTRACK_SEGMENT_NAME_SOURCE] === 'url') {
        span.updateName(route);
        const absoluteUrl = getAbsoluteUrl(url);
        span.setAttributes({
            [BUGTRACK_ORIGIN]: `auto.${attributes[BUGTRACK_OP]}.angular`,
            [BUGTRACK_SEGMENT_NAME_SOURCE]: 'route',
            [URL_FULL]: filterCollectedUrl(absoluteUrl),
            [URL_PATH]: parseStringToURLObject(absoluteUrl)?.pathname,
            [URL_TEMPLATE]: route,
        });
    }
}
/**
 * Angular's Service responsible for hooking into Angular Router and tracking current navigation process.
 * Creates a new transaction for every route change and measures a duration of routing process.
 */
export class TraceService {
    constructor(_router) {
        this._router = _router;
        this.navStart$ = this._router.events.pipe(filter((event) => event instanceof NavigationStart), tap(navigationEvent => {
            if (!instrumentationInitialized) {
                IS_DEBUG_BUILD &&
                    debug.error('Angular integration has tracing enabled, but Tracing integration is not configured');
                return;
            }
            if (this._routingSpan) {
                this._routingSpan.end();
                this._routingSpan = null;
            }
            const client = getClient();
            const strippedUrl = stripUrlQueryAndFragment(navigationEvent.url);
            if (client) {
                // see comment in `_isPageloadOngoing` for rationale
                if (!this._isPageloadOngoing()) {
                    runOutsideAngular(() => {
                        startBrowserTracingNavigationSpan(client, {
                            // With span streaming, span names have to be low cardinality. The parameterized route
                            // is only known on `ResolveEnd`, which updates the span name then.
                            name: hasSpanStreamingEnabled(client) ? NAVIGATION_SPAN_NAME_FALLBACK : strippedUrl,
                            attributes: {
                                [BUGTRACK_ORIGIN]: 'auto.navigation.angular',
                                [BUGTRACK_SEGMENT_NAME_SOURCE]: 'url',
                            },
                        }, {
                            url: getAbsoluteUrl(navigationEvent.url),
                        });
                    });
                }
                else {
                    // The first time we end up here, we set the pageload flag to false
                    // Subsequent navigations are going to get their own navigation root span
                    // even if the pageload root span is still ongoing.
                    this._pageloadOngoing = false;
                }
                this._routingSpan =
                    runOutsideAngular(() => startInactiveSpan({
                        // With span streaming, span names have to be low cardinality. The parameterized route is only
                        // known at `ResolveEnd`, well after this span starts, so there is nothing but the fallback.
                        name: hasSpanStreamingEnabled(client) ? ROUTER_SPAN_NAME_FALLBACK : `${navigationEvent.url}`,
                        attributes: {
                            [BUGTRACK_OP]: ROUTER,
                            [BUGTRACK_ORIGIN]: 'auto.ui.angular',
                            [URL_FULL]: strippedUrl,
                            navigationTrigger: navigationEvent.navigationTrigger,
                        },
                    })) || null;
                return;
            }
        }));
        // The ResolveEnd event is fired when the Angular router has resolved the URL and
        // the parameter<->value mapping. It holds the new resolved router state with
        // the mapping and the new URL.
        // Only After this event, the route is activated, meaning that the transaction
        // can be updated with the parameterized route name before e.g. the route's root
        // component is initialized. This should be early enough before outgoing requests
        // are made from the new route, with the exceptions of requests being made during
        // a navigation.
        this.resEnd$ = this._router.events.pipe(filter((event) => event instanceof ResolveEnd), tap(event => {
            const route = getParameterizedRouteFromSnapshot(event.state.root);
            if (route) {
                getCurrentScope().setTransactionName(route);
            }
            const activeSpan = getActiveSpan();
            const rootSpan = activeSpan && getRootSpan(activeSpan);
            _updateSpanAttributesForParametrizedUrl(route, event.urlAfterRedirects, rootSpan);
        }));
        this.navEnd$ = this._router.events.pipe(filter(event => event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError), tap(() => {
            if (this._routingSpan) {
                runOutsideAngular(() => {
                    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                    this._routingSpan.end();
                });
                this._routingSpan = null;
            }
        }));
        this._routingSpan = null;
        this._pageloadOngoing = true;
        this._subscription = new Subscription();
        this._subscription.add(this.navStart$.subscribe());
        this._subscription.add(this.resEnd$.subscribe());
        this._subscription.add(this.navEnd$.subscribe());
    }
    /**
     * This is used to prevent memory leaks when the root view is created and destroyed multiple times,
     * since `subscribe` callbacks capture `this` and prevent many resources from being GC'd.
     */
    ngOnDestroy() {
        this._subscription.unsubscribe();
    }
    /**
     * We only _avoid_ creating a navigation root span in one case:
     *
     * There is an ongoing pageload span AND the router didn't yet emit the first navigation start event
     *
     * The first navigation start event will create the child routing span
     * and update the pageload root span name on ResolveEnd.
     *
     * There's an edge case we need to avoid here: If the router fires the first navigation start event
     * _after_ the pageload root span finished. This is why we check for the pageload root span.
     * Possible real-world scenario: Angular application and/or router is bootstrapped after the pageload
     * idle root span finished
     *
     * The overall rationale is:
     * - if we already avoided creating a navigation root span once, we don't avoid it again
     *   (i.e. set `_pageloadOngoing` to `false`)
     * - if `_pageloadOngoing` is already `false`, create a navigation root span
     * - if there's no active/pageload root span, create a navigation root span
     * - only if there's an ongoing pageload root span AND `_pageloadOngoing` is still `true,
     *   don't create a navigation root span
     */
    _isPageloadOngoing() {
        if (!this._pageloadOngoing) {
            // pageload is already finished, no need to update
            return false;
        }
        const activeSpan = getActiveSpan();
        if (!activeSpan) {
            this._pageloadOngoing = false;
            return false;
        }
        const rootSpan = getRootSpan(activeSpan);
        this._pageloadOngoing = spanToJSON(rootSpan).attributes[BUGTRACK_OP] === 'pageload';
        return this._pageloadOngoing;
    }
}
TraceService.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceService, deps: [{ token: i1.Router }], target: i0.ɵɵFactoryTarget.Injectable });
TraceService.ɵprov = i0.ɵɵngDeclareInjectable({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceService, providedIn: 'root' });
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceService, decorators: [{
            type: Injectable,
            args: [{ providedIn: 'root' }]
        }], ctorParameters: function () { return [{ type: i1.Router }]; } });
/**
 * Captures the initialization lifecycle of the component this directive is applied to.
 * Specifically, this directive measures the time between `ngOnInit` and `ngAfterViewInit`
 * of the component.
 *
 * Falls back to the component's selector if no name is provided.
 *
 * @example
 * ```html
 * <app-my-component trace="myComponent"></app-my-component>
 * ```
 */
export class TraceDirective {
    constructor(_host) {
        this._host = _host;
    }
    /**
     * Implementation of OnInit lifecycle method
     * @inheritdoc
     */
    ngOnInit() {
        if (!this.componentName) {
            // Technically, the `trace` binding should always be provided.
            // However, if it is incorrectly declared on the element without a
            // value (e.g., `<app-component trace />`), we fall back to using `tagName`
            // (which is e.g. `APP-COMPONENT`).
            this.componentName = this._host.nativeElement.tagName.toLowerCase();
        }
        if (getActiveSpan()) {
            const client = getClient();
            const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
            const componentName = this.componentName;
            const description = `<${componentName}>`;
            this._tracingSpan = runOutsideAngular(() => startInactiveSpan({
                name: hasSpanStreaming ? componentName : description,
                attributes: {
                    [BUGTRACK_OP]: UI_MOUNT,
                    [BUGTRACK_ORIGIN]: 'auto.ui.angular.trace_directive',
                    [UI_COMPONENT_NAME]: componentName,
                    ...(hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }),
                },
            }));
        }
    }
    /**
     * Implementation of AfterViewInit lifecycle method
     * @inheritdoc
     */
    ngAfterViewInit() {
        const span = this._tracingSpan;
        if (span) {
            runOutsideAngular(() => span.end());
        }
    }
}
TraceDirective.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceDirective, deps: [{ token: i0.ElementRef }], target: i0.ɵɵFactoryTarget.Directive });
TraceDirective.ɵdir = i0.ɵɵngDeclareDirective({ minVersion: "14.0.0", version: "14.3.0", type: TraceDirective, selector: "[trace]", inputs: { componentName: ["trace", "componentName"] }, ngImport: i0 });
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceDirective, decorators: [{
            type: Directive,
            args: [{ selector: '[trace]' }]
        }], ctorParameters: function () { return [{ type: i0.ElementRef }]; }, propDecorators: { componentName: [{
                type: Input,
                args: ['trace']
            }] } });
/**
 * A module serves as a single compilation unit for the `TraceDirective` and can be re-used by any other module.
 */
export class TraceModule {
}
TraceModule.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceModule, deps: [], target: i0.ɵɵFactoryTarget.NgModule });
TraceModule.ɵmod = i0.ɵɵngDeclareNgModule({ minVersion: "14.0.0", version: "14.3.0", ngImport: i0, type: TraceModule, declarations: [TraceDirective], exports: [TraceDirective] });
TraceModule.ɵinj = i0.ɵɵngDeclareInjector({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceModule });
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: TraceModule, decorators: [{
            type: NgModule,
            args: [{
                    declarations: [TraceDirective],
                    exports: [TraceDirective],
                }]
        }] });
/**
 * Decorator function that can be used to capture initialization lifecycle of the whole component.
 */
export function TraceClass(options) {
    const tracingSpans = new WeakMap();
    /* eslint-disable @typescript-eslint/no-unsafe-member-access */
    return target => {
        const componentName = options?.name || target.name;
        const originalOnInit = target.prototype.ngOnInit;
        target.prototype.ngOnInit = function (...args) {
            const client = getClient();
            const hasSpanStreaming = !!client && hasSpanStreamingEnabled(client);
            const description = `<${options?.name || 'unnamed'}>`;
            const tracingSpan = runOutsideAngular(() => startInactiveSpan({
                onlyIfParent: true,
                name: hasSpanStreaming ? componentName || UI_MOUNT_SPAN_NAME_FALLBACK : description,
                attributes: {
                    [BUGTRACK_OP]: UI_MOUNT,
                    [BUGTRACK_ORIGIN]: 'auto.ui.angular.trace_class_decorator',
                    ...(componentName && { [UI_COMPONENT_NAME]: componentName }),
                    ...(hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }),
                },
            }));
            tracingSpans.set(this, tracingSpan);
            if (originalOnInit) {
                return originalOnInit.apply(this, args);
            }
        };
        const originalAfterViewInit = target.prototype.ngAfterViewInit;
        target.prototype.ngAfterViewInit = function (...args) {
            const tracingSpan = tracingSpans.get(this);
            if (tracingSpan) {
                runOutsideAngular(() => tracingSpan.end());
                tracingSpans.delete(this);
            }
            if (originalAfterViewInit) {
                return originalAfterViewInit.apply(this, args);
            }
        };
    };
    /* eslint-enable @typescript-eslint/no-unsafe-member-access */
}
/**
 * Decorator function that can be used to capture a single lifecycle methods of the component.
 */
export function TraceMethod(options) {
    return (_target, propertyKey, descriptor) => {
        const originalMethod = descriptor.value;
        descriptor.value = function (...args) {
            const now = timestampInSeconds();
            const methodName = options?.name;
            const description = `<${methodName || 'unnamed'}>`;
            const client = getClient();
            const hasSpanStreaming = client && hasSpanStreamingEnabled(client);
            const name = hasSpanStreaming ? methodName || FUNCTION_SPAN_NAME_FALLBACK : description;
            runOutsideAngular(() => {
                startInactiveSpan({
                    onlyIfParent: true,
                    name,
                    startTime: now,
                    attributes: {
                        [BUGTRACK_OP]: FUNCTION,
                        [BUGTRACK_ORIGIN]: 'auto.ui.angular.trace_method_decorator',
                        // override description inference by Relay to preserve the original (transaction-based) description.
                        // bugtrack-conventions can't map the special case with the angle brackets.
                        ...(hasSpanStreaming && { [BUGTRACK_DESCRIPTION]: description }),
                        [CODE_FUNCTION_NAME]: methodName || String(propertyKey),
                    },
                }).end(now);
            });
            if (originalMethod) {
                // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
                return originalMethod.apply(this, args);
            }
        };
        return descriptor;
    };
}
/**
 * Takes the parameterized route from a given ActivatedRouteSnapshot and concatenates the snapshot's
 * child route with its parent to produce the complete parameterized URL of the activated route.
 * This happens recursively until the last child (i.e. the end of the URL) is reached.
 *
 * @param route the ActivatedRouteSnapshot of which its path and its child's path is concatenated
 *
 * @returns the concatenated parameterized route string
 */
export function getParameterizedRouteFromSnapshot(route) {
    const parts = [];
    let currentRoute = route?.firstChild;
    while (currentRoute) {
        const path = currentRoute?.routeConfig && currentRoute.routeConfig.path;
        if (path === null || path === undefined) {
            break;
        }
        parts.push(path);
        currentRoute = currentRoute.firstChild;
    }
    const fullPath = parts.filter(part => part).join('/');
    return fullPath ? `/${fullPath}/` : '/';
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoidHJhY2luZy5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy90cmFjaW5nLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUlBLE9BQU8sRUFBRSxTQUFTLEVBQUUsVUFBVSxFQUFFLEtBQUssRUFBRSxRQUFRLEVBQUUsTUFBTSxlQUFlLENBQUM7QUFFdkUsZ0hBQWdIO0FBQ2hILCtFQUErRTtBQUMvRSxzRUFBc0U7QUFDdEUsT0FBTyxFQUFFLGdCQUFnQixFQUFFLGVBQWUsRUFBVSxNQUFNLGlCQUFpQixDQUFDO0FBQzVFLE9BQU8sRUFBRSxhQUFhLEVBQUUsZUFBZSxFQUFFLFVBQVUsRUFBRSxNQUFNLGlCQUFpQixDQUFDO0FBQzdFLE9BQU8sRUFDTCx5QkFBeUIsSUFBSSxpQ0FBaUMsRUFDOUQsYUFBYSxFQUNiLFNBQVMsRUFDVCxlQUFlLEVBQ2YsV0FBVyxFQUNYLFVBQVUsRUFDVixpQ0FBaUMsRUFDakMsaUJBQWlCLEVBQ2pCLGNBQWMsR0FDZixNQUFNLG1CQUFtQixDQUFDO0FBQzNCLE9BQU8sRUFDTCw0QkFBNEIsRUFDNUIsa0JBQWtCLEVBQ2xCLFdBQVcsRUFDWCxRQUFRLEVBQ1IsUUFBUSxFQUNSLFlBQVksRUFDWixvQkFBb0IsRUFDcEIsaUJBQWlCLEVBQ2pCLGVBQWUsR0FDaEIsTUFBTSxrQ0FBa0MsQ0FBQztBQUMxQyxPQUFPLEVBQUUsUUFBUSxFQUFFLE1BQU0sRUFBRSxNQUFNLDBCQUEwQixDQUFDO0FBRTVELE9BQU8sRUFDTCxpQkFBaUIsRUFDakIsS0FBSyxFQUNMLHVCQUF1QixFQUN2Qiw2QkFBNkIsRUFDN0Isc0JBQXNCLEVBQ3RCLHlCQUF5QixFQUN6Qix3QkFBd0IsRUFDeEIsa0JBQWtCLEVBQ2xCLGtCQUFrQixFQUNsQiwyQkFBMkIsRUFDM0IsMkJBQTJCLEdBQzVCLE1BQU0sZ0JBQWdCLENBQUM7QUFFeEIsT0FBTyxFQUFFLFlBQVksRUFBRSxNQUFNLE1BQU0sQ0FBQztBQUNwQyxPQUFPLEVBQUUsTUFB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Q0FBQztZQUNkLENBQUMsQ0FBQyxDQUFDO1lBRUgsSUFBSSxjQUFjLEVBQUU7Z0JBQ2xCLHNFQUFzRTtnQkFDdEUsT0FBTyxjQUFjLENBQUMsS0FBSyxDQUFDLElBQUksRUFBRSxJQUFJLENBQUMsQ0FBQzthQUN6QztRQUNILENBQUMsQ0FBQztRQUNGLE9BQU8sVUFBVSxDQUFDO0lBQ3BCLENBQUMsQ0FBQztBQUNKLENBQUM7QUFFRDs7Ozs7Ozs7R0FRRztBQUNILE1BQU0sVUFBVSxpQ0FBaUMsQ0FBQyxLQUFxQztJQUNyRixNQUFNLEtBQUssR0FBYSxFQUFFLENBQUM7SUFFM0IsSUFBSSxZQUFZLEdBQUcsS0FBSyxFQUFFLFVBQVUsQ0FBQztJQUNyQyxPQUFPLFlBQVksRUFBRTtRQUNuQixNQUFNLElBQUksR0FBRyxZQUFZLEVBQUUsV0FBVyxJQUFJLFlBQVksQ0FBQyxXQUFXLENBQUMsSUFBSSxDQUFDO1FBQ3hFLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxJQUFJLEtBQUssU0FBUyxFQUFFO1lBQ3ZDLE1BQU07U0FDUDtRQUVELEtBQUssQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUM7UUFDakIsWUFBWSxHQUFHLFlBQVksQ0FBQyxVQUFVLENBQUM7S0FDeEM7SUFFRCxNQUFNLFFBQVEsR0FBRyxLQUFLLENBQUMsTUFBTSxDQUFDLElBQUksQ0FBQyxFQUFFLENBQUMsSUFBSSxDQUFDLENBQUMsSUFBSSxDQUFDLEdBQUcsQ0FBQyxDQUFDO0lBQ3RELE9BQU8sUUFBUSxDQUFDLENBQUMsQ0FBQyxJQUFJLFFBQVEsR0FBRyxDQUFDLENBQUMsQ0FBQyxHQUFHLENBQUM7QUFDMUMsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIi8qIGVzbGludC1kaXNhYmxlIG1heC1saW5lcyAqL1xyXG5pbXBvcnQgdHlwZSB7IEFmdGVyVmlld0luaXQsIE9uRGVzdHJveSwgT25Jbml0IH0gZnJvbSAnQGFuZ3VsYXIvY29yZSc7XHJcbi8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvY29uc2lzdGVudC10eXBlLWltcG9ydHNcclxuaW1wb3J0IHsgRWxlbWVudFJlZiB9IGZyb20gJ0Bhbmd1bGFyL2NvcmUnO1xyXG5pbXBvcnQgeyBEaXJlY3RpdmUsIEluamVjdGFibGUsIElucHV0LCBOZ01vZHVsZSB9IGZyb20gJ0Bhbmd1bGFyL2NvcmUnO1xyXG5pbXBvcnQgdHlwZSB7IEFjdGl2YXRlZFJvdXRlU25hcHNob3QsIEV2ZW50LCBSb3V0ZXJTdGF0ZSB9IGZyb20gJ0Bhbmd1bGFyL3JvdXRlcic7XHJcbi8vIER1cGxpY2F0ZWQgaW1wb3J0IHRvIHdvcmsgYXJvdW5kIGEgVHlwZVNjcmlwdCBidWcgd2hlcmUgaXQnZCBjb21wbGFpbiB0aGF0IGBSb3V0ZXJgIGlzbid0IGltcG9ydGVkIGFzIGEgdHlwZS5cclxuLy8gV2UgbmVlZCB0byBpbXBvcnQgaXQgYXMgYSB2YWx1ZSB0byBzYXRpc2Z5IEFuZ3VsYXIgZGVwZW5kZW5jeSBpbmplY3Rpb24uIFNvOlxyXG4vLyBlc2xpbnQtZGlzYWJsZS1uZXh0LWxpbmUgQHR5cGVzY3JpcHQtZXNsaW50L2NvbnNpc3RlbnQtdHlwZS1pbXBvcnRzXHJcbmltcG9ydCB7IE5hdmlnYXRpb25DYW5jZWwsIE5hdmlnYXRpb25FcnJvciwgUm91dGVyIH0gZnJvbSAnQGFuZ3VsYXIvcm91dGVyJztcclxuaW1wb3J0IHsgTmF2aWdhdGlvbkVuZCwgTmF2aWdhdGlvblN0YXJ0LCBSZXNvbHZlRW5kIH0gZnJvbSAnQGFuZ3VsYXIvcm91dGVyJztcclxuaW1wb3J0IHtcclxuICBicm93c2VyVHJhY2luZ0ludGVncmF0aW9uIGFzIG9yaWdpbmFsQnJvd3NlclRyYWNpbmdJbnRlZ3JhdGlvbixcclxuICBnZXRBY3RpdmVTcGFuLFxyXG4gIGdldENsaWVudCxcclxuICBnZXRDdXJyZW50U2NvcGUsXHJcbiAgZ2V0Um9vdFNwYW4sXHJcbiAgc3BhblRvSlNPTixcclxuICBzdGFydEJyb3dzZXJUcmFjaW5nTmF2aWdhdGlvblNwYW4sXHJcbiAgc3RhcnRJbmFjdGl2ZVNwYW4sXHJcbiAgZ2V0QWJzb2x1dGVVcmwsXHJcbn0gZnJvbSAnQGJ1Z3RyYWNrL2Jyb3dzZXInO1xyXG5pbXBvcnQge1xyXG4gIEJVR1RSQUNLX1NFR01FTlRfTkFNRV9TT1VSQ0UsXHJcbiAgQ09ERV9GVU5DVElPTl9OQU1FLFxyXG4gIEJVR1RSQUNLX09QLFxyXG4gIFVSTF9GVUxMLFxyXG4gIFVSTF9QQVRILFxyXG4gIFVSTF9URU1QTEFURSxcclxuICBCVUdUUkFDS19ERVNDUklQVElPTixcclxuICBVSV9DT01QT05FTlRfTkFNRSxcclxuICBCVUdUUkFDS19PUklHSU4sXHJcbn0gZnJvbSAnQGJ1Z3RyYWNrL2NvbnZlbnRpb25zL2F0dHJpYnV0ZXMnO1xyXG5pbXBvcnQgeyBGVU5DVElPTiwgUk9VVEVSIH0gZnJvbSAnQGJ1Z3RyYWNrL2NvbnZlbnRpb25zL29wJztcclxuaW1wb3J0IHR5cGUgeyBJbnRlZ3JhdGlvbiwgU3BhbiB9IGZyb20gJ0BidWd0cmFjay9jb3JlJztcclxuaW1wb3J0IHtcclxuICBkZWZpbmVJbnRlZ3JhdGlvbixcclxuICBkZWJ1ZyxcclxuICBoYXNTcGFuU3RyZWFtaW5nRW5hYmxlZCxcclxuICBOQVZJR0FUSU9OX1NQQU5fTkFNRV9GQUxMQkFDSyxcclxuICBwYXJzZVN0cmluZ1RvVVJMT2JqZWN0LFxyXG4gIFJPVVRFUl9TUEFOX05BTUVfRkFMTEJBQ0ssXHJcbiAgc3RyaXBVcmxRdWVyeUFuZEZyYWdtZW50LFxyXG4gIHRpbWVzdGFtcEluU2Vjb25kcyxcclxuICBmaWx0ZXJDb2xsZWN0ZWRVcmwsXHJcbiAgRlVOQ1RJT05fU1BBTl9OQU1FX0ZBTExCQUNLLFxyXG4gIFVJX01PVU5UX1NQQU5fTkFNRV9GQUxMQkFDSyxcclxufSBmcm9tICdAYnVndHJhY2svY29yZSc7XHJcbmltcG9ydCB0eXBlIHsgT2JzZXJ2YWJsZSB9IGZyb20gJ3J4anMnO1xyXG5pbXBvcnQgeyBTdWJzY3JpcHRpb24gfSBmcm9tICdyeGpzJztcclxuaW1wb3J0IHsgZmlsdGVyLCB0YXAgfSBmcm9tICdyeGpzL29wZXJhdG9ycyc7XHJcbmltcG9ydCB7IFVJX01PVU5UIH0gZnJvbSAnQGJ1Z3RyYWNrL2NvbnZlbnRpb25zL29wJztcclxuaW1wb3J0IHsgSVNfREVCVUdfQlVJTEQgfSBmcm9tICcuL2ZsYWdzJztcclxuaW1wb3J0IHsgcnVuT3V0c2lkZUFuZ3VsYXIgfSBmcm9tICcuL3pvbmUnO1xyXG5cclxubGV0IGluc3RydW1lbnRhdGlvbkluaXRpYWxpemVkOiBib29sZWFuO1xyXG5cclxuZnVuY3Rpb24gX2Jyb3dzZXJUcmFjaW5nSW50ZWdyYXRpb24oXHJcbiAgb3B0aW9uczogUGFyYW1ldGVyczx0eXBlb2Ygb3JpZ2luYWxCcm93c2VyVHJhY2luZ0ludGVncmF0aW9uPlswXSA9IHt9LFxyXG4pOiBJbnRlZ3JhdGlvbiB7XHJcbiAgLy8gSWYgdGhlIHVzZXIgb3B0cyBvdXQgdG8gc2V0IHRoaXMgdXAsIHdlIGp1c3QgZG9uJ3QgaW5pdGlhbGl6ZSB0aGlzLlxyXG4gIC8vIFRoYXQgd2F5LCB0aGUgVHJhY2VTZXJ2aWNlIHdpbGwgbm90IGFjdHVhbGx5IGRvIGFueXRoaW5nLCBmdW5jdGlvbmFsbHkgZGlzYWJsaW5nIHRoaXMuXHJcbiAgaWYgKG9wdGlvbnMuaW5zdHJ1bWVudE5hdmlnYXRpb24gIT09IGZhbHNlKSB7XHJcbiAgICBpbnN0cnVtZW50YXRpb25Jbml0aWFsaXplZCA9IHRydWU7XHJcbiAgfVxyXG5cclxuICByZXR1cm4gb3JpZ2luYWxCcm93c2VyVHJhY2luZ0ludGVncmF0aW9uKHtcclxuICAgIC4uLm9wdGlvbnMsXHJcbiAgICBpbnN0cnVtZW50TmF2aWdhdGlvbjogZmFsc2UsXHJcbiAgfSk7XHJcbn1cclxuXHJcbi8qKlxyXG4gKiBUcmFjZXMgcGFnZWxvYWRzIGFuZCBuYXZpZ2F0aW9ucyBpbiBBbmd1bGFyIGFwcHMsIHdpdGggc3BhbnMgbmFtZWQgYWZ0ZXIgdGhlIEFuZ3VsYXIgUm91dGVyIHJvdXRlLlxyXG4gKlxyXG4gKiBVc2UgdGhpcyBpbnRlZ3JhdGlvbiBpbiBjb21iaW5hdGlvbiB3aXRoIGBUcmFjZVNlcnZpY2VgLlxyXG4gKi9cclxuZXhwb3J0IGNvbnN0IGJyb3dzZXJUcmFjaW5nSW50ZWdyYXRpb246IHR5cGVvZiBfYnJvd3NlclRyYWNpbmdJbnRlZ3JhdGlvbiA9XHJcbiAgZGVmaW5lSW50ZWdyYXRpb24oX2Jyb3dzZXJUcmFjaW5nSW50ZWdyYXRpb24pO1xyXG5cclxuLyoqXHJcbiAqIFRoaXMgZnVuY3Rpb24gaXMgZXh0cmFjdGVkIHRvIG1ha2UgdW5pdCB0ZXN0aW5nIGVhc2llci5cclxuICovXHJcbmV4cG9ydCBmdW5jdGlvbiBfdXBkYXRlU3BhbkF0dHJpYnV0ZXNGb3JQYXJhbWV0cml6ZWRVcmwocm91dGU6IHN0cmluZywgdXJsOiBzdHJpbmcsIHNwYW4/OiBTcGFuKTogdm9pZCB7XHJcbiAgaWYgKCFzcGFuKSB7XHJcbiAgICByZXR1cm47XHJcbiAgfVxyXG5cclxuICBjb25zdCBhdHRyaWJ1dGVzID0gc3BhblRvSlNPTihzcGFuKS5hdHRyaWJ1dGVzO1xyXG5cclxuICBpZiAoIWF0dHJpYnV0ZXMgfHwgYXR0cmlidXRlc1tCVUdUUkFDS19TRUdNRU5UX05BTUVfU09VUkNFXSA9PT0gJ3VybCcpIHtcclxuICAgIHNwYW4udXBkYXRlTmFtZShyb3V0ZSk7XHJcblxyXG4gICAgY29uc3QgYWJzb2x1dGVVcmwgPSBnZXRBYnNvbHV0ZVVybCh1cmwpO1xyXG5cclxuICAgIHNwYW4uc2V0QXR0cmlidXRlcyh7XHJcbiAgICAgIFtCVUdUUkFDS19PUklHSU5dOiBgYXV0by4ke2F0dHJpYnV0ZXNbQlVHVFJBQ0tfT1BdfS5hbmd1bGFyYCxcclxuICAgICAgW0JVR1RSQUNLX1NFR01FTlRfTkFNRV9TT1VSQ0VdOiAncm91dGUnLFxyXG4gICAgICBbVVJMX0ZVTExdOiBmaWx0ZXJDb2xsZWN0ZWRVcmwoYWJzb2x1dGVVcmwpLFxyXG4gICAgICBbVVJMX1BBVEhdOiBwYXJzZVN0cmluZ1RvVVJMT2JqZWN0KGFic29sdXRlVXJsKT8ucGF0aG5hbWUsXHJcbiAgICAgIFtVUkxfVEVNUExBVEVdOiByb3V0ZSxcclxuICAgIH0pO1xyXG4gIH1cclxufVxyXG5cclxuLyoqXHJcbiAqIEFuZ3VsYXIncyBTZXJ2aWNlIHJlc3BvbnNpYmxlIGZvciBob29raW5nIGludG8gQW5ndWxhciBSb3V0ZXIgYW5kIHRyYWNraW5nIGN1cnJlbnQgbmF2aWdhdGlvbiBwcm9jZXNzLlxyXG4gKiBDcmVhdGVzIGEgbmV3IHRyYW5zYWN0aW9uIGZvciBldmVyeSByb3V0ZSBjaGFuZ2UgYW5kIG1lYXN1cmVzIGEgZHVyYXRpb24gb2Ygcm91dGluZyBwcm9jZXNzLlxyXG4gKi9cclxuQEluamVjdGFibGUoeyBwcm92aWRlZEluOiAncm9vdCcgfSlcclxuZXhwb3J0IGNsYXNzIFRyYWNlU2VydmljZSBpbXBsZW1lbnRzIE9uRGVzdHJveSB7XHJcbiAgcHVibGljIG5hdlN0YXJ0JDogT2JzZXJ2YWJsZTxFdmVudD4gPSB0aGlzLl9yb3V0ZXIuZXZlbnRzLnBpcGUoXHJcbiAgICBmaWx0ZXIoKGV2ZW50KTogZXZlbnQgaXMgTmF2aWdhdGlvblN0YXJ0ID0+IGV2ZW50IGluc3RhbmNlb2YgTmF2aWdhdGlvblN0YXJ0KSxcclxuICAgIHRhcChuYXZpZ2F0aW9uRXZlbnQgPT4ge1xyXG4gICAgICBpZiAoIWluc3RydW1lbnRhdGlvbkluaXRpYWxpemVkKSB7XHJcbiAgICAgICAgSVNfREVCVUdfQlVJTEQgJiZcclxuICAgICAgICAgIGRlYnVnLmVycm9yKCdBbmd1bGFyIGludGVncmF0aW9uIGhhcyB0cmFjaW5nIGVuYWJsZWQsIGJ1dCBUcmFjaW5nIGludGVncmF0aW9uIGlzIG5vdCBjb25maWd1cmVkJyk7XHJcbiAgICAgICAgcmV0dXJuO1xyXG4gICAgICB9XHJcblxyXG4gICAgICBpZiAodGhpcy5fcm91dGluZ1NwYW4pIHtcclxuICAgICAgICB0aGlzLl9yb3V0aW5nU3Bhbi5lbmQoKTtcclxuICAgICAgICB0aGlzLl9yb3V0aW5nU3BhbiA9IG51bGw7XHJcbiAgICAgIH1cclxuXHJcbiAgICAgIGNvbnN0IGNsaWVudCA9IGdldENsaWVudCgpO1xyXG4gICAgICBjb25zdCBzdHJpcHBlZFVybCA9IHN0cmlwVXJsUXVlcnlBbmRGcmFnbWVudChuYXZpZ2F0aW9uRXZlbnQudXJsKTtcclxuXHJcbiAgICAgIGlmIChjbGllbnQpIHtcclxuICAgICAgICAvLyBzZWUgY29tbWVudCBpbiBgX2lzUGFnZWxvYWRPbmdvaW5nYCBmb3IgcmF0aW9uYWxlXHJcbiAgICAgICAgaWYgKCF0aGlzLl9pc1BhZ2Vsb2FkT25nb2luZygpKSB7XHJcbiAgICAgICAgICBydW5PdXRzaWRlQW5ndWxhcigoKSA9PiB7XHJcbiAgICAgICAgICAgIHN0YXJ0QnJvd3NlclRyYWNpbmdOYXZpZ2F0aW9uU3BhbihcclxuICAgICAgICAgICAgICBjbGllbnQsXHJcbiAgICAgICAgICAgICAge1xyXG4gICAgICAgICAgICAgICAgLy8gV2l0aCBzcGFuIHN0cmVhbWluZywgc3BhbiBuYW1lcyBoYXZlIHRvIGJlIGxvdyBjYXJkaW5hbGl0eS4gVGhlIHBhcmFtZXRlcml6ZWQgcm91dGVcclxuICAgICAgICAgICAgICAgIC8vIGlzIG9ubHkga25vd24gb24gYFJlc29sdmVFbmRgLCB3aGljaCB1cGRhdGVzIHRoZSBzcGFuIG5hbWUgdGhlbi5cclxuICAgICAgICAgICAgICAgIG5hbWU6IGhhc1NwYW5TdHJlYW1pbmdFbmFibGVkKGNsaWVudCkgPyBOQVZJR0FUSU9OX1NQQU5fTkFNRV9GQUxMQkFDSyA6IHN0cmlwcGVkVXJsLFxyXG4gICAgICAgICAgICAgICAgYXR0cmlidXRlczoge1xyXG4gICAgICAgICAgICAgICAgICBbQlVHVFJBQ0tfT1JJR0lOXTogJ2F1dG8ubmF2aWdhdGlvbi5hbmd1bGFyJyxcclxuICAgICAgICAgICAgICAgICAgW0JVR1RSQUNLX1NFR01FTlRfTkFNRV9TT1VSQ0VdOiAndXJsJyxcclxuICAgICAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgICB7XHJcbiAgICAgICAgICAgICAgICB1cmw6IGdldEFic29sdXRlVXJsKG5hdmlnYXRpb25FdmVudC51cmwpLFxyXG4gICAgICAgICAgICAgIH0sXHJcbiAgICAgICAgICAgICk7XHJcbiAgICAgICAgICB9KTtcclxuICAgICAgICB9IGVsc2Uge1xyXG4gICAgICAgICAgLy8gVGhlIGZpcnN0IHRpbWUgd2UgZW5kIHVwIGhlcmUsIHdlIHNldCB0aGUgcGFnZWxvYWQgZmxhZyB0byBmYWxzZVxyXG4gICAgICAgICAgLy8gU3Vic2VxdWVudCBuYXZpZ2F0aW9ucyBhcmUgZ29pbmcgdG8gZ2V0IHRoZWlyIG93biBuYXZpZ2F0aW9uIHJvb3Qgc3BhblxyXG4gICAgICAgICAgLy8gZXZlbiBpZiB0aGUgcGFnZWxvYWQgcm9vdCBzcGFuIGlzIHN0aWxsIG9uZ29pbmcuXHJcbiAgICAgICAgICB0aGlzLl9wYWdlbG9hZE9uZ29pbmcgPSBmYWxzZTtcclxuICAgICAgICB9XHJcblxyXG4gICAgICAgIHRoaXMuX3JvdXRpbmdTcGFuID1cclxuICAgICAgICAgIHJ1bk91dHNpZGVBbmd1bGFyKCgpID0+XHJcbiAgICAgICAgICAgIHN0YXJ0SW5hY3RpdmVTcGFuKHtcclxuICAgICAgICAgICAgICAvLyBXaXRoIHNwYW4gc3RyZWFtaW5nLCBzcGFuIG5hbWVzIGhhdmUgdG8gYmUgbG93IGNhcmRpbmFsaXR5LiBUaGUgcGFyYW1ldGVyaXplZCByb3V0ZSBpcyBvbmx5XHJcbiAgICAgICAgICAgICAgLy8ga25vd24gYXQgYFJlc29sdmVFbmRgLCB3ZWxsIGFmdGVyIHRoaXMgc3BhbiBzdGFydHMsIHNvIHRoZXJlIGlzIG5vdGhpbmcgYnV0IHRoZSBmYWxsYmFjay5cclxuICAgICAgICAgICAgICBuYW1lOiBoYXNTcGFuU3RyZWFtaW5nRW5hYmxlZChjbGllbnQpID8gUk9VVEVSX1NQQU5fTkFNRV9GQUxMQkFDSyA6IGAke25hdmlnYXRpb25FdmVudC51cmx9YCxcclxuICAgICAgICAgICAgICBhdHRyaWJ1dGVzOiB7XHJcbiAgICAgICAgICAgICAgICBbQlVHVFJBQ0tfT1BdOiBST1VURVIsXHJcbiAgICAgICAgICAgICAgICBbQlVHVFJBQ0tfT1JJR0lOXTogJ2F1dG8udWkuYW5ndWxhcicsXHJcbiAgICAgICAgICAgICAgICBbVVJMX0ZVTExdOiBzdHJpcHBlZFVybCxcclxuICAgICAgICAgICAgICAgIG5hdmlnYXRpb25UcmlnZ2VyOiBuYXZpZ2F0aW9uRXZlbnQubmF2aWdhdGlvblRyaWdnZXIsXHJcbiAgICAgICAgICAgICAgfSxcclxuICAgICAgICAgICAgfSksXHJcbiAgICAgICAgICApIHx8IG51bGw7XHJcblxyXG4gICAgICAgIHJldHVybjtcclxuICAgICAgfVxyXG4gICAgfSksXHJcbiAgKTtcclxuXHJcbiAgLy8gVGhlIFJlc29sdmVFbmQgZXZlbnQgaXMgZmlyZWQgd2hlbiB0aGUgQW5ndWxhciByb3V0ZXIgaGFzIHJlc29sdmVkIHRoZSBVUkwgYW5kXHJcbiAgLy8gdGhlIHBhcmFtZXRlcjwtPnZhbHVlIG1hcHBpbmcuIEl0IGhvbGRzIHRoZSBuZXcgcmVzb2x2ZWQgcm91dGVyIHN0YXRlIHdpdGhcclxuICAvLyB0aGUgbWFwcGluZyBhbmQgdGhlIG5ldyBVUkwuXHJcbiAgLy8gT25seSBBZnRlciB0aGlzIGV2ZW50LCB0aGUgcm91dGUgaXMgYWN0aXZhdGVkLCBtZWFuaW5nIHRoYXQgdGhlIHRyYW5zYWN0aW9uXHJcbiAgLy8gY2FuIGJlIHVwZGF0ZWQgd2l0aCB0aGUgcGFyYW1ldGVyaXplZCByb3V0ZSBuYW1lIGJlZm9yZSBlLmcuIHRoZSByb3V0ZSdzIHJvb3RcclxuICAvLyBjb21wb25lbnQgaXMgaW5pdGlhbGl6ZWQuIFRoaXMgc2hvdWxkIGJlIGVhcmx5IGVub3VnaCBiZWZvcmUgb3V0Z29pbmcgcmVxdWVzdHNcclxuICAvLyBhcmUgbWFkZSBmcm9tIHRoZSBuZXcgcm91dGUsIHdpdGggdGhlIGV4Y2VwdGlvbnMgb2YgcmVxdWVzdHMgYmVpbmcgbWFkZSBkdXJpbmdcclxuICAvLyBhIG5hdmlnYXRpb24uXHJcbiAgcHVibGljIHJlc0VuZCQ6IE9ic2VydmFibGU8RXZlbnQ+ID0gdGhpcy5fcm91dGVyLmV2ZW50cy5waXBlKFxyXG4gICAgZmlsdGVyKChldmVudCk6IGV2ZW50IGlzIFJlc29sdmVFbmQgPT4gZXZlbnQgaW5zdGFuY2VvZiBSZXNvbHZlRW5kKSxcclxuICAgIHRhcChldmVudCA9PiB7XHJcbiAgICAgIGNvbnN0IHJvdXRlID0gZ2V0UGFyYW1ldGVyaXplZFJvdXRlRnJvbVNuYXBzaG90KFxyXG4gICAgICAgIChldmVudC5zdGF0ZSBhcyB1bmtub3duIGFzIFJvdXRlclN0YXRlICYgeyByb290OiBBY3RpdmF0ZWRSb3V0ZVNuYXBzaG90IH0pLnJvb3QsXHJcbiAgICAgICk7XHJcblxyXG4gICAgICBpZiAocm91dGUpIHtcclxuICAgICAgICBnZXRDdXJyZW50U2NvcGUoKS5zZXRUcmFuc2FjdGlvbk5hbWUocm91dGUpO1xyXG4gICAgICB9XHJcblxyXG4gICAgICBjb25zdCBhY3RpdmVTcGFuID0gZ2V0QWN0aXZlU3BhbigpO1xyXG4gICAgICBjb25zdCByb290U3BhbiA9IGFjdGl2ZVNwYW4gJiYgZ2V0Um9vdFNwYW4oYWN0aXZlU3Bhbik7XHJcblxyXG4gICAgICBfdXBkYXRlU3BhbkF0dHJpYnV0ZXNGb3JQYXJhbWV0cml6ZWRVcmwocm91dGUsIGV2ZW50LnVybEFmdGVyUmVkaXJlY3RzLCByb290U3Bhbik7XHJcbiAgICB9KSxcclxuICApO1xyXG5cclxuICBwdWJsaWMgbmF2RW5kJDogT2JzZXJ2YWJsZTxFdmVudD4gPSB0aGlzLl9yb3V0ZXIuZXZlbnRzLnBpcGUoXHJcbiAgICBmaWx0ZXIoXHJcbiAgICAgIGV2ZW50ID0+IGV2ZW50IGluc3RhbmNlb2YgTmF2aWdhdGlvbkVuZCB8fCBldmVudCBpbnN0YW5jZW9mIE5hdmlnYXRpb25DYW5jZWwgfHwgZXZlbnQgaW5zdGFuY2VvZiBOYXZpZ2F0aW9uRXJyb3IsXHJcbiAgICApLFxyXG4gICAgdGFwKCgpID0+IHtcclxuICAgICAgaWYgKHRoaXMuX3JvdXRpbmdTcGFuKSB7XHJcbiAgICAgICAgcnVuT3V0c2lkZUFuZ3VsYXIoKCkgPT4ge1xyXG4gICAgICAgICAgLy8gZXNsaW50LWRpc2FibGUtbmV4dC1saW5lIEB0eXBlc2NyaXB0LWVzbGludC9uby1ub24tbnVsbC1hc3NlcnRpb25cclxuICAgICAgICAgIHRoaXMuX3JvdXRpbmdTcGFuIS5lbmQoKTtcclxuICAgICAgICB9KTtcclxuICAgICAgICB0aGlzLl9yb3V0aW5nU3BhbiA9IG51bGw7XHJcbiAgICAgIH1cclxuICAgIH0pLFxyXG4gICk7XHJcblxyXG4gIHByaXZhdGUgX3JvdXRpbmdTcGFuOiBTcGFuIHwgbnVsbDtcclxuXHJcbiAgcHJpdmF0ZSBfc3Vic2NyaXB0aW9uOiBTdWJzY3JpcHRpb247XHJcblxyXG4gIC8qKlxyXG4gICAqIEBzZWUgX2lzUGFnZWxvYWRPbmdvaW5nKClcclxuICAgKi9cclxuICBwcml2YXRlIF9wYWdlbG9hZE9uZ29pbmc6IGJvb2xlYW47XHJcblxyXG4gIHB1YmxpYyBjb25zdHJ1Y3Rvcihwcml2YXRlIHJlYWRvbmx5IF9yb3V0ZXI6IFJvdXRlcikge1xyXG4gICAgdGhpcy5fcm91dGluZ1NwYW4gPSBudWxsO1xyXG4gICAgdGhpcy5fcGFnZWxvYWRPbmdvaW5nID0gdHJ1ZTtcclxuXHJcbiAgICB0aGlzLl9zdWJzY3JpcHRpb24gPSBuZXcgU3Vic2NyaXB0aW9uKCk7XHJcblxyXG4gICAgdGhpcy5fc3Vic2NyaXB0aW9uLmFkZCh0aGlzLm5hdlN0YXJ0JC5zdWJzY3JpYmUoKSk7XHJcbiAgICB0aGlzLl9zdWJzY3JpcHRpb24uYWRkKHRoaXMucmVzRW5kJC5zdWJzY3JpYmUoKSk7XHJcbiAgICB0aGlzLl9zdWJzY3JpcHRpb24uYWRkKHRoaXMubmF2RW5kJC5zdWJzY3JpYmUoKSk7XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBUaGlzIGlzIHVzZWQgdG8gcHJldmVudCBtZW1vcnkgbGVha3Mgd2hlbiB0aGUgcm9vdCB2aWV3IGlzIGNyZWF0ZWQgYW5kIGRlc3Ryb3llZCBtdWx0aXBsZSB0aW1lcyxcclxuICAgKiBzaW5jZSBgc3Vic2NyaWJlYCBjYWxsYmFja3MgY2FwdHVyZSBgdGhpc2AgYW5kIHByZXZlbnQgbWFueSByZXNvdXJjZXMgZnJvbSBiZWluZyBHQydkLlxyXG4gICAqL1xyXG4gIHB1YmxpYyBuZ09uRGVzdHJveSgpOiB2b2lkIHtcclxuICAgIHRoaXMuX3N1YnNjcmlwdGlvbi51bnN1YnNjcmliZSgpO1xyXG4gIH1cclxuXHJcbiAgLyoqXHJcbiAgICogV2Ugb25seSBfYXZvaWRfIGNyZWF0aW5nIGEgbmF2aWdhdGlvbiByb290IHNwYW4gaW4gb25lIGNhc2U6XHJcbiAgICpcclxuICAgKiBUaGVyZSBpcyBhbiBvbmdvaW5nIHBhZ2Vsb2FkIHNwYW4gQU5EIHRoZSByb3V0ZXIgZGlkbid0IHlldCBlbWl0IHRoZSBmaXJzdCBuYXZpZ2F0aW9uIHN0YXJ0IGV2ZW50XHJcbiAgICpcclxuICAgKiBUaGUgZmlyc3QgbmF2aWdhdGlvbiBzdGFydCBldmVudCB3aWxsIGNyZWF0ZSB0aGUgY2hpbGQgcm91dGluZyBzcGFuXHJcbiAgICogYW5kIHVwZGF0ZSB0aGUgcGFnZWxvYWQgcm9vdCBzcGFuIG5hbWUgb24gUmVzb2x2ZUVuZC5cclxuICAgKlxyXG4gICAqIFRoZXJlJ3MgYW4gZWRnZSBjYXNlIHdlIG5lZWQgdG8gYXZvaWQgaGVyZTogSWYgdGhlIHJvdXRlciBmaXJlcyB0aGUgZmlyc3QgbmF2aWdhdGlvbiBzdGFydCBldmVudFxyXG4gICAqIF9hZnRlcl8gdGhlIHBhZ2Vsb2FkIHJvb3Qgc3BhbiBmaW5pc2hlZC4gVGhpcyBpcyB3aHkgd2UgY2hlY2sgZm9yIHRoZSBwYWdlbG9hZCByb290IHNwYW4uXHJcbiAgICogUG9zc2libGUgcmVhbC13b3JsZCBzY2VuYXJpbzogQW5ndWxhciBhcHBsaWNhdGlvbiBhbmQvb3Igcm91dGVyIGlzIGJvb3RzdHJhcHBlZCBhZnRlciB0aGUgcGFnZWxvYWRcclxuICAgKiBpZGxlIHJvb3Qgc3BhbiBmaW5pc2hlZFxyXG4gICAqXHJcbiAgICogVGhlIG92ZXJhbGwgcmF0aW9uYWxlIGlzOlxyXG4gICAqIC0gaWYgd2UgYWxyZWFkeSBhdm9pZGVkIGNyZWF0aW5nIGEgbmF2aWdhdGlvbiByb290IHNwYW4gb25jZSwgd2UgZG9uJ3QgYXZvaWQgaXQgYWdhaW5cclxuICAgKiAgIChpLmUuIHNldCBgX3BhZ2Vsb2FkT25nb2luZ2AgdG8gYGZhbHNlYClcclxuICAgKiAtIGlmIGBfcGFnZWxvYWRPbmdvaW5nYCBpcyBhbHJlYWR5IGBmYWxzZWAsIGNyZWF0ZSBhIG5hdmlnYXRpb24gcm9vdCBzcGFuXHJcbiAgICogLSBpZiB0aGVyZSdzIG5vIGFjdGl2ZS9wYWdlbG9hZCByb290IHNwYW4sIGNyZWF0ZSBhIG5hdmlnYXRpb24gcm9vdCBzcGFuXHJcbiAgICogLSBvbmx5IGlmIHRoZXJlJ3MgYW4gb25nb2luZyBwYWdlbG9hZCByb290IHNwYW4gQU5EIGBfcGFnZWxvYWRPbmdvaW5nYCBpcyBzdGlsbCBgdHJ1ZSxcclxuICAgKiAgIGRvbid0IGNyZWF0ZSBhIG5hdmlnYXRpb24gcm9vdCBzcGFuXHJcbiAgICovXHJcbiAgcHJpdmF0ZSBfaXNQYWdlbG9hZE9uZ29pbmcoKTogYm9vbGVhbiB7XHJcbiAgICBpZiAoIXRoaXMuX3BhZ2Vsb2FkT25nb2luZykge1xyXG4gICAgICAvLyBwYWdlbG9hZCBpcyBhbHJlYWR5IGZpbmlzaGVkLCBubyBuZWVkIHRvIHVwZGF0ZVxyXG4gICAgICByZXR1cm4gZmFsc2U7XHJcbiAgICB9XHJcblxyXG4gICAgY29uc3QgYWN0aXZlU3BhbiA9IGdldEFjdGl2ZVNwYW4oKTtcclxuICAgIGlmICghYWN0aXZlU3Bhbikge1xyXG4gICAgICB0aGlzLl9wYWdlbG9hZE9uZ29pbmcgPSBmYWxzZTtcclxuICAgICAgcmV0dXJuIGZhbHNlO1xyXG4gICAgfVxyXG5cclxuICAgIGNvbnN0IHJvb3RTcGFuID0gZ2V0Um9vdFNwYW4oYWN0aXZlU3Bhbik7XHJcblxyXG4gICAgdGhpcy5fcGFnZWxvYWRPbmdvaW5nID0gc3BhblRvSlNPTihyb290U3BhbikuYXR0cmlidXRlc1tCVUdUUkFDS19PUF0gPT09ICdwYWdlbG9hZCc7XHJcbiAgICByZXR1cm4gdGhpcy5fcGFnZWxvYWRPbmdvaW5nO1xyXG4gIH1cclxufVxyXG5cclxuLyoqXHJcbiAqIENhcHR1cmVzIHRoZSBpbml0aWFsaXphdGlvbiBsaWZlY3ljbGUgb2YgdGhlIGNvbXBvbmVudCB0aGlzIGRpcmVjdGl2ZSBpcyBhcHBsaWVkIHRvLlxyXG4gKiBTcGVjaWZpY2FsbHksIHRoaXMgZGlyZWN0aXZlIG1lYXN1cmVzIHRoZSB0aW1lIGJldHdlZW4gYG5nT25Jbml0YCBhbmQgYG5nQWZ0ZXJWaWV3SW5pdGBcclxuICogb2YgdGhlIGNvbXBvbmVudC5cclxuICpcclxuICogRmFsbHMgYmFjayB0byB0aGUgY29tcG9uZW50J3Mgc2VsZWN0b3IgaWYgbm8gbmFtZSBpcyBwcm92aWRlZC5cclxuICpcclxuICogQGV4YW1wbGVcclxuICogYGBgaHRtbFxyXG4gKiA8YXBwLW15LWNvbXBvbmVudCB0cmFjZT1cIm15Q29tcG9uZW50XCI+PC9hcHAtbXktY29tcG9uZW50PlxyXG4gKiBgYGBcclxuICovXHJcbkBEaXJlY3RpdmUoeyBzZWxlY3RvcjogJ1t0cmFjZV0nIH0pXHJcbmV4cG9ydCBjbGFzcyBUcmFjZURpcmVjdGl2ZSBpbXBsZW1lbnRzIE9uSW5pdCwgQWZ0ZXJWaWV3SW5pdCB7XHJcbiAgQElucHV0KCd0cmFjZScpIHB1YmxpYyBjb21wb25lbnROYW1lPzogc3RyaW5nO1xyXG5cclxuICBwcml2YXRlIF90cmFjaW5nU3Bhbj86IFNwYW47XHJcblxyXG4gIHB1YmxpYyBjb25zdHJ1Y3Rvcihwcml2YXRlIHJlYWRvbmx5IF9ob3N0OiBFbGVtZW50UmVmPEhUTUxFbGVtZW50Pikge31cclxuXHJcbiAgLyoqXHJcbiAgICogSW1wbGVtZW50YXRpb24gb2YgT25Jbml0IGxpZmVjeWNsZSBtZXRob2RcclxuICAgKiBAaW5oZXJpdGRvY1xyXG4gICAqL1xyXG4gIHB1YmxpYyBuZ09uSW5pdCgpOiB2b2lkIHtcclxuICAgIGlmICghdGhpcy5jb21wb25lbnROYW1lKSB7XHJcbiAgICAgIC8vIFRlY2huaWNhbGx5LCB0aGUgYHRyYWNlYCBiaW5kaW5nIHNob3VsZCBhbHdheXMgYmUgcHJvdmlkZWQuXHJcbiAgICAgIC8vIEhvd2V2ZXIsIGlmIGl0IGlzIGluY29ycmVjdGx5IGRlY2xhcmVkIG9uIHRoZSBlbGVtZW50IHdpdGhvdXQgYVxyXG4gICAgICAvLyB2YWx1ZSAoZS5nLiwgYDxhcHAtY29tcG9uZW50IHRyYWNlIC8+YCksIHdlIGZhbGwgYmFjayB0byB1c2luZyBgdGFnTmFtZWBcclxuICAgICAgLy8gKHdoaWNoIGlzIGUuZy4gYEFQUC1DT01QT05FTlRgKS5cclxuICAgICAgdGhpcy5jb21wb25lbnROYW1lID0gdGhpcy5faG9zdC5uYXRpdmVFbGVtZW50LnRhZ05hbWUudG9Mb3dlckNhc2UoKTtcclxuICAgIH1cclxuXHJcbiAgICBpZiAoZ2V0QWN0aXZlU3BhbigpKSB7XHJcbiAgICAgIGNvbnN0IGNsaWVudCA9IGdldENsaWVudCgpO1xyXG4gICAgICBjb25zdCBoYXNTcGFuU3RyZWFtaW5nID0gISFjbGllbnQgJiYgaGFzU3BhblN0cmVhbWluZ0VuYWJsZWQoY2xpZW50KTtcclxuICAgICAgY29uc3QgY29tcG9uZW50TmFtZSA9IHRoaXMuY29tcG9uZW50TmFtZTtcclxuICAgICAgY29uc3QgZGVzY3JpcHRpb24gPSBgPCR7Y29tcG9uZW50TmFtZX0+YDtcclxuXHJcbiAgICAgIHRoaXMuX3RyYWNpbmdTcGFuID0gcnVuT3V0c2lkZUFuZ3VsYXIoKCkgPT5cclxuICAgICAgICBzdGFydEluYWN0aXZlU3Bhbih7XHJcbiAgICAgICAgICBuYW1lOiBoYXNTcGFuU3RyZWFtaW5nID8gY29tcG9uZW50TmFtZSA6IGRlc2NyaXB0aW9uLFxyXG4gICAgICAgICAgYXR0cmlidXRlczoge1xyXG4gICAgICAgICAgICBbQlVHVFJBQ0tfT1BdOiBVSV9NT1VOVCxcclxuICAgICAgICAgICAgW0JVR1RSQUNLX09SSUdJTl06ICdhdXRvLnVpLmFuZ3VsYXIudHJhY2VfZGlyZWN0aXZlJyxcclxuICAgICAgICAgICAgW1VJX0NPTVBPTkVOVF9OQU1FXTogY29tcG9uZW50TmFtZSxcclxuICAgICAgICAgICAgLi4uKGhhc1NwYW5TdHJlYW1pbmcgJiYgeyBbQlVHVFJBQ0tfREVTQ1JJUFRJT05dOiBkZXNjcmlwdGlvbiB9KSxcclxuICAgICAgICAgIH0sXHJcbiAgICAgICAgfSksXHJcbiAgICAgICk7XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBJbXBsZW1lbnRhdGlvbiBvZiBBZnRlclZpZXdJbml0IGxpZmVjeWNsZSBtZXRob2RcclxuICAgKiBAaW5oZXJpdGRvY1xyXG4gICAqL1xyXG4gIHB1YmxpYyBuZ0FmdGVyVmlld0luaXQoKTogdm9pZCB7XHJcbiAgICBjb25zdCBzcGFuID0gdGhpcy5fdHJhY2luZ1NwYW47XHJcbiAgICBpZiAoc3Bhbikge1xyXG4gICAgICBydW5PdXRzaWRlQW5ndWxhcigoKSA9PiBzcGFuLmVuZCgpKTtcclxuICAgIH1cclxuICB9XHJcbn1cclxuXHJcbi8qKlxyXG4gKiBBIG1vZHVsZSBzZXJ2ZXMgYXMgYSBzaW5nbGUgY29tcGlsYXRpb24gdW5pdCBmb3IgdGhlIGBUcmFjZURpcmVjdGl2ZWAgYW5kIGNhbiBiZSByZS11c2VkIGJ5IGFueSBvdGhlciBtb2R1bGUuXHJcbiAqL1xyXG5ATmdNb2R1bGUoe1xyXG4gIGRlY2xhcmF0aW9uczogW1RyYWNlRGlyZWN0aXZlXSxcclxuICBleHBvcnRzOiBbVHJhY2VEaXJlY3RpdmVdLFxyXG59KVxyXG5leHBvcnQgY2xhc3MgVHJhY2VNb2R1bGUge31cclxuXHJcbmludGVyZmFjZSBUcmFjZUNsYXNzT3B0aW9ucyB7XHJcbiAgLyoqXHJcbiAgICogTmFtZSBvZiB0aGUgY2xhc3NcclxuICAgKi9cclxuICBuYW1lPzogc3RyaW5nO1xyXG59XHJcblxyXG4vKipcclxuICogRGVjb3JhdG9yIGZ1bmN0aW9uIHRoYXQgY2FuIGJlIHVzZWQgdG8gY2FwdHVyZSBpbml0aWFsaXphdGlvbiBsaWZlY3ljbGUgb2YgdGhlIHdob2xlIGNvbXBvbmVudC5cclxuICovXHJcbmV4cG9ydCBmdW5jdGlvbiBUcmFjZUNsYXNzKG9wdGlvbnM/OiBUcmFjZUNsYXNzT3B0aW9ucyk6IENsYXNzRGVjb3JhdG9yIHtcclxuICBjb25zdCB0cmFjaW5nU3BhbnMgPSBuZXcgV2Vha01hcDxvYmplY3QsIFNwYW4+KCk7XHJcblxyXG4gIC8qIGVzbGludC1kaXNhYmxlIEB0eXBlc2NyaXB0LWVzbGludC9uby11bnNhZmUtbWVtYmVyLWFjY2VzcyAqL1xyXG4gIHJldHVybiB0YXJnZXQgPT4ge1xyXG4gICAgY29uc3QgY29tcG9uZW50TmFtZSA9IG9wdGlvbnM/Lm5hbWUgfHwgdGFyZ2V0Lm5hbWU7XHJcbiAgICBjb25zdCBvcmlnaW5hbE9uSW5pdCA9IHRhcmdldC5wcm90b3R5cGUubmdPbkluaXQ7XHJcbiAgICB0YXJnZXQucHJvdG90eXBlLm5nT25Jbml0ID0gZnVuY3Rpb24gKC4uLmFyZ3M6IHVua25vd25bXSk6IFJldHVyblR5cGU8dHlwZW9mIG9yaWdpbmFsT25Jbml0PiB7XHJcbiAgICAgIGNvbnN0IGNsaWVudCA9IGdldENsaWVudCgpO1xyXG4gICAgICBjb25zdCBoYXNTcGFuU3RyZWFtaW5nID0gISFjbGllbnQgJiYgaGFzU3BhblN0cmVhbWluZ0VuYWJsZWQoY2xpZW50KTtcclxuICAgICAgY29uc3QgZGVzY3JpcHRpb24gPSBgPCR7b3B0aW9ucz8ubmFtZSB8fCAndW5uYW1lZCd9PmA7XHJcblxyXG4gICAgICBjb25zdCB0cmFjaW5nU3BhbiA9IHJ1bk91dHNpZGVBbmd1bGFyKCgpID0+XHJcbiAgICAgICAgc3RhcnRJbmFjdGl2ZVNwYW4oe1xyXG4gICAgICAgICAgb25seUlmUGFyZW50OiB0cnVlLFxyXG4gICAgICAgICAgbmFtZTogaGFzU3BhblN0cmVhbWluZyA/IGNvbXBvbmVudE5hbWUgfHwgVUlfTU9VTlRfU1BBTl9OQU1FX0ZBTExCQUNLIDogZGVzY3JpcHRpb24sXHJcbiAgICAgICAgICBhdHRyaWJ1dGVzOiB7XHJcbiAgICAgICAgICAgIFtCVUdUUkFDS19PUF06IFVJX01PVU5ULFxyXG4gICAgICAgICAgICBbQlVHVFJBQ0tfT1JJR0lOXTogJ2F1dG8udWkuYW5ndWxhci50cmFjZV9jbGFzc19kZWNvcmF0b3InLFxyXG4gICAgICAgICAgICAuLi4oY29tcG9uZW50TmFtZSAmJiB7IFtVSV9DT01QT05FTlRfTkFNRV06IGNvbXBvbmVudE5hbWUgfSksXHJcbiAgICAgICAgICAgIC4uLihoYXNTcGFuU3RyZWFtaW5nICYmIHsgW0JVR1RSQUNLX0RFU0NSSVBUSU9OXTogZGVzY3JpcHRpb24gfSksXHJcbiAgICAgICAgICB9LFxyXG4gICAgICAgIH0pLFxyXG4gICAgICApO1xyXG4gICAgICB0cmFjaW5nU3BhbnMuc2V0KHRoaXMsIHRyYWNpbmdTcGFuKTtcclxuXHJcbiAgICAgIGlmIChvcmlnaW5hbE9uSW5pdCkge1xyXG4gICAgICAgIHJldHVybiBvcmlnaW5hbE9uSW5pdC5hcHBseSh0aGlzLCBhcmdzKTtcclxuICAgICAgfVxyXG4gICAgfTtcclxuXHJcbiAgICBjb25zdCBvcmlnaW5hbEFmdGVyVmlld0luaXQgPSB0YXJnZXQucHJvdG90eXBlLm5nQWZ0ZXJWaWV3SW5pdDtcclxuICAgIHRhcmdldC5wcm90b3R5cGUubmdBZnRlclZpZXdJbml0ID0gZnVuY3Rpb24gKC4uLmFyZ3M6IHVua25vd25bXSk6IFJldHVyblR5cGU8dHlwZW9mIG9yaWdpbmFsQWZ0ZXJWaWV3SW5pdD4ge1xyXG4gICAgICBjb25zdCB0cmFjaW5nU3BhbiA9IHRyYWNpbmdTcGFucy5nZXQodGhpcyk7XHJcbiAgICAgIGlmICh0cmFjaW5nU3Bhbikge1xyXG4gICAgICAgIHJ1bk91dHNpZGVBbmd1bGFyKCgpID0+IHRyYWNpbmdTcGFuLmVuZCgpKTtcclxuICAgICAgICB0cmFjaW5nU3BhbnMuZGVsZXRlKHRoaXMpO1xyXG4gICAgICB9XHJcbiAgICAgIGlmIChvcmlnaW5hbEFmdGVyVmlld0luaXQpIHtcclxuICAgICAgICByZXR1cm4gb3JpZ2luYWxBZnRlclZpZXdJbml0LmFwcGx5KHRoaXMsIGFyZ3MpO1xyXG4gICAgICB9XHJcbiAgICB9O1xyXG4gIH07XHJcbiAgLyogZXNsaW50LWVuYWJsZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tdW5zYWZlLW1lbWJlci1hY2Nlc3MgKi9cclxufVxyXG5cclxuaW50ZXJmYWNlIFRyYWNlTWV0aG9kT3B0aW9ucyB7XHJcbiAgLyoqXHJcbiAgICogTmFtZSBvZiB0aGUgbWV0aG9kIChpcyBhZGRlZCB0byB0aGUgdHJhY2luZyBzcGFuKVxyXG4gICAqL1xyXG4gIG5hbWU/OiBzdHJpbmc7XHJcbn1cclxuXHJcbi8qKlxyXG4gKiBEZWNvcmF0b3IgZnVuY3Rpb24gdGhhdCBjYW4gYmUgdXNlZCB0byBjYXB0dXJlIGEgc2luZ2xlIGxpZmVjeWNsZSBtZXRob2RzIG9mIHRoZSBjb21wb25lbnQuXHJcbiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gVHJhY2VNZXRob2Qob3B0aW9ucz86IFRyYWNlTWV0aG9kT3B0aW9ucyk6IE1ldGhvZERlY29yYXRvciB7XHJcbiAgcmV0dXJuIChfdGFyZ2V0OiB1bmtub3duLCBwcm9wZXJ0eUtleTogc3RyaW5nIHwgc3ltYm9sLCBkZXNjcmlwdG9yOiBQcm9wZXJ0eURlc2NyaXB0b3IpID0+IHtcclxuICAgIGNvbnN0IG9yaWdpbmFsTWV0aG9kID0gZGVzY3JpcHRvci52YWx1ZTtcclxuICAgIGRlc2NyaXB0b3IudmFsdWUgPSBmdW5jdGlvbiAoLi4uYXJnczogdW5rbm93bltdKTogUmV0dXJuVHlwZTx0eXBlb2Ygb3JpZ2luYWxNZXRob2Q+IHtcclxuICAgICAgY29uc3Qgbm93ID0gdGltZXN0YW1wSW5TZWNvbmRzKCk7XHJcblxyXG4gICAgICBjb25zdCBtZXRob2ROYW1lID0gb3B0aW9ucz8ubmFtZTtcclxuICAgICAgY29uc3QgZGVzY3JpcHRpb24gPSBgPCR7bWV0aG9kTmFtZSB8fCAndW5uYW1lZCd9PmA7XHJcblxyXG4gICAgICBjb25zdCBjbGllbnQgPSBnZXRDbGllbnQoKTtcclxuICAgICAgY29uc3QgaGFzU3BhblN0cmVhbWluZyA9IGNsaWVudCAmJiBoYXNTcGFuU3RyZWFtaW5nRW5hYmxlZChjbGllbnQpO1xyXG4gICAgICBjb25zdCBuYW1lID0gaGFzU3BhblN0cmVhbWluZyA/IG1ldGhvZE5hbWUgfHwgRlVOQ1RJT05fU1BBTl9OQU1FX0ZBTExCQUNLIDogZGVzY3JpcHRpb247XHJcblxyXG4gICAgICBydW5PdXRzaWRlQW5ndWxhcigoKSA9PiB7XHJcbiAgICAgICAgc3RhcnRJbmFjdGl2ZVNwYW4oe1xyXG4gICAgICAgICAgb25seUlmUGFyZW50OiB0cnVlLFxyXG4gICAgICAgICAgbmFtZSxcclxuICAgICAgICAgIHN0YXJ0VGltZTogbm93LFxyXG4gICAgICAgICAgYXR0cmlidXRlczoge1xyXG4gICAgICAgICAgICBbQlVHVFJBQ0tfT1BdOiBGVU5DVElPTixcclxuICAgICAgICAgICAgW0JVR1RSQUNLX09SSUdJTl06ICdhdXRvLnVpLmFuZ3VsYXIudHJhY2VfbWV0aG9kX2RlY29yYXRvcicsXHJcbiAgICAgICAgICAgIC8vIG92ZXJyaWRlIGRlc2NyaXB0aW9uIGluZmVyZW5jZSBieSBSZWxheSB0byBwcmVzZXJ2ZSB0aGUgb3JpZ2luYWwgKHRyYW5zYWN0aW9uLWJhc2VkKSBkZXNjcmlwdGlvbi5cclxuICAgICAgICAgICAgLy8gYnVndHJhY2stY29udmVudGlvbnMgY2FuJ3QgbWFwIHRoZSBzcGVjaWFsIGNhc2Ugd2l0aCB0aGUgYW5nbGUgYnJhY2tldHMuXHJcbiAgICAgICAgICAgIC4uLihoYXNTcGFuU3RyZWFtaW5nICYmIHsgW0JVR1RSQUNLX0RFU0NSSVBUSU9OXTogZGVzY3JpcHRpb24gfSksXHJcbiAgICAgICAgICAgIFtDT0RFX0ZVTkNUSU9OX05BTUVdOiBtZXRob2ROYW1lIHx8IFN0cmluZyhwcm9wZXJ0eUtleSksXHJcbiAgICAgICAgICB9LFxyXG4gICAgICAgIH0pLmVuZChub3cpO1xyXG4gICAgICB9KTtcclxuXHJcbiAgICAgIGlmIChvcmlnaW5hbE1ldGhvZCkge1xyXG4gICAgICAgIC8vIGVzbGludC1kaXNhYmxlLW5leHQtbGluZSBAdHlwZXNjcmlwdC1lc2xpbnQvbm8tdW5zYWZlLW1lbWJlci1hY2Nlc3NcclxuICAgICAgICByZXR1cm4gb3JpZ2luYWxNZXRob2QuYXBwbHkodGhpcywgYXJncyk7XHJcbiAgICAgIH1cclxuICAgIH07XHJcbiAgICByZXR1cm4gZGVzY3JpcHRvcjtcclxuICB9O1xyXG59XHJcblxyXG4vKipcclxuICogVGFrZXMgdGhlIHBhcmFtZXRlcml6ZWQgcm91dGUgZnJvbSBhIGdpdmVuIEFjdGl2YXRlZFJvdXRlU25hcHNob3QgYW5kIGNvbmNhdGVuYXRlcyB0aGUgc25hcHNob3Qnc1xyXG4gKiBjaGlsZCByb3V0ZSB3aXRoIGl0cyBwYXJlbnQgdG8gcHJvZHVjZSB0aGUgY29tcGxldGUgcGFyYW1ldGVyaXplZCBVUkwgb2YgdGhlIGFjdGl2YXRlZCByb3V0ZS5cclxuICogVGhpcyBoYXBwZW5zIHJlY3Vyc2l2ZWx5IHVudGlsIHRoZSBsYXN0IGNoaWxkIChpLmUuIHRoZSBlbmQgb2YgdGhlIFVSTCkgaXMgcmVhY2hlZC5cclxuICpcclxuICogQHBhcmFtIHJvdXRlIHRoZSBBY3RpdmF0ZWRSb3V0ZVNuYXBzaG90IG9mIHdoaWNoIGl0cyBwYXRoIGFuZCBpdHMgY2hpbGQncyBwYXRoIGlzIGNvbmNhdGVuYXRlZFxyXG4gKlxyXG4gKiBAcmV0dXJucyB0aGUgY29uY2F0ZW5hdGVkIHBhcmFtZXRlcml6ZWQgcm91dGUgc3RyaW5nXHJcbiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gZ2V0UGFyYW1ldGVyaXplZFJvdXRlRnJvbVNuYXBzaG90KHJvdXRlPzogQWN0aXZhdGVkUm91dGVTbmFwc2hvdCB8IG51bGwpOiBzdHJpbmcge1xyXG4gIGNvbnN0IHBhcnRzOiBzdHJpbmdbXSA9IFtdO1xyXG5cclxuICBsZXQgY3VycmVudFJvdXRlID0gcm91dGU/LmZpcnN0Q2hpbGQ7XHJcbiAgd2hpbGUgKGN1cnJlbnRSb3V0ZSkge1xyXG4gICAgY29uc3QgcGF0aCA9IGN1cnJlbnRSb3V0ZT8ucm91dGVDb25maWcgJiYgY3VycmVudFJvdXRlLnJvdXRlQ29uZmlnLnBhdGg7XHJcbiAgICBpZiAocGF0aCA9PT0gbnVsbCB8fCBwYXRoID09PSB1bmRlZmluZWQpIHtcclxuICAgICAgYnJlYWs7XHJcbiAgICB9XHJcblxyXG4gICAgcGFydHMucHVzaChwYXRoKTtcclxuICAgIGN1cnJlbnRSb3V0ZSA9IGN1cnJlbnRSb3V0ZS5maXJzdENoaWxkO1xyXG4gIH1cclxuXHJcbiAgY29uc3QgZnVsbFBhdGggPSBwYXJ0cy5maWx0ZXIocGFydCA9PiBwYXJ0KS5qb2luKCcvJyk7XHJcbiAgcmV0dXJuIGZ1bGxQYXRoID8gYC8ke2Z1bGxQYXRofS9gIDogJy8nO1xyXG59XHJcbiJdfQ==