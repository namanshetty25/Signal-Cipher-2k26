import express from 'express';
import { fileURLToPath } from 'node:url';
import { challenges } from '../challenges.js';
import { requireTeam } from '../team-auth.js';
import { teamClock } from '../team-store.js';

import { readSolutions } from '../solutions.js';
import { createToneCapture } from '../tone-capture.js';
import { challengePoints, challengeScore, recordAttempt } from '../scoring.js';

// New revision bits keep earlier test solves from revealing this edition's answers.
const revisionBit = index => 1 << (index + 6);

export const caseVerifier = express.Router();

caseVerifier.get('/index', (req, res) => {
  res.json(challenges.map(({ title, field, level, summary }, index) => ({
    title, field, level, summary, maxPoints: challengePoints[index]
  })));
});

caseVerifier.use(requireTeam);

caseVerifier.post('/start', async (req, res) => {
  if (!readSolutions()) return res.status(503).json({ error: 'Challenge checking is temporarily unavailable.' });
  await req.teamStore.start(req.team.identity, Date.now());
  res.json({ success: true });
});

caseVerifier.get('/02/photo', (req, res) => {
  if (req.team.solved < 1) return res.status(403).end();
  res.sendFile(fileURLToPath(new URL('../case-01.png', import.meta.url)));
});

caseVerifier.get('/06/photo', (req, res) => {
  if (req.team.solved < 5) return res.status(403).end();
  res.sendFile(fileURLToPath(new URL('../case-04.jpg', import.meta.url)));
});

caseVerifier.get('/:stage/diagrams/:part', (req, res) => {
  const { stage, part } = req.params;
  if (!((stage === '03' && /^[a-e]$/.test(part)) ||
        (stage === '05' && /^[a-c]$/.test(part)))) return res.status(404).end();
  if (req.team.solved < Number(stage) - 1) return res.status(403).end();
  res.sendFile(fileURLToPath(new URL(`../diagrams/${stage}-${part}.svg`, import.meta.url)));
});

caseVerifier.get('/04/audio', (req, res) => {
  if (req.team.solved < 3) return res.status(403).end();
  const solution = readSolutions()?.[3];
  if (!solution) return res.status(503).json({ error: 'The tone capture is temporarily unavailable.' });
  const wav = createToneCapture(solution[0]);
  res.type('audio/wav').set('Accept-Ranges', 'bytes');
  const ranges = req.range(wav.length, { combine: true });
  if (ranges === -1) return res.set('Content-Range', 'bytes */' + wav.length).status(416).end();
  if (ranges?.type === 'bytes' && ranges.length === 1) {
    const { start, end } = ranges[0];
    return res.set('Content-Range', `bytes ${start}-${end}/${wav.length}`)
      .status(206).send(wav.subarray(start, end + 1));
  }
  res.send(wav);
});

caseVerifier.get('/:stage', async (req, res) => {
  if (!/^[1-6]$/.test(req.params.stage)) return res.status(404).json({ error: 'Challenge not found.' });
  const index = Number(req.params.stage) - 1;
  if (index > req.team.solved) return res.status(403).json({ solved: req.team.solved });
  let team = req.team;
  if (index === team.solved && team.started_at === null && readSolutions()) {
    await req.teamStore.start(team.identity, Date.now());
    team = await req.teamStore.find(team.identity);
  }
  const bit = revisionBit(index);
  const counted = index < team.solved;
  const archivedSolve = counted && Boolean(bit) && !(team.revision_mask & bit);
  const solution = counted && !archivedSolve ? readSolutions()?.[index] : null;
  res.json({
    challenge: challenges[index], solved: team.solved, clock: teamClock(team),
    archivedSolve, score: challengeScore(team, index),
    review: solution ? { explanation: solution[1], sources: solution[2] } : null
  });
});

caseVerifier.post('/verify', async (req, res) => {
  const receivedAt = Date.now();
  const { index, answer } = req.body ?? {};
  if (!Number.isInteger(index) || index < 0 || index >= challenges.length ||
      typeof answer !== 'string' || !answer.trim() || answer.length > 100) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }
  if (index > req.team.solved) return res.status(403).json({ error: 'Solve the previous challenge first.' });
  if (index === req.team.solved && req.team.started_at === null) {
    return res.status(409).json({ error: 'Open the challenge before submitting an answer.' });
  }

  const flag = /^eesa\{([^{}]+)\}$/.exec(answer.trim());
  const payload = flag?.[1].trim();
  if (!payload) return res.status(400).json({ error: 'Use the flag format eesa{flag} with the lowercase prefix.' });

  const solution = readSolutions()?.[index];
  if (!solution) return res.status(503).json({ error: 'Challenge checking is temporarily unavailable.' });
  const [expected, explanation, sources] = solution;
  const normalized = payload.toUpperCase().replace(/\s*\/\s*/g, '/').replace(/(\d),(?=\d{3}(?:\/|$))/g, '$1');
  const correct = index === 0 ? payload === expected : normalized === expected.toUpperCase();
  const team = await recordAttempt(req.teamStore, req.team.identity, index, correct, receivedAt, revisionBit(index), req.team.session_id ?? null);
  if (!team) return res.status(503).json({ error: 'Your team has another submission in flight. Try again.' });
  const score = challengeScore(team, index);
  if (!correct) return res.json({ correct, score });
  res.json({ correct, score, explanation, sources, solved: team.solved, clock: teamClock(team) });
});
