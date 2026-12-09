import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import { env } from '../../src/config/env';

const TEST_DB_NAME = 'event_management_platform_test';

export async function connectTestDatabase(): Promise<void> {
  if (!env.mongoUri) {
    throw new Error('MongoDB connection string is required to run integration tests');
  }
  await connectDatabase(env.mongoUri, TEST_DB_NAME);
}

export async function clearTestDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function closeTestDatabase(): Promise<void> {
  await clearTestDatabase();
  await disconnectDatabase();
}
