type AnyFunction = Function;
/**
 * Proxy traps that expose `original` as `__bugtrack_original__` on a wrapping Proxy without defining it on the target,
 * which is the original itself. `functionToStringIntegration` only unwraps own properties, so the property has to
 * look like an own one too.
 */
export declare function bugtrackOriginalTraps<T extends AnyFunction>(original: AnyFunction): Pick<ProxyHandler<T>, 'get' | 'getOwnPropertyDescriptor'>;
export {};
//# sourceMappingURL=bugtrackOriginalTraps.d.ts.map