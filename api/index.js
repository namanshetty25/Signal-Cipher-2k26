import { createApi } from '../server/api.js';

const app = createApi();

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  // Handle both preserved and rewritten request paths in the function runtime.
  if (url.pathname === '/api/index' || url.pathname === '/api') {
    const route = url.searchParams.get('__signal_path');
    if (route && /^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(route)) url.pathname = '/api/' + route;
  }
  url.searchParams.delete('__signal_path');
  req.url = url.pathname + url.search;
  app(req, res);
}
