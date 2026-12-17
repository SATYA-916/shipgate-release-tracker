import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connect to MongoDB via MONGO_URI, or start an ephemeral mongodb-memory-server
 * when USE_IN_MEMORY_DB is enabled for local development/testing.
 */
export async function connectDatabase({ mongoUri, useInMemory = false } = {}) {
  if (mongoose.connection.readyState === 1) {
    return { mode: memoryServer ? 'memory' : 'mongodb', uri: mongoose.connection.host };
  }

  if (useInMemory || !mongoUri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const uri = memoryServer.getUri('shipgate');
    await mongoose.connect(uri);
    return { mode: 'memory', uri };
  }

  await mongoose.connect(mongoUri);
  return { mode: 'mongodb', uri: mongoUri };
}

/**
 * Close the active Mongoose connection and stop any in-memory MongoDB server.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
