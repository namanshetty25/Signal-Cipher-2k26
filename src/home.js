import { $, request, route, number } from './site.js';

async function loadProgress() {
  const session = await request('/api/team/session');
  if (!session.ok) throw new Error('Session unavailable');
  const { team } = session.data;
  if (!team) return;

  const cards = [...document.querySelectorAll('#grid .card')];
  const solved = team.solved;
  const total = cards.length;
  $('#progress').textContent = solved + ' / ' + total + ' solved · ' + team.points + ' pts';
  const start = $('#start');
  start.href = solved === total ? '#cases' : route(solved + 1);
  start.textContent = solved === total ? 'Review challenges ↗' : 'Resume challenge ' + number(solved + 1) + ' ↗';
  $('.account-link').textContent = 'Team account';

  for (const [index, card] of cards.entries()) {
    if (index > solved) break;
    const stage = index + 1;
    const link = document.createElement('a');
    link.className = 'card';
    link.href = route(stage);
    link.append(...card.childNodes);
    link.querySelector('.cardtop span:last-child').textContent = '↗';
    link.querySelector('.card-status').textContent = stage <= solved ? 'Solved' : 'Available';
    card.replaceWith(link);
  }
}

loadProgress().catch(() => {
  $('#progress').textContent = 'Team progress unavailable. Refresh to retry.';
});
