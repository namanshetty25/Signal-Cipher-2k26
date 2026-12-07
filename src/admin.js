import { $, number, request } from './site.js';
import { formatDuration } from './clock.js';

const status = $('#admin-status');
const login = $('#admin-login');
const dashboard = $('#admin-dashboard');
const list = $('#admin-team-list');
let teams = [];
let maxPoints = 0;
let challengeCount = 0;
let requestVersion = 0;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

function showLogin(message = '') {
  requestVersion++;
  teams = [];
  list.replaceChildren();
  dashboard.hidden = true;
  login.hidden = false;
  status.textContent = message;
}

function createTeamDetails(team) {
  const block = document.createElement('details');
  block.className = 'admin-team';
  const summary = document.createElement('summary');
  const name = document.createElement('strong');
  name.textContent = team.name;
  const metrics = document.createElement('span');
  metrics.textContent = team.points + ' / ' + maxPoints + ' points · ' + team.solved + ' / ' + challengeCount + ' solved';
  summary.append(name, metrics);

  const scroller = document.createElement('div');
  scroller.className = 'admin-table-scroll';
  const table = document.createElement('table');
  table.className = 'admin-table';
  table.setAttribute('aria-label', 'Challenge results for ' + team.name);
  const headings = table.createTHead().insertRow();
  for (const label of ['Challenge', 'Status', 'Attempts', 'Time spent', 'Correct submission', 'Points']) {
    const heading = document.createElement('th');
    heading.scope = 'col';
    heading.textContent = label;
    headings.append(heading);
  }

  const body = table.createTBody();
  team.challenges.forEach((challenge, index) => {
    const row = body.insertRow();
    const title = document.createElement('th');
    title.scope = 'row';
    title.textContent = number(index + 1) + ' · ' + challenge.title;
    row.append(title);
    row.insertCell().textContent = challenge.status;
    row.insertCell().textContent = challenge.attempts ?? '—';
    row.insertCell().textContent = challenge.elapsedMs === null ? '—' : formatDuration(challenge.elapsedMs, true);
    const submission = row.insertCell();
    if (challenge.submittedAt === null) {
      submission.textContent = '—';
    } else {
      const date = new Date(challenge.submittedAt);
      const time = document.createElement('time');
      time.dateTime = date.toISOString();
      time.textContent = dateFormat.format(date);
      submission.append(time);
    }
    row.insertCell().textContent = (challenge.points ?? 0) + ' / ' + challenge.max;
  });
  scroller.append(table);
  block.append(summary, scroller);
  return block;
}

function renderTeams() {
  const query = $('#team-search').value.trim().toLowerCase();
  const matches = teams.filter(team => team.name.toLowerCase().includes(query));
  list.replaceChildren(...matches.map(createTeamDetails));
  $('#admin-team-count').textContent = query
    ? matches.length + ' of ' + teams.length + ' teams match'
    : teams.length ? teams.length + (teams.length === 1 ? ' registered team' : ' registered teams') : 'No teams have registered yet.';
}

async function loadDashboard() {
  const version = ++requestVersion;
  const refresh = $('#admin-refresh');
  refresh.disabled = true;
  status.textContent = 'Loading team results…';
  try {
    const { status: code, ok, data } = await request('/api/admin/teams');
    if (version !== requestVersion) return;
    if (code === 401) {
      showLogin(dashboard.hidden ? '' : 'Organizer session ended. Sign in again.');
      return;
    }
    if (!ok) throw new Error('Dashboard unavailable');
    ({ teams, maxPoints, challengeCount } = data);
    renderTeams();
    login.hidden = true;
    dashboard.hidden = false;
    status.textContent = '';
  } catch {
    if (version === requestVersion) status.textContent = 'Could not load team results. Try refreshing.';
  } finally {
    refresh.disabled = false;
  }
}

login.addEventListener('submit', async event => {
  event.preventDefault();
  const button = login.querySelector('button');
  const input = $('#admin-passphrase');
  button.disabled = true;
  status.textContent = 'Signing in…';
  try {
    const { ok, data } = await request('/api/admin/login', { passphrase: input.value });
    if (!ok) {
      status.textContent = data.error;
      return;
    }
    input.value = '';
    await loadDashboard();
    if (!dashboard.hidden) $('#team-search').focus();
  } catch {
    status.textContent = 'Organizer sign-in is temporarily unavailable.';
  } finally {
    button.disabled = false;
  }
});

$('#team-search').addEventListener('input', renderTeams);
$('#admin-refresh').addEventListener('click', loadDashboard);
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    dashboard.hidden = true;
    teams = [];
    list.replaceChildren();
    loadDashboard();
  }
});
$('#admin-logout').addEventListener('click', async () => {
  try {
    if (!(await request('/api/admin/logout', {})).ok) throw new Error('Sign-out did not complete');
    showLogin('Signed out.');
    $('#admin-passphrase').focus();
  } catch {
    status.textContent = 'Sign-out failed. Try again.';
  }
});

loadDashboard();
