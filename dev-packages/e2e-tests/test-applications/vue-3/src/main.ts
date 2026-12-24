import './assets/main.css';

import { createApp } from 'vue';
import App from './App.vue';
import router from './router';

import { createPinia } from 'pinia';

import * as BugTrack from '@bugtrack/vue';
import { browserTracingIntegration, vueIntegration } from '@bugtrack/vue';

const app = createApp(App);
const pinia = createPinia();

BugTrack.init({
  traceLifecycle: import.meta.env.PUBLIC_E2E_TEST_TRACE_LIFECYCLE === 'static' ? 'static' : undefined,
  app,
  dsn: import.meta.env.PUBLIC_E2E_TEST_DSN,
  tracesSampleRate: 1.0,
  integrations: [
    vueIntegration({
      tracingOptions: {
        timeout: 500,
        trackComponents: ['ComponentMainView', '<ComponentOneView>'],
      },
    }),
    browserTracingIntegration({
      router,
    }),
  ],
  tunnel: `http://localhost:3031/`, // proxy server
});

pinia.use(
  BugTrack.createBugTrackPiniaPlugin({
    actionTransformer: action => `${action}.transformed`,
    stateTransformer: state => ({
      transformed: true,
      ...state,
    }),
  }),
);

app.use(pinia);
app.use(router);
app.mount('#app');
