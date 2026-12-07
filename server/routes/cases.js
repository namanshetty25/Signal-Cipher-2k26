import express from 'express';
import { fileURLToPath } from 'node:url';
import { challenges } from '../challenges.js';
import { requireTeam } from '../team-auth.js';
import { teamClock } from '../team-store.js';

import { readSolutions } from '../solutions.js';

export const caseVerifier = express.Router();

caseVerifier.get('/index', (req, res) => {
  res.json(challenges.map(({ title, field, level, summary }) => ({ title, field, level, summary })));
});

caseVerifier.use(requireTeam);

caseVerifier.post('/start', async (req, res) => {
  if (!readSolutions()) return res.status(503).json({ error: 'Challenge checking is temporarily unavailable.' });
  await req.teamStore.start(req.team.identity, Date.now());
  res.json({ success: true });
});

caseVerifier.get('/04/photo', (req, res) => {
  if (req.team.solved < 3) return res.status(403).end();
  res.sendFile(fileURLToPath(new URL('../case-04.jpg', import.meta.url)));
});

caseVerifier.get('/:stage', (req, res) => {
  if (!/^[1-6]$/.test(req.params.stage)) return res.status(404).json({ error: 'Challenge not found.' });
  const index = Number(req.params.stage) - 1;
  if (index > req.team.solved) return res.status(403).json({ solved: req.team.solved });
  if (!req.team.solved && req.team.started_at === null) {
    return res.status(409).json({ error: 'Start Challenge 01 to begin your timer.' });
  }
  const solution = index < req.team.solved ? readSolutions()?.[index] : null;
  res.json({
    challenge: challenges[index], solved: req.team.solved, clock: teamClock(req.team),
    review: solution ? { explanation: solution[1], sources: solution[2] } : null
  });
});

caseVerifier.post('/verify', async (req, res) => {
  const { index, answer } = req.body ?? {};
  if (!Number.isInteger(index) || index < 0 || index >= challenges.length ||
      typeof answer !== 'string' || answer.length > 100) {
    return res.status(400).json({ error: 'Invalid submission.' });
  }
  if (index > req.team.solved) return res.status(403).json({ error: 'Solve the previous challenge first.' });
  if (!req.team.solved && req.team.started_at === null) {
    return res.status(409).json({ error: 'Open Challenge 01 before submitting an answer.' });
  }

  const solution = readSolutions()?.[index];
  if (!solution) return res.status(503).json({ error: 'Challenge checking is temporarily unavailable.' });
  const [expected, explanation, sources] = solution;
  const normalized = answer.trim().toUpperCase().replace(/\s*\/\s*/g, '/').replace(/(\d),(?=\d{3}(?:\/|$))/g, '$1');
  if (normalized !== expected) return res.json({ correct: false });

  await req.teamStore.solve(req.team.identity, index, Date.now());
  const team = await req.teamStore.find(req.team.identity);
  res.json({ correct: true, explanation, sources, solved: team.solved, clock: teamClock(team) });
});
