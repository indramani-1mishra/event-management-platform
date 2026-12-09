import { createApp } from './app';
import { env } from './config/env';

function startServer(): void {
  const app = createApp();

  app.listen(env.PORT, () => {
    console.info(`Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
  });
}

startServer();
