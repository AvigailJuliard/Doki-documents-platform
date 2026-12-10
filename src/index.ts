// Must be first: loads .env before node-config reads the environment variables
import 'dotenv/config';
import config from 'config';
import { createApp } from './app';
import { connectToDatabase, disconnectFromDatabase } from './dal/db';
import { logger } from './utils/logger';

const start = async (): Promise<void> => {
  await connectToDatabase();

  const port = Number(config.get('server.port'));
  const server = createApp().listen(port, (error?: Error) => {
    if (error) {
      logger.error('Failed to start server', { port, error: error.message, stack: error.stack });
      process.exit(1);
    }
    logger.info('Server is running', { port });
  });

  const shutdown = (signal: string): void => {
    logger.info('Shutting down', { signal });
    server.close(async () => {
      await disconnectFromDatabase();
      process.exit(0);
    });
  };

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
};

start().catch((error: Error) => {
  logger.error('Application failed to start', { error: error.message, stack: error.stack });
  process.exit(1);
});
