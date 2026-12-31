import {
  handleGitHubCallback,
  handleLogout,
  handleMe,
  startGitHubLogin,
} from './backend/auth.ts';
import {
  createCountdown,
  deleteCountdown,
  getCountdown,
  listCountdowns,
} from './backend/countdowns.ts';
import { initializeDatabase } from './backend/db.ts';
import index from './frontend/index.html';

if (process.env['DATABASE_URL']) {
  await initializeDatabase();
} else {
  console.warn('DATABASE_URL is not set; database initialization skipped');
}

const server = Bun.serve({
  hostname: '0.0.0.0',
  port: Number(process.env['PORT'] ?? 3000),
  routes: {
    '/auth/github': startGitHubLogin,
    '/auth/github/callback': handleGitHubCallback,
    '/auth/logout': { POST: handleLogout },
    '/api/me': handleMe,
    '/api/countdowns': {
      GET: listCountdowns,
      POST: createCountdown,
    },
    '/api/countdowns/:id': {
      GET: request => getCountdown(request, request.params.id),
      DELETE: request => deleteCountdown(request, request.params.id),
    },
    '/api/*': () => Response.json({ error: 'Not Found' }, { status: 404 }),
    '/*': index,
  },
  development: process.env.NODE_ENV !== 'production',
});

console.log(`Listening on ${server.url}`);
