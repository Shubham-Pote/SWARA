import app from './app';
import mongoose from 'mongoose';
import { getJwtSecret } from './config/auth';

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}
if (process.env.NODE_ENV === 'production' && (!process.env.MONGODB_URI?.trim() || !getJwtSecret())) {
  throw new Error('Set MONGODB_URI and JWT_SECRET before starting the production API.');
}

const server = app.listen(port, '0.0.0.0', () => console.log(`SWARA API listening on port ${port}`));

function shutdown() {
  if (!server.listening) return;
  const deadline = setTimeout(() => process.exit(1), 25_000).unref();
  server.close(async error => {
    try {
      await mongoose.disconnect();
      if (error) process.exitCode = 1;
    } catch {
      console.error('Could not close the MongoDB connection during shutdown.');
      process.exitCode = 1;
    } finally {
      clearTimeout(deadline);
    }
  });
}

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
