import { readFileSync } from 'node:fs';
import { challenges } from './challenges.js';

export function readSolutions() {
  try {
    const raw = process.env.SIGNAL_SOLUTIONS_JSON ||
      (!process.env.VERCEL ? readFileSync(new URL('./data/solutions.json', import.meta.url), 'utf8') : '');
    const solutions = JSON.parse(raw);
    if (Array.isArray(solutions) && solutions.length === challenges.length &&
        solutions.every(entry => Array.isArray(entry) && typeof entry[0] === 'string' && entry[0] &&
          typeof entry[1] === 'string')) return solutions;
  } catch {
    // The organizer key is optional in local setup and must never be logged.
  }
  return null;
}
