const path = require("node:path");
const dotenv = require("dotenv");
// Load backend/.env first, then allow backend/.env.local to fill any unset local variables.
// Existing process.env values (such as Vercel Environment Variables) are never overwritten.
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.join(__dirname, ".env.local") });

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");
const { getDbStatus, isMongoConfigured } = connectDB;
const { apiLimiter } = require("./middleware/rateLimitMiddleware");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const { uploadDir } = require("./controllers/uploadController");

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const courseRoutes = require("./routes/courseRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const classRoutes = require("./routes/classRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const examinationRoutes = require("./routes/examinationRoutes");
const resultRoutes = require("./routes/resultRoutes");
const gradeRoutes = require("./routes/gradeRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const noticeRoutes = require("./routes/noticeRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const reportRoutes = require("./routes/reportRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const contactRoutes = require("./routes/contactRoutes");

const app = express();

// Respect proxy headers on Vercel / reverse proxies (secure cookies & rate limiting)
app.set("trust proxy", 1);

// Security headers (allow cross-origin static asset loading for uploaded images)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// Strict CORS configuration driven by CLIENT_URL (comma-separated for multiple origins)
const rawClientUrl =
  process.env.CLIENT_URL !== undefined
    ? String(process.env.CLIENT_URL)
    : process.env.NODE_ENV === "production"
      ? ""
      : "http://localhost:3000";
const allowedOrigins = rawClientUrl
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);
if (process.env.NODE_ENV === "production" && allowedOrigins.length === 0) {
  console.warn(
    "Warning: CLIENT_URL is not configured in production. Browser cross-origin requests will be blocked (same-origin proxy requests still work)."
  );
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server requests (curl, health checks, Next.js rewrite proxy)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Request parsing
app.use(cookieParser());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Static uploaded assets
app.use("/uploads", express.static(uploadDir));

// General API rate limiting
app.use("/api", apiLimiter);

// Root info endpoint
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "EduFlow RMS Express API Server",
    data: {
      health: "/api/health",
      databaseHealth: "/api/health/db",
    },
  });
});

// Service health check (does not require MongoDB; accurately reports real DB state)
app.get("/api/health", (_req, res) => {
  const db = getDbStatus();
  res.status(200).json({
    success: true,
    message: db.connected
      ? "EduFlow RMS backend server is running and connected to MongoDB"
      : "EduFlow RMS backend server is running (MongoDB is not connected)",
    data: {
      server: { status: "running" },
      environment: process.env.NODE_ENV || "development",
      serverless: Boolean(process.env.VERCEL),
      database: db.stateLabel,
      databaseConfigured: db.configured,
      databaseConnected: db.connected,
      databaseStatus: db,
      timestamp: new Date().toISOString(),
    },
  });
});

// Dedicated MongoDB health check endpoint (returns 503 whenever DB is unconfigured or disconnected)
app.get("/api/health/db", async (_req, res) => {
  if (!isMongoConfigured()) {
    return res.status(503).json({
      success: false,
      message: "MONGODB_URI is not configured. Add it to backend/.env (local) or Vercel Environment Variables (production).",
      data: getDbStatus(),
    });
  }

  try {
    await connectDB();
    const status = getDbStatus();
    return res.status(status.connected ? 200 : 503).json({
      success: status.connected,
      message: status.connected
        ? "MongoDB connection is healthy"
        : "MongoDB is not connected",
      data: status,
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      message: `MongoDB connection failed: ${err.message}`,
      data: getDbStatus(),
    });
  }
});

// Ensure MongoDB connection before handling database-backed API routes (essential for Vercel Functions)
app.use("/api", async (req, res, next) => {
  const normalizedPath = req.path.replace(/\/+$/, "");
  if (normalizedPath === "/health" || normalizedPath === "/health/db") {
    return next();
  }
  try {
    await connectDB();
    next();
  } catch (err) {
    return res.status(503).json({
      success: false,
      message: err.message || "Database connection unavailable.",
      error: err.message || "Database connection unavailable.",
    });
  }
});

// REST API routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/examinations", examinationRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/grades", gradeRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/contact", contactRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT || 5000);

// Only start an HTTP listener when executed directly (local dev / VPS).
// On Vercel Functions, the exported Express `app` is invoked per request.
if (require.main === module && !process.env.VERCEL) {
  (async () => {
    try {
      await connectDB();
      const server = app.listen(PORT, () => {
        console.log(`EduFlow RMS Express server running on http://localhost:${PORT}`);
        console.log(`Allowed CORS origin(s): ${allowedOrigins.join(", ")}`);
      });

      const shutdown = async (signal) => {
        console.log(`\n${signal} received. Closing server and MongoDB connection...`);
        server.close(async () => {
          const mongoose = require("mongoose");
          await mongoose.connection.close(false);
          process.exit(0);
        });
      };

      process.on("SIGINT", () => shutdown("SIGINT"));
      process.on("SIGTERM", () => shutdown("SIGTERM"));
    } catch (err) {
      console.error("Failed to start server because MongoDB connection failed:");
      console.error(err.message);
      process.exit(1);
    }
  })();
}

module.exports = app;
