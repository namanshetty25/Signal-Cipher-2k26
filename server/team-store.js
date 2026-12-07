import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { mongoTeamStore } from './mongo-team-store.js';
import { challenges } from './challenges.js';

let db;

function teamDb() {
  if (db) return db;
  const path = process.env.TEAM_DB_PATH || fileURLToPath(new URL('./data/teams.sqlite', import.meta.url));
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS teams (
      id INTEGER PRIMARY KEY,
      identity TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT,
      solved INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  database.exec('BEGIN IMMEDIATE');
  try {
    const columns = new Set(database.prepare('PRAGMA table_info(teams)').all().map(column => column.name));
    if (!columns.has('started_at')) database.exec('ALTER TABLE teams ADD COLUMN started_at INTEGER');
    if (!columns.has('last_solved_at')) database.exec('ALTER TABLE teams ADD COLUMN last_solved_at INTEGER');
    if (!columns.has('primary_email')) database.exec('ALTER TABLE teams ADD COLUMN primary_email TEXT');
    if (!columns.has('revision_mask')) database.exec('ALTER TABLE teams ADD COLUMN revision_mask INTEGER NOT NULL DEFAULT 0');
    if (!columns.has('score_state')) database.exec('ALTER TABLE teams ADD COLUMN score_state TEXT');
    if (!columns.has('session_id')) database.exec('ALTER TABLE teams ADD COLUMN session_id TEXT');
    database.exec('CREATE UNIQUE INDEX IF NOT EXISTS event_team_email ON teams (primary_email)');
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    database.close();
    throw error;
  }
  database.prepare("INSERT OR IGNORE INTO settings VALUES ('session_key', ?)").run(randomBytes(32).toString('hex'));
  db = database;
  return db;
}

export function sessionKey() {
  const configured = process.env.TEAM_SESSION_SECRET;
  if (configured?.length >= 32) return configured;
  if (process.env.VERCEL || configured) throw new Error('A strong TEAM_SESSION_SECRET is required.');
  return teamDb().prepare("SELECT value FROM settings WHERE key = 'session_key'").get().value;
}

const sqliteStore = {
  find: identity => teamDb().prepare('SELECT * FROM teams WHERE identity = ?').get(identity),
  findByEmail: email => teamDb().prepare('SELECT * FROM teams WHERE primary_email = ?').get(email),
  create(identity, name, hash, email) {
    return teamDb().prepare(
      'INSERT OR IGNORE INTO teams (identity, name, password_hash, primary_email, started_at, session_id) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(identity, name, hash, email, Date.now(), randomBytes(24).toString('hex')).changes === 1;
  },
  remove(id, sessionId) {
    return teamDb().prepare('DELETE FROM teams WHERE id = ? AND session_id IS ?')
      .run(id, sessionId).changes === 1;
  },
  addEmail(identity, email) {
    return teamDb().prepare('UPDATE OR IGNORE teams SET primary_email = ? WHERE identity = ? AND primary_email IS NULL')
      .run(email, identity).changes === 1;
  },
  start(identity, now) {
    teamDb().prepare('UPDATE teams SET started_at = ? WHERE identity = ? AND started_at IS NULL AND solved < ?')
      .run(now, identity, challenges.length);
  },
  updateScore(team, changes) {
    return teamDb().prepare(`
      UPDATE teams SET score_state = ?, solved = ?, last_solved_at = ?, revision_mask = ?
      WHERE identity = ? AND solved = ? AND score_state IS ? AND session_id IS ?
    `).run(changes.score_state, changes.solved, changes.last_solved_at, changes.revision_mask,
      team.identity, team.solved, team.score_state ?? null, team.session_id ?? null).changes === 1;
  },
  standings() {
    return teamDb().prepare('SELECT id AS _id, session_id, identity, name, solved, started_at, last_solved_at, score_state FROM teams').all();
  }
};

export async function getTeamStore() {
  const uri = process.env.TEAM_MONGODB_URI || (process.env.VERCEL ? process.env.MONGODB_URI : '');
  if (uri) return mongoTeamStore(uri);
  if (process.env.VERCEL) throw new Error('An Atlas connection is required on Vercel.');
  return sqliteStore;
}

export function teamClock(team) {
  if (team.started_at === null) return null;
  const running = team.solved < challenges.length;
  const stop = running ? Date.now() : team.last_solved_at;
  return { running, elapsedMs: Math.max(0, stop - team.started_at) };
}

export function teamLabel(team) {
  return team.identity.startsWith('google:') ? 'Google team #' + String(team._id).slice(-8) : team.name;
}
