import Route from '@ember/routing/route';
import * as BugTrack from '@bugtrack/ember';

export default class ReplayRoute extends Route {
  async beforeModel(): Promise<void> {
    const { replayIntegration } = BugTrack;
    const client = BugTrack.getClient();
    if (client && !client.getIntegrationByName('Replay')) {
      client.addIntegration(replayIntegration());
    }
  }
}
