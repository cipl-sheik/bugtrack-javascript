import { GLOBAL_OBJ } from '@bugtrack/core';

type SimpleNode = {
  parentNode: SimpleNode;
} | null;

/**
 * Given a DOM element, traverses up the tree until it finds the first ancestor node
 * that has the `data-bugtrack-component` or `data-bugtrack-element` attribute with `data-bugtrack-component` taking
 * precedence. This attribute is added at build-time by projects that have the component name annotation plugin installed.
 *
 * @returns a string representation of the component for the provided DOM element, or `null` if not found
 */
export function getComponentName(elem: unknown, maxTraverseHeight: number = 5): string | null {
  // @ts-expect-error WINDOW has HTMLElement
  if (!GLOBAL_OBJ.HTMLElement) {
    return null;
  }

  let currentElem = elem as SimpleNode;
  for (let i = 0; i < maxTraverseHeight; i++) {
    if (!currentElem) {
      return null;
    }

    if (currentElem instanceof HTMLElement) {
      if (currentElem.dataset['bugtrackComponent']) {
        return currentElem.dataset['bugtrackComponent'];
      }
      if (currentElem.dataset['bugtrackElement']) {
        return currentElem.dataset['bugtrackElement'];
      }
    }

    currentElem = currentElem.parentNode;
  }

  return null;
}
