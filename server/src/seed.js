import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import Release from './models/Release.js';
import Incident from './models/Incident.js';
import { buildSampleIncidents, sampleReleases } from './data/seedData.js';

dotenv.config();

async function runSeed() {
  const useInMemory = process.env.USE_IN_MEMORY_DB === 'true' || !process.env.MONGO_URI;
  const conn = await connectDatabase({
    mongoUri: process.env.MONGO_URI,
    useInMemory,
  });

  await Incident.deleteMany({});
  await Release.deleteMany({});

  const releases = await Release.insertMany(sampleReleases);
  const incidents = await Incident.insertMany(buildSampleIncidents(releases));

  console.log(
    `[${conn.mode}] Seeded ${releases.length} releases and ${incidents.length} incidents.`
  );
  await disconnectDatabase();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
