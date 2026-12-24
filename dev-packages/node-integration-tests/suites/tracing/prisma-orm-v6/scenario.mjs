import { PrismaClient } from '@prisma/client';
import * as BugTrack from '@bugtrack/node';
import { randomBytes } from 'crypto';

async function run() {
  await BugTrack.startSpan(
    {
      name: 'Test Transaction',
      op: 'transaction',
    },
    async () => {
      const client = new PrismaClient();

      await client.user.create({
        data: {
          name: 'Tilda',
          email: `tilda_${randomBytes(4).toString('hex')}@bugtrack.io`,
        },
      });

      await client.user.findMany();

      await client.user.deleteMany({
        where: {
          email: {
            contains: 'bugtrack.io',
          },
        },
      });

      await client.$disconnect();
    },
  );
}

run();
