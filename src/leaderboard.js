import { $, request } from './site.js';
import { formatDuration } from './clock.js';

const status = $('#leaderboard-status');

async function loadStandings() {
  const { ok, data } = await request('/api/leaderboard');
  if (!ok) throw new Error('Standings unavailable');
  const { challengeCount, maxPoints, teams } = data;
  if (!teams.length) {
    status.textContent = 'No teams have registered yet.';
    return;
  }

  const rows = document.createDocumentFragment();
  for (const { rank, name, solved, points, elapsedMs } of teams) {
    const row = document.createElement('tr');
    row.insertCell().textContent = rank;
    const teamName = document.createElement('th');
    teamName.scope = 'row';
    teamName.textContent = name;
    row.append(teamName);

    const score = row.insertCell();
    score.textContent = points + ' / ' + maxPoints;
    const solves = document.createElement('span');
    solves.className = 'standings-solves';
    solves.textContent = solved + ' / ' + challengeCount + ' solved';
    const progress = document.createElement('progress');
    progress.max = challengeCount;
    progress.value = solved;
    progress.setAttribute('aria-hidden', 'true');
    score.append(solves, progress);
    const time = row.insertCell();
    time.textContent = elapsedMs === null ? (solved ? 'Untimed' : '–') : formatDuration(elapsedMs, true);
    rows.append(row);
  }

  $('#standings tbody').replaceChildren(rows);
  $('#standings').hidden = false;
  status.hidden = true;
}

loadStandings().catch(() => {
  status.textContent = 'Standings are temporarily unavailable. Refresh to try again.';
});
