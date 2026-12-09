import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase, getDatabaseStatus } from '../config/database';

async function verifyDatabaseConnection(): Promise<void> {
  try {
    await connectDatabase();
    const status = getDatabaseStatus();

    if (!status.isConnected || !mongoose.connection.db) {
      throw new Error('Mongoose connected but database handle is unavailable');
    }

    const pingResult = await mongoose.connection.db.admin().ping();
    console.info('MongoDB Atlas ping succeeded:', JSON.stringify(pingResult));
    console.info('Database status:', JSON.stringify(status));
  } finally {
    await disconnectDatabase();
  }
}

verifyDatabaseConnection()
  .then(() => {
    process.exit(0);
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown verification error';
    console.error('MongoDB Atlas verification failed:', message);
    process.exit(1);
  });
