import index from './frontend/index.html';

const server = Bun.serve({
  routes: {
    '/api/*': () => Response.json({ error: 'Not Found' }, { status: 404 }),
    '/*': index,
  },
  development: process.env.NODE_ENV !== 'production',
});

console.log(`Listening on ${server.url}`);
