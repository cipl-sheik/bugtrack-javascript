import type { MemoryHistory } from '@solidjs/router';
import { createMemoryHistory, MemoryRouter, Route } from '@solidjs/router';
import { render } from '@solidjs/testing-library';
import { describe, expect, it, vi } from 'vitest';
import { withBugTrackRouterRouting as withBugTrackClientRouterRouting } from '../../src/client/solidrouter';
import { withBugTrackRouterRouting as withBugTrackServerRouterRouting } from '../../src/server/solidrouter';

// solid router uses `window.scrollTo` when navigating
vi.spyOn(global, 'scrollTo').mockImplementation(() => {});

const renderRouter = (BugTrackRouter: typeof MemoryRouter, history: MemoryHistory) =>
  render(() => (
    <BugTrackRouter root={() => <div>Root</div>} history={history}>
      <Route path="/" component={() => <div>Home</div>} />
    </BugTrackRouter>
  ));

describe('withBugTrackRouterRouting', () => {
  it('should render the same output as on client', () => {
    const BugTrackClientRouter = withBugTrackClientRouterRouting(MemoryRouter);
    const BugTrackServerRouter = withBugTrackServerRouterRouting(MemoryRouter);

    const history = createMemoryHistory();
    history.set({ value: '/' });

    const { asFragment: asClientFragment } = renderRouter(BugTrackClientRouter, history);
    const { asFragment: asServerFragment } = renderRouter(BugTrackServerRouter, history);

    expect(asClientFragment()).toEqual(asServerFragment());
  });
});
