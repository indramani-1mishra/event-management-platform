import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env';

export type DatabaseConnectionState = 'disconnected' | 'connected' | 'connecting' | 'disconnecting';

export interface DatabaseStatus {
  state: DatabaseConnectionState;
  isConnected: boolean;
}

const READY_STATE_MAP: Record<number, DatabaseConnectionState> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function ensureSrvDnsServers(uri: string): void {
  if (!uri.startsWith('mongodb+srv://')) {
    return;
  }

  // On some Windows setups, Node's c-ares resolver defaults to loopback (127.0.0.1)
  // which causes querySrv ECONNREFUSED even when Windows DNS works.
  const currentServers = dns.getServers();
  const onlyLoopback =
    currentServers.length > 0 &&
    currentServers.every((server) => server === '127.0.0.1' || server === '::1');

  if (onlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

function registerConnectionListeners(): void {
  if (listenersRegistered) {
    return;
  }

  mongoose.connection.on('connected', () => {
    const dbName = mongoose.connection.name || 'unknown';
    const host = mongoose.connection.host || 'unknown';
    console.info(`MongoDB connected (database: ${dbName}, host: ${host})`);
  });

  mongoose.connection.on('error', (error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown MongoDB error';
    console.error(`MongoDB connection error: ${message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  listenersRegistered = true;
}

export async function connectDatabase(
  uri: string | undefined = env.mongoUri,
  dbName: string | undefined = env.MONGO_DB_NAME
): Promise<typeof mongoose> {
  if (!uri) {
    throw new Error(
      'Missing MongoDB connection string. Set MONGO_PRODUCTION_URL (or MONGODB_URI) in backend/.env.'
    );
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  registerConnectionListeners();
  ensureSrvDnsServers(uri);

  try {
    return await mongoose.connect(uri, {
      dbName: dbName ?? 'event_management_platform',
      serverSelectionTimeoutMS: 20000,
      socketTimeoutMS: 45000,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to connect to MongoDB';
    console.error(`Initial MongoDB connection failed: ${message}`);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus(): DatabaseStatus {
  const state = READY_STATE_MAP[mongoose.connection.readyState] ?? 'disconnected';
  return {
    state,
    isConnected: state === 'connected',
  };
}
