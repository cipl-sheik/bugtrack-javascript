import * as BugTrack from '@bugtrack/nextjs';
import type { NextApiRequest, NextApiResponse } from 'next';

// Sends all buffered spans of the server, so a test can wait for them.
export default async function handler(_req: NextApiRequest, res: NextApiResponse): Promise<void> {
  await BugTrack.flush();
  res.status(204).end();
}
