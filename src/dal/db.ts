import config from 'config';
import mongoose from 'mongoose';
import { logger } from '../utils/logger';

export const connectToDatabase = async (): Promise<void> => {
  await mongoose.connect(config.get<string>('db.uri'), {
    serverSelectionTimeoutMS: config.get<number>('db.serverSelectionTimeoutMs'),
  });
  logger.info('Connected to MongoDB', { database: mongoose.connection.name });

  mongoose.connection.on('disconnected', () => logger.warn('Disconnected from MongoDB'));
  mongoose.connection.on('error', (error: Error) =>
    logger.error('MongoDB connection error', { error: error.message, stack: error.stack }),
  );
};

export const disconnectFromDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
};
