import { HttpErrorResponse } from '@angular/common/http';
import { Inject, Injectable } from '@angular/core';
import * as BugTrack from '@bugtrack/browser';
import { consoleSandbox, isString } from '@bugtrack/core';
import { runOutsideAngular } from './zone';
import * as i0 from "@angular/core";
// https://github.com/angular/angular/blob/master/packages/core/src/util/errors.ts
function tryToUnwrapZonejsError(error) {
    // TODO: once Angular14 is the minimum requirement ERROR_ORIGINAL_ERROR and
    //  getOriginalError from error.ts can be used directly.
    return error?.ngOriginalError
        ? error.ngOriginalError
        : error;
}
function extractHttpModuleError(error) {
    // The `error` property of http exception can be either an `Error` object, which we can use directly...
    if (isErrorOrErrorLikeObject(error.error)) {
        return error.error;
    }
    // ... or an`ErrorEvent`, which can provide us with the message but no stack...
    // guarding `ErrorEvent` against `undefined` as it's not defined in Node environments
    // oxlint-disable-next-line typescript/prefer-optional-chain
    if (typeof ErrorEvent !== 'undefined' && error.error instanceof ErrorEvent && error.error.message) {
        return error.error.message;
    }
    // ...or the request body itself, which we can use as a message instead.
    if (typeof error.error === 'string') {
        return `Server returned code ${error.status} with body "${error.error}"`;
    }
    // If we don't have any detailed information, fallback to the request message itself.
    return error.message;
}
function isErrorOrErrorLikeObject(value) {
    if (value instanceof Error) {
        return true;
    }
    if (value === null || typeof value !== 'object') {
        return false;
    }
    const candidate = value;
    return (isString(candidate.name) &&
        isString(candidate.message) &&
        (undefined === candidate.stack || isString(candidate.stack)));
}
/**
 * Implementation of Angular's ErrorHandler provider that can be used as a drop-in replacement for the stock one.
 */
class BugTrackErrorHandler {
    constructor(options) {
        this._options = {
            logErrors: true,
            ...options,
        };
    }
    /**
     * Method executed when the injector is destroyed.
     */
    ngOnDestroy() {
        if (this._removeAfterSendEventListener) {
            this._removeAfterSendEventListener();
        }
    }
    /**
     * Method called for every value captured through the ErrorHandler
     */
    handleError(error) {
        const extractedError = this._extractError(error) || 'Handled unknown error';
        // Capture handled exception and send it to BugTrack.
        const eventId = runOutsideAngular(() => BugTrack.captureException(extractedError, {
            mechanism: { type: 'auto.function.angular.error_handler', handled: false },
        }));
        // When in development mode, log the error to console for immediate feedback.
        if (this._options.logErrors) {
            consoleSandbox(() => console.error(extractedError));
        }
        // Optionally show user dialog to provide details on what happened.
        if (this._options.showDialog) {
            const client = BugTrack.getClient();
            if (client && !this._removeAfterSendEventListener) {
                this._removeAfterSendEventListener = client.on('afterSendEvent', (event) => {
                    if (!event.type && event.event_id) {
                        runOutsideAngular(() => {
                            BugTrack.showReportDialog({ ...this._options.dialogOptions, eventId: event.event_id });
                        });
                    }
                });
            }
            else if (!client) {
                runOutsideAngular(() => {
                    BugTrack.showReportDialog({ ...this._options.dialogOptions, eventId });
                });
            }
        }
    }
    /**
     * Used to pull a desired value that will be used to capture an event out of the raw value captured by ErrorHandler.
     */
    _extractError(error) {
        // Allow custom overrides of extracting function
        if (this._options.extractor) {
            const defaultExtractor = this._defaultExtractor.bind(this);
            return this._options.extractor(error, defaultExtractor);
        }
        return this._defaultExtractor(error);
    }
    /**
     * Default implementation of error extraction that handles default error wrapping, HTTP responses, ErrorEvent and few other known cases.
     */
    _defaultExtractor(errorCandidate) {
        const error = tryToUnwrapZonejsError(errorCandidate);
        // If it's http module error, extract as much information from it as we can.
        if (error instanceof HttpErrorResponse) {
            return extractHttpModuleError(error);
        }
        // We can handle messages and Error objects directly.
        if (typeof error === 'string' || isErrorOrErrorLikeObject(error)) {
            return error;
        }
        // Nothing was extracted, fallback to default error message.
        return null;
    }
}
BugTrackErrorHandler.ɵfac = i0.ɵɵngDeclareFactory({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: BugTrackErrorHandler, deps: [{ token: 'errorHandlerOptions' }], target: i0.ɵɵFactoryTarget.Injectable });
BugTrackErrorHandler.ɵprov = i0.ɵɵngDeclareInjectable({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: BugTrackErrorHandler, providedIn: 'root' });
i0.ɵɵngDeclareClassMetadata({ minVersion: "12.0.0", version: "14.3.0", ngImport: i0, type: BugTrackErrorHandler, decorators: [{
            type: Injectable,
            args: [{ providedIn: 'root' }]
        }], ctorParameters: function () { return [{ type: undefined, decorators: [{
                    type: Inject,
                    args: ['errorHandlerOptions']
                }] }]; } });
