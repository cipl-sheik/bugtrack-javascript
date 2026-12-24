import * as BugTrack from '@bugtrack/node';
import postgres from 'postgres';
import { waitForConnection } from '@bugtrack-internal/node-integration-tests';

const sql = BugTrack.instrumentPostgresJsSql(
  postgres({ port: 5445, user: 'test', password: 'test', database: 'test_db' }),
);

async function run() {
  await waitForConnection(() => sql`SELECT 1`);

  await BugTrack.startSpan(
    {
      name: 'Test Transaction',
      op: 'transaction',
    },
    async () => {
      try {
        await sql`SELECT 1 AS one`;
        await sql.unsafe('SELECT 2 AS two');
      } finally {
        await sql.end();
      }
    },
  );
}

run();
