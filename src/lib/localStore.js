import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { buildInitialSeedData } from "./seedData";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "sms-db.json");

let memoryStore = global._smsMemoryStore || null;
let initPromise = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function persistToDisk(data) {
  try {
    ensureDir();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch {
    // Ignore disk persistence error in read-only environments; memory store remains active
  }
}

export async function getLocalStore() {
  if (memoryStore) return memoryStore;

  if (!initPromise) {
    initPromise = (async () => {
      try {
        if (fs.existsSync(DB_FILE)) {
          const raw = fs.readFileSync(DB_FILE, "utf-8");
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.users) && parsed.users.length > 0) {
            memoryStore = parsed;
            global._smsMemoryStore = memoryStore;
            return memoryStore;
          }
        }
      } catch {
        // Re-seed if file is missing or corrupt
      }

      const seeded = await buildInitialSeedData();
      memoryStore = seeded;
      global._smsMemoryStore = memoryStore;
      persistToDisk(memoryStore);
      return memoryStore;
    })();
  }

  return initPromise;
}

export function saveLocalStore() {
  if (memoryStore) {
    persistToDisk(memoryStore);
  }
}

export function generateId(prefix = "doc") {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
