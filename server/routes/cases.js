import express from 'express';
import { fileURLToPath } from 'node:url';
import { challenges } from '../challenges.js';
import { requireTeam } from '../team-auth.js';
import { teamClock } from '../team-store.js';

import { readSolutions } from '../solutions.js';
import { createToneCapture } from '../tone-capture.js';

const revisedCases = new Set([2, 4, 5]);
const revisionBit = index => revisedCases.has(index) ? 1 << index : 0;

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

caseVerifier.get('/05/audio', (req, res) => {
  if (req.team.solved < 4) return res.status(403).end();
  const solution = readSolutions()?.[4];
  if (!solution) return res.status(503).json({ error: 'The tone capture is temporarily unavailable.' });
  const wav = createToneCapture(solution[0].slice(5, -1));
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

caseVerifier.get('/:stage', (req, res) => {
  if (!/^[1-6]$/.test(req.params.stage)) return res.status(404).json({ error: 'Challenge not found.' });
  const index = Number(req.params.stage) - 1;
  if (index > req.team.solved) return res.status(403).json({ solved: req.team.solved });
  if (!req.team.solved && req.team.started_at === null) {
    return res.status(409).json({ error: 'Start Challenge 01 to begin your timer.' });
  }
  const bit = revisionBit(index);
  const counted = index < req.team.solved;
  const archivedSolve = counted && Boolean(bit) && !(req.team.revision_mask & bit);
  const solution = counted && !archivedSolve ? readSolutions()?.[index] : null;
  res.json({
    challenge: challenges[index], solved: req.team.solved, clock: teamClock(req.team),
    archivedSolve,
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

  await req.teamStore.solve(req.team.identity, index, Date.now(), revisionBit(index));
  const team = await req.teamStore.find(req.team.identity);
  res.json({ correct: true, explanation, sources, solved: team.solved, clock: teamClock(team) });
});
