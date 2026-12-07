import { $, request, route, number } from './site.js';
import { formatDuration, showTeamClock } from './clock.js';

const stage = Number(location.pathname.split('/').filter(Boolean).at(-1));
const status = $('#page-status');

function renderStages(solved) {
  const stages = $('#stages');
  stages.replaceChildren();
  for (let step = 1; step <= 6; step++) {
    const available = step <= solved + 1;
    const item = document.createElement(available ? 'a' : 'span');
    if (available) item.href = route(step);
    item.textContent = number(step);
    item.className = 'stage' + (step <= solved ? ' complete' : '');
    item.setAttribute('aria-label', 'Challenge ' + number(step) + (step <= solved ? ', solved' : available ? ', available' : ', locked'));
    if (step === stage) item.setAttribute('aria-current', 'page');
    stages.append(item);
  }
}

function renderSolution(review, saved) {
  const result = $('#result');
  result.textContent = (saved ? 'Solved.' : 'Correct. Progress saved.') + (review.explanation ? ' ' + review.explanation : '');
  for (const source of review.sources ?? []) {
    const link = document.createElement('a');
    link.href = source.url;
    link.textContent = source.title;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    result.append(document.createElement('br'), link);
  }
  $('#answer-form').hidden = true;
  const next = $('#next');
  next.href = stage === 6 ? '/#cases' : route(stage + 1);
  next.textContent = stage === 6 ? 'Finish · View all challenges' : 'Next challenge →';
  next.hidden = false;
}

function renderScore(score) {
  const label = $('#challenge-score');
  if (score.legacy) {
    label.textContent = score.points + ' / ' + score.max + ' pts · Credit for an earlier solve';
  } else if (score.points !== null) {
    label.textContent = score.points + ' / ' + score.max + ' pts · ' +
      score.attempts + (score.attempts === 1 ? ' attempt' : ' attempts') + ' · ' +
      formatDuration(score.elapsedMs) + ' · Time −' + score.timePenalty + '% · Attempts −' +
      score.attemptPenalty + '% · Submitted ' + new Date(score.submittedAt).toLocaleString();
  } else {
    label.textContent = score.max + ' pts available · ' + score.attempts + ' incorrect submissions';
  }
}

async function loadStage() {
  if (!Number.isInteger(stage) || stage < 1 || stage > 6) {
    status.textContent = 'Select a challenge from the index.';
    return;
  }
  const { status: code, ok, data } = await request('/api/cases/' + stage);
  if (code === 401 || code === 403) {
    const next = $('#continue');
    next.hidden = false;
    if (code === 401) {
      status.textContent = 'Sign in with your team to start the hackathon.';
      next.textContent = 'Team sign-in';
    } else {
      renderStages(data.solved);
      status.textContent = 'This challenge opens after your team solves the earlier challenges.';
      next.href = route(data.solved + 1);
      next.textContent = 'Open challenge ' + number(data.solved + 1);
    }
    return;
  }
  if (!ok) throw new Error('Could not load case');
  const { challenge, solved, review, clock, archivedSolve, score } = data;
  document.title = challenge.title + ' | Signal Cipher';
  $('#category').textContent = 'CHALLENGE ' + number(stage) + ' / ' + challenge.field;
  $('#case-title').textContent = challenge.title;
  for (const key of ['brief', 'evidence', 'question', 'hint']) $('#' + key).textContent = challenge[key] ?? '';
  $('#brief').hidden = !challenge.brief;
  $('#evidence').hidden = !challenge.evidence;
  $('#challenge-hint').hidden = !challenge.hint;
  const diagrams = $('#case-diagrams');
  diagrams.replaceChildren();
  diagrams.hidden = !challenge.diagrams?.length;
  for (const diagram of challenge.diagrams ?? []) {
    const figure = document.createElement('figure');
    figure.className = 'circuit-figure';
    const caption = document.createElement('figcaption');
    const heading = document.createElement('h2');
    heading.textContent = diagram.title;
    const instruction = document.createElement('p');
    instruction.textContent = diagram.instruction;
    caption.append(heading, instruction);
    const link = document.createElement('a');
    link.href = diagram.src;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const image = document.createElement('img');
    image.src = diagram.src;
    image.alt = diagram.alt;
    image.width = 900;
    image.height = 420;
    image.loading = 'lazy';
    const label = document.createElement('span');
    label.textContent = 'Open diagram at full size ↗';
    link.append(image, label);
    figure.append(caption, link);
    diagrams.append(figure);
  }
  if (challenge.photo) {
    const photo = $('#case-photo');
    if (!challenge.brief) {
      photo.before($('#question'));
      photo.classList.add('clue-photo');
    }
    photo.href = challenge.photo;
    const image = photo.querySelector('img');
    image.src = challenge.photo;
    image.alt = challenge.photoAlt;
    photo.hidden = false;
  }
  if (challenge.audio) {
    $('#case-audio audio').src = challenge.audio;
    $('#case-audio a').href = challenge.audio;
    $('#case-audio').hidden = false;
  }
  renderStages(solved);
  showTeamClock($('#team-clock'), clock, solved);
  renderScore(score);
  $('#challenge').hidden = false;
  status.hidden = true;
  if (review) renderSolution(review, true);
  if (archivedSolve) $('#result').textContent = 'Your previous solve still counts. Submit the new answer to solve this version.';
}

$('#answer-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  button.disabled = true;
  $('#result').textContent = '';
  try {
    const { ok, data } = await request('/api/cases/verify', { index: stage - 1, answer: $('#answer').value });
    if (!ok) $('#result').textContent = data.error;
    else if (!data.correct) {
      renderScore(data.score);
      $('#result').textContent = $('#challenge-hint').hidden
        ? 'Check the evidence and try again.'
        : 'Check the evidence and try again. A hint is available above.';
    }
    else {
      renderStages(data.solved);
      showTeamClock($('#team-clock'), data.clock, data.solved);
      renderScore(data.score);
      renderSolution(data, false);
      $('#next').focus();
    }
  } catch {
    $('#result').textContent = 'Answer checking is temporarily unavailable. Try again.';
  } finally {
    button.disabled = false;
  }
});

loadStage().catch(() => { status.textContent = 'Could not load this challenge. Refresh to retry.'; });
