import { defineEventHandler, getHeader } from '#imports';

export default defineEventHandler(event => ({
  'bugtrack-trace': getHeader(event, 'bugtrack-trace'),
  baggage: getHeader(event, 'baggage'),
}));
