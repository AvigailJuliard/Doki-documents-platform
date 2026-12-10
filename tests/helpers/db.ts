import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let server: MongoMemoryServer | undefined;

export const startTestDb = async (): Promise<void> => {
  server = await MongoMemoryServer.create();
  await mongoose.connect(server.getUri(), { dbName: 'documents_platform_test' });
};

export const clearTestDb = async (): Promise<void> => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})),
  );
};

export const stopTestDb = async (): Promise<void> => {
  await mongoose.disconnect();
  await server?.stop();
};
