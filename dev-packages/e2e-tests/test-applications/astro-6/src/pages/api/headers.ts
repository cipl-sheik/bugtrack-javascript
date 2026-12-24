import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ request }) => {
  return Response.json({
    bugtrackTrace: request.headers.get('bugtrack-trace'),
    baggage: request.headers.get('baggage'),
  });
};
