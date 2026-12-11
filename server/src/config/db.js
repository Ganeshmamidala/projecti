const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the provided connection string.
 */
async function connectDB(uri) {
  const connectionString = uri || process.env.MONGODB_URI;
  if (!connectionString) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(connectionString);
  return mongoose.connection;
}

module.exports = { connectDB };
