import { $, request, route } from './site.js';
import { showTeamClock } from './clock.js';

const status = $('#login-status');
let register = false;

$('#toggle-registration').addEventListener('click', () => {
  register = !register;
  $('#registration-name').hidden = !register;
  $('#registration-clock').hidden = !register;
  $('#team-name').required = register;
  $('#team-email').type = register ? 'email' : 'text';
  $('#email-label').textContent = register ? 'Primary email' : 'Primary email or existing team name';
  $('#passphrase').autocomplete = register ? 'new-password' : 'current-password';
  $('#submit-team').textContent = register ? 'Create team' : 'Sign in';
  $('#toggle-registration').textContent = register ? 'Back to sign-in' : 'Register new team';
  status.textContent = '';
  (register ? $('#team-name') : $('#team-email')).focus();
});

async function load() {
  const { ok, data } = await request('/api/team/session');
  if (!ok) throw new Error('Unavailable');
  const { team, google } = data;
  $('#signed-out').hidden = Boolean(team);
  $('#signed-in').hidden = !team;
  $('#login-intro').hidden = Boolean(team);
  $('#google').hidden = !google;
  const error = new URLSearchParams(location.search).get('error');
  status.textContent = error === 'email-in-use'
    ? 'This primary email already belongs to a team. Use the original sign-in method.'
    : error === 'google' && google
      ? 'Google sign-in could not complete. Try again or sign in with your team passphrase.' : '';
  if (!team) return;
  $('#team-title').textContent = team.name;
  $('#saved-progress').textContent = team.solved + ' of 6 solved · ' + team.points + ' / ' + team.maxPoints + ' points';
  showTeamClock($('#team-clock'), team.clock, team.solved);
  $('#email-form').hidden = Boolean(team.primaryEmail);
  $('#primary-email-summary').hidden = !team.primaryEmail;
  $('#primary-email-summary').textContent = team.primaryEmail ? 'Primary email ' + team.primaryEmail : '';
  const resume = $('#resume');
  resume.href = team.solved === 6 ? '/#cases' : route(team.solved + 1);
  resume.textContent = team.solved === 6 ? 'Review challenges' : team.solved ? 'Resume challenge' : 'Start challenge 01';
}

$('#team-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const buttons = form.querySelectorAll('button');
  buttons.forEach(button => { button.disabled = true; });
  status.textContent = register ? 'Creating team…' : 'Signing in…';
  try {
    const { ok, data } = await request('/api/team/password', {
      name: $('#team-name').value, email: $('#team-email').value, password: $('#passphrase').value, register
    });
    if (ok) location.assign('/login');
    else status.textContent = data.error;
  } catch {
    status.textContent = 'Sign-in is temporarily unavailable.';
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
});

$('#email-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  try {
    const { ok, data } = await request('/api/team/primary-email', { email: $('#account-email').value });
    if (ok) await load();
    status.textContent = ok ? 'Primary email saved.' : data.error;
  } catch {
    status.textContent = 'Could not save the primary email. Try again.';
  } finally {
    button.disabled = false;
  }
});

$('#logout').addEventListener('click', async () => {
  try {
    const { ok } = await request('/api/team/logout', {});
    if (ok) location.assign('/login');
    else status.textContent = 'Sign-out failed. Try again.';
  } catch {
    status.textContent = 'Sign-out failed. Try again.';
  }
});

load().catch(() => { status.textContent = 'Sign-in is temporarily unavailable.'; });
