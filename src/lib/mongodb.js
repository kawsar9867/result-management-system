import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

let cached = global._mongooseCache;
if (!cached) {
  cached = global._mongooseCache = {
    conn: null,
    promise: null,
    unavailable: false,
    checkedAt: 0,
  };
}

export async function connectDB() {
  if (!MONGODB_URI) {
    return null;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // Avoid retrying a known unreachable MongoDB server on every request within 30s
  if (cached.unavailable && Date.now() - cached.checkedAt < 30000) {
    return null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 2500,
      })
      .then((m) => {
        cached.unavailable = false;
        return m;
      })
      .catch(() => {
        cached.unavailable = true;
        cached.checkedAt = Date.now();
        cached.promise = null;
        return null;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export function isMongoConfigured() {
  return Boolean(MONGODB_URI);
}
