import dotenv from 'dotenv';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import Release from './models/Release.js';
import Incident from './models/Incident.js';
import { buildSampleIncidents, sampleReleases } from './data/seedData.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5050;
const USE_IN_MEMORY_DB = process.env.USE_IN_MEMORY_DB === 'true' || !process.env.MONGO_URI;

async function ensureInitialSeed() {
  const existing = await Release.countDocuments();
  if (existing > 0) return;

  const createdReleases = await Release.insertMany(sampleReleases);
  const sampleIncidents = buildSampleIncidents(createdReleases);
  await Incident.insertMany(sampleIncidents);
  console.log(`Seeded ${createdReleases.length} releases and ${sampleIncidents.length} incidents.`);
}

async function startServer() {
  const app = createApp({ clientOrigin: process.env.CLIENT_ORIGIN });

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShipGate API listening on http://localhost:${PORT}`);
  });

  try {
    const connection = await connectDatabase({
      mongoUri: process.env.MONGO_URI,
      useInMemory: USE_IN_MEMORY_DB,
    });
    console.log(`Database connected (${connection.mode})`);

    if (connection.mode === 'memory' || process.env.AUTO_SEED_EMPTY === 'true') {
      await ensureInitialSeed();
    }
  } catch (err) {
    console.error('Database initialization error:', err);
  }

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start ShipGate API:', err);
  process.exit(1);
});
