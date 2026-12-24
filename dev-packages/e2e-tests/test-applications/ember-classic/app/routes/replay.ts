import Route from '@ember/routing/route';
import type { BrowserClient } from '@bugtrack/ember';
import * as BugTrack from '@bugtrack/ember';

export default class ReplayRoute extends Route {
  public async beforeModel(): Promise<void> {
    const { replayIntegration } = BugTrack;
    const client = BugTrack.getClient<BrowserClient>();
    if (client && !client.getIntegrationByName('Replay')) {
      client.addIntegration(replayIntegration());
    }
  }
}
