import * as BugTrack from '../build/esm/index.js';

BugTrack.init({
  dsn: 'https://1234@some-domain.com/4505526893805568',
});

BugTrack.addBreadcrumb({ message: 'My Breadcrumb' });

// eslint-disable-next-line no-console
console.log('App has started');

setTimeout(() => {
  Deno.exit();
}, 1_000);
