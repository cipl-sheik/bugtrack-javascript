import type { HashRouter, MemoryRouter, Router as BaseRouter, RouteSectionProps, StaticRouter } from '@solidjs/router';
import type { Component, JSX, ParentProps } from 'solid-js';
import { mergeProps, splitProps } from 'solid-js';
import { createComponent } from 'solid-js/web';

// We use @bugtrack/solid/solidrouter on the client.
// On the server, we have to create matching components
// in structure to avoid hydration errors.

/** Pass-through component in case user didn't specify a root **/
function BugTrackDefaultRoot(props: ParentProps): JSX.Element {
  return props.children;
}

/**
 * On the client, router hooks are used in the router's root render prop.
 * This creates a matching structure that's purely pass-through to avoid hydration errors.
 */
function withBugTrackRouterRoot(Root: Component<RouteSectionProps>): Component<RouteSectionProps> {
  const BugTrackRouterRoot = (props: RouteSectionProps): JSX.Element => {
    return createComponent(Root, props);
  };

  return BugTrackRouterRoot;
}

export type RouterType = typeof BaseRouter | typeof HashRouter | typeof MemoryRouter | typeof StaticRouter;

/**
 * On the client, router hooks are used to start navigation spans.
 * This creates a matching structure that's purely pass-through to avoid hydration errors.
 */
export function withBugTrackRouterRouting(Router: RouterType): RouterType {
  const BugTrackRouter = (props: Parameters<RouterType>[0]): JSX.Element => {
    const [local, others] = splitProps(props, ['root']);
    // We need to wrap root here in case the user passed in their own root
    const Root = withBugTrackRouterRoot(local.root ? local.root : BugTrackDefaultRoot);

    return createComponent(Router, mergeProps({ root: Root }, others));
  };

  return BugTrackRouter;
}
