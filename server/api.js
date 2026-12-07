import express from 'express';
import { admin } from './routes/admin.js';
import { caseVerifier } from './routes/cases.js';
import { protectApi, teamAuth } from './team-auth.js';
import { getTeamStore, teamLabel } from './team-store.js';
import { challenges } from './challenges.js';
import { totalPoints, maxPoints } from './scoring.js';

export function createApi() {
  const app = express();
  app.use('/api', protectApi, express.json({ limit: '2kb' }));
  app.use('/api/team', teamAuth);
  app.use('/api/admin', admin);
  app.use('/api/cases', caseVerifier);
  app.get('/api/leaderboard', async (req, res) => {
    const records = await (await getTeamStore()).standings();
    const rows = records.map((team) => ({
      name: teamLabel(team),
      solved: team.solved,
      points: totalPoints(team),
      elapsed_ms: team.last_solved_at !== null && team.started_at !== null ? team.last_solved_at - team.started_at : null
    })).sort((a, b) => b.points - a.points || b.solved - a.solved ||
      (a.elapsed_ms ?? Infinity) - (b.elapsed_ms ?? Infinity) || a.name.localeCompare(b.name));
    let rank = 0;
    const teams = rows.map(({ name, solved, points, elapsed_ms }, index) => {
      const previous = rows[index - 1];
      if (!previous || points !== previous.points || solved !== previous.solved || elapsed_ms !== previous.elapsed_ms) rank = index + 1;
      return { rank, name, solved, points, elapsedMs: elapsed_ms };
    });
    res.json({ challengeCount: challenges.length, maxPoints, teams });
  });
  app.get('/api/health', (req, res) => res.json({ status: 'ONLINE' }));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status === 400 || error.status === 413 ? error.status : 503;
    res.status(status).json({ error: status === 503 ? 'Service temporarily unavailable.' : 'Invalid request.' });
  });
  return app;
}
