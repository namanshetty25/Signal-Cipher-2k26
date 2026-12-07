import { createHash, randomBytes } from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getTeamStore, sessionKey, teamClock } from './team-store.js';
import { totalPoints, maxPoints } from './scoring.js';

export const teamAuth = express.Router();
const sessionCookie = 'signal_team';
const stateCookie = 'signal_google';

export function readCookie(req, name) {
  return req.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(name + '='))?.slice(name.length + 1);
}

function verify(req, name) {
  const token = readCookie(req, name);
  if (!token) return null;
  try {
    return jwt.verify(token, sessionKey(), { algorithms: ['HS256'], audience: name });
  } catch {
    return null;
  }
}

export const cookieOptions = req => ({
  httpOnly: true, sameSite: 'lax', path: '/',
  secure: Boolean(process.env.VERCEL) || req.secure || process.env.GOOGLE_REDIRECT_URI?.startsWith('https://') || false
});

async function signIn(req, res, identity) {
  const team = await (await getTeamStore()).find(identity);
  const token = jwt.sign({ account: team.session_id ?? null }, sessionKey(), { subject: identity, audience: sessionCookie, expiresIn: '7d' });
  res.cookie(sessionCookie, token, { ...cookieOptions(req), maxAge: 7 * 86400000 });
}

export async function requireTeam(req, res, next) {
  const session = verify(req, sessionCookie);
  if (!session) return res.status(401).json({ error: 'Sign in to continue.' });
  req.teamStore = await getTeamStore();
  const team = await req.teamStore.find(session.sub);
  if (!team || (session.account ?? null) !== (team.session_id ?? null)) return res.status(401).json({ error: 'Sign in to continue.' });
  req.team = team;
  next();
}

export function protectApi(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (req.method === 'POST' && !req.is('application/json')) {
    return res.status(415).json({ error: 'Send a JSON request.' });
  }
  next();
}

function googleConfig() {
  const { GOOGLE_CLIENT_ID: client_id, GOOGLE_CLIENT_SECRET: client_secret, GOOGLE_REDIRECT_URI: redirect_uri } = process.env;
  return client_id && client_secret && redirect_uri ? { client_id, client_secret, redirect_uri } : null;
}

teamAuth.get('/session', async (req, res) => {
  const session = verify(req, sessionCookie);
  const found = session && await (await getTeamStore()).find(session.sub);
  const team = found && (session.account ?? null) === (found.session_id ?? null) ? found : null;
  res.json({
    team: team ? {
      name: team.name, primaryEmail: team.primary_email, solved: team.solved, clock: teamClock(team),
      points: totalPoints(team), maxPoints
    } : null,
    google: Boolean(googleConfig())
  });
});

export function createSignInLimiter() {
  const attempts = new Map();
  return (req, res, next) => {
    const now = Date.now();
    for (const [ip, entry] of attempts) if (entry.until <= now) attempts.delete(ip);
    const entry = attempts.get(req.ip) ?? { count: 0, until: now + 60000 };
    if (entry.count >= 12 || (!attempts.has(req.ip) && attempts.size >= 10000)) {
      return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' });
    }
    entry.count++;
    attempts.set(req.ip, entry);
    next();
  };
}

function normalizeEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(email) ? email : '';
}

function passwordIdentity(name) {
  return 'password:' + name.normalize('NFKC').toLowerCase();
}

teamAuth.post('/password', createSignInLimiter(), async (req, res) => {
  const { name, email, password, register } = req.body ?? {};
  const teamName = typeof name === 'string' ? name.trim() : '';
  const primaryEmail = normalizeEmail(email);
  if (typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Enter a passphrase of at least 10 characters (72 bytes maximum).' });
  }
  const store = await getTeamStore();
  if (register === true) {
    if (!primaryEmail || teamName.length < 3 || teamName.length > 50) {
      return res.status(400).json({ error: 'Enter a valid primary email and a team name of 3–50 characters.' });
    }
    const identity = passwordIdentity(teamName);
    const created = await store.create(identity, teamName, await bcrypt.hash(password, 12), primaryEmail);
    if (!created) return res.status(409).json({ error: 'That team name or primary email is already registered.' });
    await signIn(req, res, identity);
  } else {
    const legacyName = typeof email === 'string' ? email.trim() : teamName;
    const team = primaryEmail ? await store.findByEmail(primaryEmail) : await store.find(passwordIdentity(legacyName));
    if (!team?.password_hash || (!primaryEmail && team.primary_email) || !await bcrypt.compare(password, team.password_hash)) {
      return res.status(401).json({ error: 'The sign-in details are incorrect.' });
    }
    await signIn(req, res, team.identity);
  }
  res.json({ success: true });
});

teamAuth.post('/primary-email', requireTeam, async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  if (!email) return res.status(400).json({ error: 'Enter a valid primary email.' });
  if (!await req.teamStore.addEmail(req.team.identity, email)) {
    return res.status(409).json({ error: 'The email is already in use or this team already has a primary email.' });
  }
  res.json({ success: true });
});

teamAuth.post('/logout', (req, res) => {
  res.clearCookie(sessionCookie, cookieOptions(req));
  res.json({ success: true });
});

teamAuth.get('/google', (req, res) => {
  const config = googleConfig();
  if (!config) return res.redirect('/login?error=google');
  const state = randomBytes(24).toString('base64url');
  const verifier = randomBytes(32).toString('base64url');
  const token = jwt.sign({ state, verifier }, sessionKey(), { audience: stateCookie, expiresIn: '10m' });
  res.cookie(stateCookie, token, { ...cookieOptions(req), maxAge: 600000 });
  const params = new URLSearchParams({
    client_id: config.client_id, redirect_uri: config.redirect_uri, response_type: 'code',
    scope: 'openid profile email', state, code_challenge_method: 'S256',
    code_challenge: createHash('sha256').update(verifier).digest('base64url')
  });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + params);
});

teamAuth.get('/google/callback', async (req, res) => {
  const config = googleConfig();
  const pending = verify(req, stateCookie);
  res.clearCookie(stateCookie, cookieOptions(req));
  if (!config || !pending || req.query.state !== pending.state || typeof req.query.code !== 'string') {
    return res.redirect('/login?error=google');
  }
  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({ ...config, grant_type: 'authorization_code',
        code: req.query.code, code_verifier: pending.verifier }),
      signal: AbortSignal.timeout(10000)
    });
    if (!tokenResponse.ok) throw new Error('Google token exchange failed');
    const { access_token } = await tokenResponse.json();
    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: 'Bearer ' + access_token }, signal: AbortSignal.timeout(10000)
    });
    if (!profileResponse.ok) throw new Error('Google profile request failed');
    const profile = await profileResponse.json();
    if (typeof profile.sub !== 'string' || !profile.sub) throw new Error('Missing Google account identifier');
    const identity = 'google:' + profile.sub;
    const email = profile.email_verified === true && normalizeEmail(profile.email);
    if (!email) throw new Error('Google did not verify the primary email');
    const store = await getTeamStore();
    const existing = await store.find(identity);
    if (!existing) {
      await store.create(identity, 'Google team', null, email);
      if (!await store.find(identity)) return res.redirect('/login?error=email-in-use');
    } else if (!existing.primary_email && !await store.addEmail(identity, email)) {
      if (!(await store.find(identity)).primary_email) return res.redirect('/login?error=email-in-use');
    }
    await signIn(req, res, identity);
    res.redirect('/login');
  } catch {
    res.redirect('/login?error=google');
  }
});
