/**
 * Given a DOM element, traverses up the tree until it finds the first ancestor node
 * that has the `data-bugtrack-component` or `data-bugtrack-element` attribute with `data-bugtrack-component` taking
 * precedence. This attribute is added at build-time by projects that have the component name annotation plugin installed.
 *
 * @returns a string representation of the component for the provided DOM element, or `null` if not found
 */
export declare function getComponentName(elem: unknown, maxTraverseHeight?: number): string | null;
//# sourceMappingURL=component-name.d.ts.map