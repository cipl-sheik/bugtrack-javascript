import { PrismaPg } from '@prisma/adapter-pg';
import * as BugTrack from '@bugtrack/node';
import { randomBytes } from 'crypto';
import { PrismaClient } from './prisma/generated/prisma/client.js';

const connectionString = 'postgresql://prisma:prisma@localhost:5435/tests';

async function run() {
  await BugTrack.startSpan(
    {
      name: 'Test Transaction',
      op: 'transaction',
    },
    async () => {
      const adapter = new PrismaPg({ connectionString });
      const client = new PrismaClient({ adapter });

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
