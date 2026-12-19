const Activity = require("../models/Activity");

async function logActivity({ type, title, description = "", actor = "System" }) {
  try {
    await Activity.create({
      type,
      title,
      description,
      actor,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    // Non-blocking audit logging
    console.warn("Activity log warning:", err.message);
  }
}

module.exports = { logActivity };
