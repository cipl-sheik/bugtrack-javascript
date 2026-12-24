import type { Route } from './+types/headers';

export function loader({ request }: Route.LoaderArgs) {
  return Response.json({
    'bugtrack-trace': request.headers.get('bugtrack-trace'),
    baggage: request.headers.get('baggage'),
  });
}
