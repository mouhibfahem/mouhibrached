import { connect, connection } from 'mongoose';

const connectToMongo = async (): Promise<void> => {
  let mongodbURI: string;
  try {
    if (process.env.NODE_ENV === 'test') {
      // prefer explicit test URI, otherwise use a reasonable local default
      mongodbURI = process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017/rached_test';
    } else {
      // prefer env var, otherwise use a reasonable local default
      mongodbURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rached';
    }

    await connect(mongodbURI);
    console.log(`Connected to MongoDB (db: ${mongodbURI.split('/').pop()})`);
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err);
    console.warn('Continuing without MongoDB connection. Some API features may not work.');
    // Do not throw: allow server to start so static files can be served for frontend preview.
    return;
  }
};

const disconnectMongo = async (): Promise<void> => {
  await connection.close();
};

export { connectToMongo, disconnectMongo };
