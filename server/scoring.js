export const challengePoints = [100, 150, 200, 250, 300, 300];
export const maxPoints = challengePoints.reduce((total, points) => total + points, 0);

function ledger(team) {
  return team.score_state ? JSON.parse(team.score_state) : {};
}

function previousCredit(index) {
  return Math.round(challengePoints[index] * .30);
}

export function totalPoints(team) {
  const entries = ledger(team);
  return challengePoints.slice(0, team.solved)
    .reduce((total, _, index) => total + (entries[index]?.points ?? previousCredit(index)), 0);
}

export function challengeScore(team, index) {
  const entry = ledger(team)[index];
  const counted = index < team.solved;
  const legacy = counted && entry?.points === undefined;
  return {
    max: challengePoints[index],
    attempts: entry?.attempts ?? 0,
    points: legacy ? previousCredit(index) : entry?.points ?? null,
    elapsedMs: entry?.elapsedMs ?? null,
    submittedAt: entry?.submittedAt ?? null,
    timePenalty: entry?.timePenalty ?? 0,
    attemptPenalty: entry?.attemptPenalty ?? 0,
    legacy
  };
}

export async function recordAttempt(store, identity, index, correct, receivedAt, revisionBit, expectedSession) {
  for (let retry = 0; retry < 12; retry++) {
    const team = await store.find(identity);
    if (!team || (expectedSession !== undefined && (team.session_id ?? null) !== expectedSession)) return null;
    if (index > team.solved) return team;
    const archived = index < team.solved;
    if (archived && (!correct || !revisionBit || (team.revision_mask & revisionBit))) return team;

    const entries = ledger(team);
    let solved = team.solved;
    let lastSolvedAt = team.last_solved_at;
    if (!archived) {
      const attempts = (entries[index]?.attempts ?? 0) + 1;
      entries[index] = { attempts };
      if (correct) {
        const stageStartedAt = lastSolvedAt ?? team.started_at ?? receivedAt;
        lastSolvedAt = Math.max(stageStartedAt, receivedAt);
        const elapsedMs = lastSolvedAt - stageStartedAt;
        const timePenalty = Math.min(40, Math.floor(elapsedMs / 60000) * 2);
        const attemptPenalty = Math.min(30, (attempts - 1) * 5);
        const points = Math.round(challengePoints[index] * (100 - timePenalty - attemptPenalty) / 100);
        entries[index] = { attempts, elapsedMs, points, timePenalty, attemptPenalty, submittedAt: lastSolvedAt };
        solved++;
      }
    }
    const changes = {
      score_state: JSON.stringify(entries),
      solved,
      last_solved_at: lastSolvedAt,
      revision_mask: (team.revision_mask ?? 0) | (correct ? revisionBit : 0)
    };
    if (await store.updateScore(team, changes)) return { ...team, ...changes };
  }
  return null;
}
