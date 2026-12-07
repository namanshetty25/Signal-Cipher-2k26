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
let deletingTeam = null;
let deletionPending = false;
const deleteDialog = $('#delete-team-dialog');
const deleteInput = $('#delete-team-confirmation');
const deleteSubmit = $('#delete-team-submit');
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
  const actions = document.createElement('div');
  actions.className = 'admin-team-actions';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'danger-button';
  remove.textContent = 'Delete account';
  remove.setAttribute('aria-label', 'Delete account for ' + team.name);
  remove.addEventListener('click', () => {
    deletingTeam = team;
    deleteInput.value = '';
    deleteSubmit.disabled = true;
    $('#delete-team-status').textContent = '';
    $('#delete-team-description').textContent = 'Permanently delete “' + team.name +
      '” and all its attempts, solve times, points and leaderboard entry? This cannot be undone.';
    deleteDialog.showModal();
    $('#delete-team-cancel').focus();
  });
  actions.append(remove);
  block.append(summary, scroller, actions);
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
deleteInput.addEventListener('input', () => {
  deleteSubmit.disabled = deletionPending || deleteInput.value !== deletingTeam?.name;
});
$('#delete-team-cancel').addEventListener('click', () => deleteDialog.close());
deleteDialog.addEventListener('cancel', event => {
  if (deletionPending) event.preventDefault();
});
$('#delete-team-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (deletionPending || !deletingTeam || deleteInput.value !== deletingTeam.name) return;
  const team = deletingTeam;
  deletionPending = true;
  deleteSubmit.disabled = true;
  $('#delete-team-cancel').disabled = true;
  $('#delete-team-status').textContent = 'Deleting account…';
  requestVersion++;
  try {
    const { status: code, ok, data } = await request('/api/admin/teams/delete', {
      id: team.id, sessionId: team.sessionId, confirmation: deleteInput.value
    });
    if (code === 401) {
      deleteDialog.close();
      showLogin('Organizer session ended. Sign in again.');
      return;
    }
    if (!ok) {
      $('#delete-team-status').textContent = data.error;
      return;
    }
    teams = teams.filter(item => item.id !== team.id);
    renderTeams();
    deleteDialog.close();
    status.textContent = 'Deleted “' + team.name + '” and its progress.';
    $('#team-search').focus();
  } catch {
    $('#delete-team-status').textContent = 'Could not confirm deletion. Refresh the dashboard to check before retrying.';
  } finally {
    deletionPending = false;
    deleteSubmit.disabled = deleteInput.value !== deletingTeam?.name;
    $('#delete-team-cancel').disabled = false;
  }
});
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
