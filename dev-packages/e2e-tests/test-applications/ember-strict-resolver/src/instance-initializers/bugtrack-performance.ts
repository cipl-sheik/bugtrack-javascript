import type ApplicationInstance from '@ember/application/instance';
import * as BugTrack from '@bugtrack/ember';

export function initialize(appInstance: ApplicationInstance): void {
  BugTrack.instrumentAppInstancePerformance(appInstance, {
    minimumRunloopQueueDuration: 0,
    minimumComponentRenderDuration: 0,
  });
}

export default {
  initialize,
  name: 'bugtrack-performance',
};
