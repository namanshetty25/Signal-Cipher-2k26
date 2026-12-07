import 'dotenv/config';
import { defineConfig } from 'vite';
import { createApi } from './server/api.js';
import { challenges } from './server/challenges.js';
import { challengePoints } from './server/scoring.js';

function mountSite(server) {
  server.middlewares.use(createApi());
  server.middlewares.use((req, res, next) => {
    const pathname = req.url.split('?')[0];
    if (pathname === '/login') req.url = '/login.html';
    if (pathname === '/leaderboard') req.url = '/leaderboard.html';
    if (pathname === '/admin') req.url = '/admin.html';
    if (/^\/challenges\/[1-6]\/?$/.test(pathname)) req.url = '/challenge.html';
    next();
  });
}

function renderCatalog(html) {
  if (!html.includes('<!-- challenge-catalog -->')) return html;
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const cards = challenges.map(({ title, field, level, summary }, index) => {
    const stage = String(index + 1).padStart(2, '0');
    const opening = index === 0 ? '<a class="card" href="/login">' : '<article class="card locked">';
    const closing = index === 0 ? '</a>' : '</article>';
    return `${opening}
      <span class="cardtop"><span>${stage} / ${escape(field)}</span><span aria-hidden="true">${index === 0 ? '↗' : '–'}</span></span>
      <strong>${escape(title)}</strong>
      <span class="summary">${escape(summary)}</span>
      <span class="difficulty"><span>${escape(level)}</span> · ${challengePoints[index]} pts · <span class="card-status">${index === 0 ? 'Sign in to start' : 'Locked'}</span></span>
    ${closing}`;
  });
  return html.replace('<!-- challenge-catalog -->', cards.join('\n'));
}

export default defineConfig({
  plugins: [{
    name: 'signal-ciphers',
    configureServer: mountSite,
    configurePreviewServer: mountSite,
    transformIndexHtml: renderCatalog
  }],
  build: { rollupOptions: { input: ['index.html', 'login.html', 'challenge.html', 'leaderboard.html', 'admin.html'] } },
  server: {
    port: 5174,
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/server/**'] }
  }
});
