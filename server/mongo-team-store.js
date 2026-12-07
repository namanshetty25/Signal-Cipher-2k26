import mongoose from 'mongoose';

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
          solved: 0, started_at: null, last_solved_at: null });
        return true;
      } catch (error) {
        if (error.code === 11000) return false;
        throw error;
      }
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
      return teams.updateOne({ identity, started_at: null, solved: 0 }, { $set: { started_at: now } });
    },
    solve(identity, index, now, bit) {
      return teams.updateOne({ identity, solved: bit ? { $gte: index } : index }, [
        { $set: { solved: { $max: ['$solved', index + 1] }, last_solved_at: {
          $cond: [
            { $eq: ['$solved', index] },
            { $cond: [
              { $eq: ['$started_at', null] }, null,
              { $max: ['$started_at', '$last_solved_at', now] }
            ] },
            '$last_solved_at'
          ]
        }, revision_mask: { $bitOr: [{ $ifNull: ['$revision_mask', 0] }, bit] } } }
      ]);
    },
    standings() {
      return teams.find({}, { projection: {
        identity: 1, name: 1, solved: 1, started_at: 1, last_solved_at: 1
      } }).toArray();
    }
  };
}
