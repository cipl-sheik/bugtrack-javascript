import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, McpServer } from '@modelcontextprotocol/server';
import * as BugTrack from '@bugtrack/node';
import run from './run.cjs';

run({ Client, InMemoryTransport, McpServer, BugTrack });
