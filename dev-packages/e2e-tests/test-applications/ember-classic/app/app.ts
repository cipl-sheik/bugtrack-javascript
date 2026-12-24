import Application from '@ember/application';
import * as BugTrack from '@bugtrack/ember';
import loadInitializers from 'ember-load-initializers';
import Resolver from 'ember-resolver';

import config from './config/environment';

BugTrack.init({
  dsn: config.bugtrackDsn,
  tracesSampleRate: 1,
  replaysSessionSampleRate: 1,
  replaysOnErrorSampleRate: 1,
  tracePropagationTargets: ['localhost', 'doesntexist.example'],
  tunnel: `http://localhost:3031/`, // proxy server
});

export default class App extends Application {
  public modulePrefix = config.modulePrefix;
  public podModulePrefix = config.podModulePrefix;
  public Resolver = Resolver;
}

loadInitializers(App, config.modulePrefix);
