import { createHmac } from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cookieOptions, createSignInLimiter, readCookie } from '../team-auth.js';
import { getTeamStore, sessionKey, teamLabel } from '../team-store.js';
import { challenges } from '../challenges.js';
import { challengeScore, maxPoints, totalPoints } from '../scoring.js';

export const admin = express.Router();
const adminCookie = 'signal_admin';
const adminCookieOptions = req => ({ ...cookieOptions(req), path: '/api/admin', sameSite: 'strict' });

function organizerHash() {
  const encoded = process.env.EESA_ADMIN_PASSWORD_HASH?.trim();
  return encoded ? Buffer.from(encoded, 'base64').toString('utf8') : null;
}

function signingKey(hash) {
  return createHmac('sha256', sessionKey()).update('eesa-organizer:' + hash).digest();
}

admin.post('/login', createSignInLimiter(), async (req, res) => {
  const hash = organizerHash();
  if (!hash) return res.status(503).json({ error: 'Organizer sign-in is unavailable.' });
  const passphrase = req.body?.passphrase;
  if (typeof passphrase !== 'string' || Buffer.byteLength(passphrase) > 72 ||
      !await bcrypt.compare(passphrase, hash)) {
    return res.status(401).json({ error: 'Incorrect organizer passphrase.' });
  }
  const token = jwt.sign({}, signingKey(hash), { audience: adminCookie, expiresIn: '8h' });
  res.cookie(adminCookie, token, { ...adminCookieOptions(req), maxAge: 8 * 3600000 });
  res.json({ success: true });
});

admin.post('/logout', (req, res) => {
  res.clearCookie(adminCookie, adminCookieOptions(req));
  res.json({ success: true });
});

admin.use((req, res, next) => {
  const token = readCookie(req, adminCookie);
  const hash = organizerHash();
  if (!hash || !token) return res.status(401).json({ error: 'Organizer sign-in required.' });
  try {
    jwt.verify(token, signingKey(hash), { algorithms: ['HS256'], audience: adminCookie });
  } catch {
    return res.status(401).json({ error: 'Organizer sign-in required.' });
  }
  next();
});

admin.get('/teams', async (req, res) => {
  const teams = await (await getTeamStore()).standings();
  const rows = teams.map(team => ({
    id: String(team._id),
    sessionId: team.session_id ?? null,
    name: teamLabel(team),
    solved: team.solved,
    points: totalPoints(team),
    challenges: challenges.map(({ title }, index) => {
      const { max, attempts, points, elapsedMs, submittedAt, legacy } = challengeScore(team, index);
      return {
        title, max, points, elapsedMs, submittedAt, attempts: legacy ? null : attempts,
        status: legacy ? 'Earlier solve' : index < team.solved ? 'Solved' : index === team.solved ? 'Open' : 'Locked'
      };
    })
  })).sort((a, b) => b.points - a.points || b.solved - a.solved || a.name.localeCompare(b.name));
  res.json({ maxPoints, challengeCount: challenges.length, teams: rows });
});

admin.post('/teams/delete', async (req, res) => {
  const { id, sessionId, confirmation } = req.body ?? {};
  if (typeof id !== 'string' || !/^(?:[0-9]{1,16}|[a-f0-9]{24})$/.test(id) ||
      !(sessionId === null || (typeof sessionId === 'string' && /^[a-f0-9]{48}$/.test(sessionId))) ||
      typeof confirmation !== 'string') {
    return res.status(400).json({ error: 'Invalid account deletion request.' });
  }
  const store = await getTeamStore();
  const team = (await store.standings()).find(team => String(team._id) === id && (team.session_id ?? null) === sessionId);
  if (!team) return res.status(404).json({ error: 'This account no longer exists. Refresh the dashboard.' });
  if (confirmation !== teamLabel(team)) return res.status(400).json({ error: 'Enter the exact team name to confirm deletion.' });
  if (!await store.remove(id, sessionId)) return res.status(404).json({ error: 'This account no longer exists. Refresh the dashboard.' });
  res.json({ success: true });
});