/**
 * Factory function that creates an instance of a preconfigured ErrorHandler provider.
 */
function createErrorHandler(config) {
    return new BugTrackErrorHandler(config);
}
export { createErrorHandler, BugTrackErrorHandler };
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZXJyb3JoYW5kbGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2Vycm9yaGFuZGxlci50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiQUFBQSxPQUFPLEVBQUUsaUJBQWlCLEVBQUUsTUFBTSxzQkFBc0IsQ0FBQztBQUV6RCxPQUFPLEVBQUUsTUFBTSxFQUFFLFVBQVUsRUFBRSxNQUFNLGVBQWUsQ0FBQztBQUVuRCxPQUFPLEtBQUssUUFBUSxNQUFNLG1CQUFtQixDQUFDO0FBRTlDLE9BQU8sRUFBRSxjQUFjLEVBQUUsUUFBUSxFQUFFLE1BQU0sZ0JBQWdCLENBQUM7QUFDMUQsT0FBTyxFQUFFLGlCQUFpQixFQUFFLE1BQU0sUUFBUSxDQUFDOztBQWlCM0Msa0ZBQWtGO0FBQ2xGLFNBQVMsc0JBQXNCLENBQUMsS0FBYztJQUM1QywyRUFBMkU7SUFDM0Usd0RBQXdEO0lBQ3hELE9BQVEsS0FBcUMsRUFBRSxlQUFlO1FBQzVELENBQUMsQ0FBRSxLQUFvQyxDQUFDLGVBQWU7UUFDdkQsQ0FBQyxDQUFDLEtBQUssQ0FBQztBQUNaLENBQUM7QUFFRCxTQUFTLHNCQUFzQixDQUFDLEtBQXdCO0lBQ3RELHVHQUF1RztJQUN2RyxJQUFJLHdCQUF3QixDQUFDLEtBQUssQ0FBQyxLQUFLLENBQUMsRUFBRTtRQUN6QyxPQUFPLEtBQUssQ0FBQyxLQUFLLENBQUM7S0FDcEI7SUFFRCwrRUFBK0U7SUFDL0UscUZBQXFGO0lBQ3JGLDREQUE0RDtJQUM1RCxJQUFJLE9BQU8sVUFBVSxLQUFLLFdBQVcsSUFBSSxLQUFLLENBQUMsS0FBSyxZQUFZLFVBQVUsSUFBSSxLQUFLLENBQUMsS0FBSyxDQUFDLE9BQU8sRUFBRTtRQUNqRyxPQUFPLEtBQUssQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFDO0tBQzVCO0lBRUQsd0VBQXdFO0lBQ3hFLElBQUksT0FBTyxLQUFLLENBQUMsS0FBSyxLQUFLLFFBQVEsRUFBRTtRQUNuQyxPQUFPLHdCQUF3QixLQUFLLENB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cm9tICdAYW5ndWxhci9jb21tb24vaHR0cCc7XHJcbmltcG9ydCB0eXBlIHsgRXJyb3JIYW5kbGVyIGFzIEFuZ3VsYXJFcnJvckhhbmRsZXIsIE9uRGVzdHJveSB9IGZyb20gJ0Bhbmd1bGFyL2NvcmUnO1xyXG5pbXBvcnQgeyBJbmplY3QsIEluamVjdGFibGUgfSBmcm9tICdAYW5ndWxhci9jb3JlJztcclxuaW1wb3J0IHR5cGUgeyBSZXBvcnREaWFsb2dPcHRpb25zIH0gZnJvbSAnQGJ1Z3RyYWNrL2Jyb3dzZXInO1xyXG5pbXBvcnQgKiBhcyBCdWdUcmFjayBmcm9tICdAYnVndHJhY2svYnJvd3Nlcic7XHJcbmltcG9ydCB0eXBlIHsgRXZlbnQgfSBmcm9tICdAYnVndHJhY2svY29yZSc7XHJcbmltcG9ydCB7IGNvbnNvbGVTYW5kYm94LCBpc1N0cmluZyB9IGZyb20gJ0BidWd0cmFjay9jb3JlJztcclxuaW1wb3J0IHsgcnVuT3V0c2lkZUFuZ3VsYXIgfSBmcm9tICcuL3pvbmUnO1xyXG5cclxuLyoqXHJcbiAqIE9wdGlvbnMgdXNlZCB0byBjb25maWd1cmUgdGhlIGJlaGF2aW9yIG9mIHRoZSBBbmd1bGFyIEVycm9ySGFuZGxlci5cclxuICovXHJcbmV4cG9ydCBpbnRlcmZhY2UgRXJyb3JIYW5kbGVyT3B0aW9ucyB7XHJcbiAgbG9nRXJyb3JzPzogYm9vbGVhbjtcclxuICBzaG93RGlhbG9nPzogYm9vbGVhbjtcclxuICBkaWFsb2dPcHRpb25zPzogUmVwb3J0RGlhbG9nT3B0aW9ucztcclxuICAvKipcclxuICAgKiBDdXN0b20gaW1wbGVtZW50YXRpb24gb2YgZXJyb3IgZXh0cmFjdGlvbiBmcm9tIHRoZSByYXcgdmFsdWUgY2FwdHVyZWQgYnkgdGhlIEFuZ3VsYXIuXHJcbiAgICogQHBhcmFtIGVycm9yIFZhbHVlIGNhcHR1cmVkIGJ5IEFuZ3VsYXIncyBFcnJvckhhbmRsZXIgcHJvdmlkZXJcclxuICAgKiBAcGFyYW0gZGVmYXVsdEV4dHJhY3RvciBEZWZhdWx0IGltcGxlbWVudGF0aW9uIHRoYXQgY2FuIGJlIHVzZWQgYXMgdGhlIGZhbGxiYWNrIGluIGNhc2Ugb2YgY3VzdG9tIGltcGxlbWVudGF0aW9uXHJcbiAgICovXHJcbiAgZXh0cmFjdG9yPyhlcnJvcjogdW5rbm93biwgZGVmYXVsdEV4dHJhY3RvcjogKGVycm9yOiB1bmtub3duKSA9PiB1bmtub3duKTogdW5rbm93bjtcclxufVxyXG5cclxuLy8gaHR0cHM6Ly9naXRodWIuY29tL2FuZ3VsYXIvYW5ndWxhci9ibG9iL21hc3Rlci9wYWNrYWdlcy9jb3JlL3NyYy91dGlsL2Vycm9ycy50c1xyXG5mdW5jdGlvbiB0cnlUb1Vud3JhcFpvbmVqc0Vycm9yKGVycm9yOiB1bmtub3duKTogdW5rbm93biB8IEVycm9yIHtcclxuICAvLyBUT0RPOiBvbmNlIEFuZ3VsYXIxNCBpcyB0aGUgbWluaW11bSByZXF1aXJlbWVudCBFUlJPUl9PUklHSU5BTF9FUlJPUiBhbmRcclxuICAvLyAgZ2V0T3JpZ2luYWxFcnJvciBmcm9tIGVycm9yLnRzIGNhbiBiZSB1c2VkIGRpcmVjdGx5LlxyXG4gIHJldHVybiAoZXJyb3IgYXMgeyBuZ09yaWdpbmFsRXJyb3I/OiBFcnJvciB9KT8ubmdPcmlnaW5hbEVycm9yXHJcbiAgICA/IChlcnJvciBhcyB7IG5nT3JpZ2luYWxFcnJvcjogRXJyb3IgfSkubmdPcmlnaW5hbEVycm9yXHJcbiAgICA6IGVycm9yO1xyXG59XHJcblxyXG5mdW5jdGlvbiBleHRyYWN0SHR0cE1vZHVsZUVycm9yKGVycm9yOiBIdHRwRXJyb3JSZXNwb25zZSk6IHN0cmluZyB8IEVycm9yIHtcclxuICAvLyBUaGUgYGVycm9yYCBwcm9wZXJ0eSBvZiBodHRwIGV4Y2VwdGlvbiBjYW4gYmUgZWl0aGVyIGFuIGBFcnJvcmAgb2JqZWN0LCB3aGljaCB3ZSBjYW4gdXNlIGRpcmVjdGx5Li4uXHJcbiAgaWYgKGlzRXJyb3JPckVycm9yTGlrZU9iamVjdChlcnJvci5lcnJvcikpIHtcclxuICAgIHJldHVybiBlcnJvci5lcnJvcjtcclxuICB9XHJcblxyXG4gIC8vIC4uLiBvciBhbmBFcnJvckV2ZW50YCwgd2hpY2ggY2FuIHByb3ZpZGUgdXMgd2l0aCB0aGUgbWVzc2FnZSBidXQgbm8gc3RhY2suLi5cclxuICAvLyBndWFyZGluZyBgRXJyb3JFdmVudGAgYWdhaW5zdCBgdW5kZWZpbmVkYCBhcyBpdCdzIG5vdCBkZWZpbmVkIGluIE5vZGUgZW52aXJvbm1lbnRzXHJcbiAgLy8gb3hsaW50LWRpc2FibGUtbmV4dC1saW5lIHR5cGVzY3JpcHQvcHJlZmVyLW9wdGlvbmFsLWNoYWluXHJcbiAgaWYgKHR5cGVvZiBFcnJvckV2ZW50ICE9PSAndW5kZWZpbmVkJyAmJiBlcnJvci5lcnJvciBpbnN0YW5jZW9mIEVycm9yRXZlbnQgJiYgZXJyb3IuZXJyb3IubWVzc2FnZSkge1xyXG4gICAgcmV0dXJuIGVycm9yLmVycm9yLm1lc3NhZ2U7XHJcbiAgfVxyXG5cclxuICAvLyAuLi5vciB0aGUgcmVxdWVzdCBib2R5IGl0c2VsZiwgd2hpY2ggd2UgY2FuIHVzZSBhcyBhIG1lc3NhZ2UgaW5zdGVhZC5cclxuICBpZiAodHlwZW9mIGVycm9yLmVycm9yID09PSAnc3RyaW5nJykge1xyXG4gICAgcmV0dXJuIGBTZXJ2ZXIgcmV0dXJuZWQgY29kZSAke2Vycm9yLnN0YXR1c30gd2l0aCBib2R5IFwiJHtlcnJvci5lcnJvcn1cImA7XHJcbiAgfVxyXG5cclxuICAvLyBJZiB3ZSBkb24ndCBoYXZlIGFueSBkZXRhaWxlZCBpbmZvcm1hdGlvbiwgZmFsbGJhY2sgdG8gdGhlIHJlcXVlc3QgbWVzc2FnZSBpdHNlbGYuXHJcbiAgcmV0dXJuIGVycm9yLm1lc3NhZ2U7XHJcbn1cclxuXHJcbnR5cGUgRXJyb3JDYW5kaWRhdGUgPSB7XHJcbiAgbmFtZT86IHVua25vd247XHJcbiAgbWVzc2FnZT86IHVua25vd247XHJcbiAgc3RhY2s/OiB1bmtub3duO1xyXG59O1xyXG5cclxuZnVuY3Rpb24gaXNFcnJvck9yRXJyb3JMaWtlT2JqZWN0KHZhbHVlOiB1bmtub3duKTogdmFsdWUgaXMgRXJyb3Ige1xyXG4gIGlmICh2YWx1ZSBpbnN0YW5jZW9mIEVycm9yKSB7XHJcbiAgICByZXR1cm4gdHJ1ZTtcclxuICB9XHJcblxyXG4gIGlmICh2YWx1ZSA9PT0gbnVsbCB8fCB0eXBlb2YgdmFsdWUgIT09ICdvYmplY3QnKSB7XHJcbiAgICByZXR1cm4gZmFsc2U7XHJcbiAgfVxyXG5cclxuICBjb25zdCBjYW5kaWRhdGUgPSB2YWx1ZSBhcyBFcnJvckNhbmRpZGF0ZTtcclxuXHJcbiAgcmV0dXJuIChcclxuICAgIGlzU3RyaW5nKGNhbmRpZGF0ZS5uYW1lKSAmJlxyXG4gICAgaXNTdHJpbmcoY2FuZGlkYXRlLm1lc3NhZ2UpICYmXHJcbiAgICAodW5kZWZpbmVkID09PSBjYW5kaWRhdGUuc3RhY2sgfHwgaXNTdHJpbmcoY2FuZGlkYXRlLnN0YWNrKSlcclxuICApO1xyXG59XHJcblxyXG4vKipcclxuICogSW1wbGVtZW50YXRpb24gb2YgQW5ndWxhcidzIEVycm9ySGFuZGxlciBwcm92aWRlciB0aGF0IGNhbiBiZSB1c2VkIGFzIGEgZHJvcC1pbiByZXBsYWNlbWVudCBmb3IgdGhlIHN0b2NrIG9uZS5cclxuICovXHJcbkBJbmplY3RhYmxlKHsgcHJvdmlkZWRJbjogJ3Jvb3QnIH0pXHJcbmNsYXNzIEJ1Z1RyYWNrRXJyb3JIYW5kbGVyIGltcGxlbWVudHMgQW5ndWxhckVycm9ySGFuZGxlciwgT25EZXN0cm95IHtcclxuICBwcm90ZWN0ZWQgcmVhZG9ubHkgX29wdGlvbnM6IEVycm9ySGFuZGxlck9wdGlvbnM7XHJcblxyXG4gIC8qKiBUaGUgY2xlYW51cCBmdW5jdGlvbiBpcyBleGVjdXRlZCB3aGVuIHRoZSBpbmplY3RvciBpcyBkZXN0cm95ZWQuICovXHJcbiAgcHJpdmF0ZSBfcmVtb3ZlQWZ0ZXJTZW5kRXZlbnRMaXN0ZW5lcj86ICgpID0+IHZvaWQ7XHJcblxyXG4gIHB1YmxpYyBjb25zdHJ1Y3RvcihASW5qZWN0KCdlcnJvckhhbmRsZXJPcHRpb25zJykgb3B0aW9ucz86IEVycm9ySGFuZGxlck9wdGlvbnMpIHtcclxuICAgIHRoaXMuX29wdGlvbnMgPSB7XHJcbiAgICAgIGxvZ0Vycm9yczogdHJ1ZSxcclxuICAgICAgLi4ub3B0aW9ucyxcclxuICAgIH07XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBNZXRob2QgZXhlY3V0ZWQgd2hlbiB0aGUgaW5qZWN0b3IgaXMgZGVzdHJveWVkLlxyXG4gICAqL1xyXG4gIHB1YmxpYyBuZ09uRGVzdHJveSgpOiB2b2lkIHtcclxuICAgIGlmICh0aGlzLl9yZW1vdmVBZnRlclNlbmRFdmVudExpc3RlbmVyKSB7XHJcbiAgICAgIHRoaXMuX3JlbW92ZUFmdGVyU2VuZEV2ZW50TGlzdGVuZXIoKTtcclxuICAgIH1cclxuICB9XHJcblxyXG4gIC8qKlxyXG4gICAqIE1ldGhvZCBjYWxsZWQgZm9yIGV2ZXJ5IHZhbHVlIGNhcHR1cmVkIHRocm91Z2ggdGhlIEVycm9ySGFuZGxlclxyXG4gICAqL1xyXG4gIHB1YmxpYyBoYW5kbGVFcnJvcihlcnJvcjogdW5rbm93bik6IHZvaWQge1xyXG4gICAgY29uc3QgZXh0cmFjdGVkRXJyb3IgPSB0aGlzLl9leHRyYWN0RXJyb3IoZXJyb3IpIHx8ICdIYW5kbGVkIHVua25vd24gZXJyb3InO1xyXG5cclxuICAgIC8vIENhcHR1cmUgaGFuZGxlZCBleGNlcHRpb24gYW5kIHNlbmQgaXQgdG8gQnVnVHJhY2suXHJcbiAgICBjb25zdCBldmVudElkID0gcnVuT3V0c2lkZUFuZ3VsYXIoKCkgPT5cclxuICAgICAgQnVnVHJhY2suY2FwdHVyZUV4Y2VwdGlvbihleHRyYWN0ZWRFcnJvciwge1xyXG4gICAgICAgIG1lY2hhbmlzbTogeyB0eXBlOiAnYXV0by5mdW5jdGlvbi5hbmd1bGFyLmVycm9yX2hhbmRsZXInLCBoYW5kbGVkOiBmYWxzZSB9LFxyXG4gICAgICB9KSxcclxuICAgICk7XHJcblxyXG4gICAgLy8gV2hlbiBpbiBkZXZlbG9wbWVudCBtb2RlLCBsb2cgdGhlIGVycm9yIHRvIGNvbnNvbGUgZm9yIGltbWVkaWF0ZSBmZWVkYmFjay5cclxuICAgIGlmICh0aGlzLl9vcHRpb25zLmxvZ0Vycm9ycykge1xyXG4gICAgICBjb25zb2xlU2FuZGJveCgoKSA9PiBjb25zb2xlLmVycm9yKGV4dHJhY3RlZEVycm9yKSk7XHJcbiAgICB9XHJcblxyXG4gICAgLy8gT3B0aW9uYWxseSBzaG93IHVzZXIgZGlhbG9nIHRvIHByb3ZpZGUgZGV0YWlscyBvbiB3aGF0IGhhcHBlbmVkLlxyXG4gICAgaWYgKHRoaXMuX29wdGlvbnMuc2hvd0RpYWxvZykge1xyXG4gICAgICBjb25zdCBjbGllbnQgPSBCdWdUcmFjay5nZXRDbGllbnQoKTtcclxuXHJcbiAgICAgIGlmIChjbGllbnQgJiYgIXRoaXMuX3JlbW92ZUFmdGVyU2VuZEV2ZW50TGlzdGVuZXIpIHtcclxuICAgICAgICB0aGlzLl9yZW1vdmVBZnRlclNlbmRFdmVudExpc3RlbmVyID0gY2xpZW50Lm9uKCdhZnRlclNlbmRFdmVudCcsIChldmVudDogRXZlbnQpID0+IHtcclxuICAgICAgICAgIGlmICghZXZlbnQudHlwZSAmJiBldmVudC5ldmVudF9pZCkge1xyXG4gICAgICAgICAgICBydW5PdXRzaWRlQW5ndWxhcigoKSA9PiB7XHJcbiAgICAgICAgICAgICAgQnVnVHJhY2suc2hvd1JlcG9ydERpYWxvZyh7IC4uLnRoaXMuX29wdGlvbnMuZGlhbG9nT3B0aW9ucywgZXZlbnRJZDogZXZlbnQuZXZlbnRfaWQgfSk7XHJcbiAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgfVxyXG4gICAgICAgIH0pO1xyXG4gICAgICB9IGVsc2UgaWYgKCFjbGllbnQpIHtcclxuICAgICAgICBydW5PdXRzaWRlQW5ndWxhcigoKSA9PiB7XHJcbiAgICAgICAgICBCdWdUcmFjay5zaG93UmVwb3J0RGlhbG9nKHsgLi4udGhpcy5fb3B0aW9ucy5kaWFsb2dPcHRpb25zLCBldmVudElkIH0pO1xyXG4gICAgICAgIH0pO1xyXG4gICAgICB9XHJcbiAgICB9XHJcbiAgfVxyXG5cclxuICAvKipcclxuICAgKiBVc2VkIHRvIHB1bGwgYSBkZXNpcmVkIHZhbHVlIHRoYXQgd2lsbCBiZSB1c2VkIHRvIGNhcHR1cmUgYW4gZXZlbnQgb3V0IG9mIHRoZSByYXcgdmFsdWUgY2FwdHVyZWQgYnkgRXJyb3JIYW5kbGVyLlxyXG4gICAqL1xyXG4gIHByb3RlY3RlZCBfZXh0cmFjdEVycm9yKGVycm9yOiB1bmtub3duKTogdW5rbm93biB7XHJcbiAgICAvLyBBbGxvdyBjdXN0b20gb3ZlcnJpZGVzIG9mIGV4dHJhY3RpbmcgZnVuY3Rpb25cclxuICAgIGlmICh0aGlzLl9vcHRpb25zLmV4dHJhY3Rvcikge1xyXG4gICAgICBjb25zdCBkZWZhdWx0RXh0cmFjdG9yID0gdGhpcy5fZGVmYXVsdEV4dHJhY3Rvci5iaW5kKHRoaXMpO1xyXG4gICAgICByZXR1cm4gdGhpcy5fb3B0aW9ucy5leHRyYWN0b3IoZXJyb3IsIGRlZmF1bHRFeHRyYWN0b3IpO1xyXG4gICAgfVxyXG5cclxuICAgIHJldHVybiB0aGlzLl9kZWZhdWx0RXh0cmFjdG9yKGVycm9yKTtcclxuICB9XHJcblxyXG4gIC8qKlxyXG4gICAqIERlZmF1bHQgaW1wbGVtZW50YXRpb24gb2YgZXJyb3IgZXh0cmFjdGlvbiB0aGF0IGhhbmRsZXMgZGVmYXVsdCBlcnJvciB3cmFwcGluZywgSFRUUCByZXNwb25zZXMsIEVycm9yRXZlbnQgYW5kIGZldyBvdGhlciBrbm93biBjYXNlcy5cclxuICAgKi9cclxuICBwcm90ZWN0ZWQgX2RlZmF1bHRFeHRyYWN0b3IoZXJyb3JDYW5kaWRhdGU6IHVua25vd24pOiB1bmtub3duIHtcclxuICAgIGNvbnN0IGVycm9yID0gdHJ5VG9VbndyYXBab25lanNFcnJvcihlcnJvckNhbmRpZGF0ZSk7XHJcblxyXG4gICAgLy8gSWYgaXQncyBodHRwIG1vZHVsZSBlcnJvciwgZXh0cmFjdCBhcyBtdWNoIGluZm9ybWF0aW9uIGZyb20gaXQgYXMgd2UgY2FuLlxyXG4gICAgaWYgKGVycm9yIGluc3RhbmNlb2YgSHR0cEVycm9yUmVzcG9uc2UpIHtcclxuICAgICAgcmV0dXJuIGV4dHJhY3RIdHRwTW9kdWxlRXJyb3IoZXJyb3IpO1xyXG4gICAgfVxyXG5cclxuICAgIC8vIFdlIGNhbiBoYW5kbGUgbWVzc2FnZXMgYW5kIEVycm9yIG9iamVjdHMgZGlyZWN0bHkuXHJcbiAgICBpZiAodHlwZW9mIGVycm9yID09PSAnc3RyaW5nJyB8fCBpc0Vycm9yT3JFcnJvckxpa2VPYmplY3QoZXJyb3IpKSB7XHJcbiAgICAgIHJldHVybiBlcnJvcjtcclxuICAgIH1cclxuXHJcbiAgICAvLyBOb3RoaW5nIHdhcyBleHRyYWN0ZWQsIGZhbGxiYWNrIHRvIGRlZmF1bHQgZXJyb3IgbWVzc2FnZS5cclxuICAgIHJldHVybiBudWxsO1xyXG4gIH1cclxufVxyXG5cclxuLyoqXHJcbiAqIEZhY3RvcnkgZnVuY3Rpb24gdGhhdCBjcmVhdGVzIGFuIGluc3RhbmNlIG9mIGEgcHJlY29uZmlndXJlZCBFcnJvckhhbmRsZXIgcHJvdmlkZXIuXHJcbiAqL1xyXG5mdW5jdGlvbiBjcmVhdGVFcnJvckhhbmRsZXIoY29uZmlnPzogRXJyb3JIYW5kbGVyT3B0aW9ucyk6IEJ1Z1RyYWNrRXJyb3JIYW5kbGVyIHtcclxuICByZXR1cm4gbmV3IEJ1Z1RyYWNrRXJyb3JIYW5kbGVyKGNvbmZpZyk7XHJcbn1cclxuXHJcbmV4cG9ydCB7IGNyZWF0ZUVycm9ySGFuZGxlciwgQnVnVHJhY2tFcnJvckhhbmRsZXIgfTtcclxuIl19