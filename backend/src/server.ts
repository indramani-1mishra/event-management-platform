import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    const app = createApp();
    const server = app.listen(env.PORT, () => {
      console.info(`Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
    });

    const shutdown = async (signal: string): Promise<void> => {
      console.info(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        try {
          await disconnectDatabase();
          process.exit(0);
        } catch (error: unknown) {
          console.error('Error during database disconnect:', error);
          process.exit(1);
        }
      });
    };

    process.on('SIGINT', () => {
      void shutdown('SIGINT');
    });

    process.on('SIGTERM', () => {
      void shutdown('SIGTERM');
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Startup error';
    console.error(`Server startup aborted: ${message}`);
    process.exit(1);
  }
}

void startServer();
