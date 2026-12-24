const BugTrack = require('@bugtrack/node');
const { eventLoopBlockIntegration } = require('@bugtrack/node-native');

function configureBugTrack() {
  BugTrack.init({
    dsn: 'https://public@dsn.ingest.bugtrack.io/1337',
    release: '1.0',
    debug: true,
    integrations: [eventLoopBlockIntegration()],
  });
}

async function main() {
  configureBugTrack();
  await new Promise(resolve => setTimeout(resolve, 1000));
  process.exit(0);
}

main();
