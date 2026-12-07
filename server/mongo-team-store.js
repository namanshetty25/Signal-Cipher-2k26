import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import { challenges } from './challenges.js';

let connecting;

export function mongoTeamStore(uri) {
  connecting ??= connect(uri).catch(error => {
    connecting = undefined;
    throw error;
  });
  return connecting;
}

async function connect(uri) {
  const client = new mongoose.mongo.MongoClient(uri, { maxPoolSize: 5, serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const teams = client.db(process.env.TEAM_MONGODB_DB || 'signal_ciphers').collection('event_teams');
  try {
    await teams.createIndexes([
      { key: { identity: 1 }, unique: true },
      { key: { primary_email: 1 }, unique: true, partialFilterExpression: { primary_email: { $type: 'string' } } }
    ]);
  } catch (error) {
    await client.close();
    throw error;
  }

  return {
    find: identity => teams.findOne({ identity }),
    findByEmail: email => teams.findOne({ primary_email: email }),
    async create(identity, name, hash, email) {
      try {
        await teams.insertOne({ identity, name, password_hash: hash, primary_email: email,
          solved: 0, started_at: Date.now(), last_solved_at: null, session_id: randomBytes(24).toString('hex') });
        return true;
      } catch (error) {
        if (error.code === 11000) return false;
        throw error;
      }
    },
    async remove(id, sessionId) {
      if (!/^[a-f0-9]{24}$/.test(id)) return false;
      const result = await teams.deleteOne({ _id: new mongoose.mongo.ObjectId(id), session_id: sessionId });
      return result.deletedCount === 1;
    },
    async addEmail(identity, email) {
      try {
        const result = await teams.updateOne({ identity, primary_email: null }, { $set: { primary_email: email } });
        return result.modifiedCount === 1;
      } catch (error) {
        if (error.code === 11000) return false;
        throw error;
      }
    },
    start(identity, now) {
      return teams.updateOne({ identity, started_at: null, solved: { $lt: challenges.length } }, { $set: { started_at: now } });
    },
    async updateScore(team, changes) {
      const result = await teams.updateOne(
        { _id: team._id, identity: team.identity, solved: team.solved, score_state: team.score_state ?? null },
        { $set: changes }
      );
      return result.matchedCount === 1;
    },
    standings() {
      return teams.find({}, { projection: {
        identity: 1, session_id: 1, name: 1, solved: 1, started_at: 1, last_solved_at: 1, score_state: 1
      } }).toArray();
    }
  };
}
