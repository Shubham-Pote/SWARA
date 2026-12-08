import mongoose from 'mongoose';

let connecting: Promise<typeof mongoose> | undefined;

export default async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  connecting ??= mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/language-learning', {
    serverSelectionTimeoutMS: 5000
  }).finally(() => { connecting = undefined; });
  await connecting;
}
