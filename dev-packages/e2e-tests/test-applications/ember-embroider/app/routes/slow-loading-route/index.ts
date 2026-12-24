import Route from '@ember/routing/route';
import { instrumentRoutePerformance } from '@bugtrack/ember';

class SlowLoadingRouteIndexRoute extends Route {
  beforeModel() {
    return new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 250);
    });
  }

  model() {
    return new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 250);
    });
  }

  afterModel() {
    return new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 250);
    });
  }
}

export default instrumentRoutePerformance(SlowLoadingRouteIndexRoute);
