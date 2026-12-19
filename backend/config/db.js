const mongoose = require("mongoose");

const READY_STATE_LABELS = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

let cached = global._rmsMongooseCache;
if (!cached) {
  cached = global._rmsMongooseCache = { conn: null, promise: null, listenersBound: false };
}

function getTrimmedUri() {
  return String(process.env.MONGODB_URI || "").trim();
}

function isMongoConfigured() {
  return Boolean(getTrimmedUri());
}

function hasValidMongoScheme(uri) {
  return uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://");
}

function getDbStatus() {
  const uri = getTrimmedUri();
  const state = mongoose.connection.readyState;
  return {
    configured: Boolean(uri),
    validFormat: uri ? hasValidMongoScheme(uri) : false,
    connected: state === 1,
    readyState: state,
    stateLabel: READY_STATE_LABELS[state] || "unknown",
    dbName: state === 1 ? mongoose.connection.name : null,
  };
}

function formatConnectionError(err) {
  const msg = String(err?.message || "");
  if (/bad auth|authentication failed/i.test(msg)) {
    return "MongoDB authentication failed. Verify the username and password in MONGODB_URI (URL-encode special characters in the password).";
  }
  if (/ENOTFOUND|querySrv/i.test(msg)) {
    return "Could not resolve the MongoDB host from MONGODB_URI. Check the cluster hostname and DNS/network access.";
  }
  if (/ECONNREFUSED|timed out|Server selection timed out/i.test(msg)) {
    return "MongoDB connection timed out or was refused. Verify your database is running and your IP (or 0.0.0.0/0 for Vercel) is allowlisted in MongoDB Atlas.";
  }
  if (/Invalid scheme|Invalid connection string/i.test(msg)) {
    return "Invalid MONGODB_URI format. It must start with 'mongodb://' or 'mongodb+srv://'.";
  }
  return msg || "Database connection unavailable.";
}

const connectDB = async () => {
  const uri = getTrimmedUri();

  if (!uri) {
    const err = new Error(
      [
        "MONGODB_URI is not configured.",
        "Please add your MongoDB connection URL to backend/.env (local) or Vercel Environment Variables (production):",
        "  MONGODB_URI=your_mongodb_connection_string",
      ].join("\n")
    );
    err.statusCode = 503;
    throw err;
  }

  if (!hasValidMongoScheme(uri)) {
    const err = new Error(
      "Invalid MONGODB_URI format. The connection string must start with 'mongodb://' or 'mongodb+srv://'."
    );
    err.statusCode = 503;
    throw err;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  // Clear stale cached connection if Mongoose dropped it
  if (mongoose.connection.readyState === 0 && cached.conn) {
    cached.conn = null;
    cached.promise = null;
  }

  mongoose.set("strictQuery", true);

  if (!cached.listenersBound) {
    cached.listenersBound = true;
    mongoose.connection.on("error", (err) => {
      console.error("MongoDB connection error:", formatConnectionError(err));
    });
    mongoose.connection.on("disconnected", () => {
      cached.conn = null;
      cached.promise = null;
      console.warn("MongoDB disconnected.");
    });
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 15000,
        socketTimeoutMS: 45000,
        connectTimeoutMS: 15000,
        autoIndex: true,
        bufferCommands: false,
      })
      .then((conn) => {
        cached.conn = conn;
        const dbName = conn.connection.name;
        console.log(`MongoDB connected: ${conn.connection.host}/${dbName}`);
        if (dbName === "test") {
          console.warn(
            "Note: MONGODB_URI does not specify a database name, so Mongoose connected to the default 'test' database. You can append /eduflow_sms before '?' if you want a dedicated database."
          );
        }
        return conn;
      })
      .catch((err) => {
        cached.promise = null;
        cached.conn = null;
        const friendly = new Error(formatConnectionError(err));
        friendly.statusCode = 503;
        throw friendly;
      });
  }

  return cached.promise;
};

connectDB.getDbStatus = getDbStatus;
connectDB.isMongoConfigured = isMongoConfigured;
connectDB.hasValidMongoScheme = hasValidMongoScheme;

module.exports = connectDB;
