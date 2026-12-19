import { connectDB } from "./mongodb";
import { getLocalStore, saveLocalStore, generateId } from "./localStore";
import { buildInitialSeedData } from "./seedData";
import User from "@/models/User";
import Student from "@/models/Student";
import Teacher from "@/models/Teacher";
import Course from "@/models/Course";
import ClassSection from "@/models/ClassSection";
import Attendance from "@/models/Attendance";
import Examination from "@/models/Examination";
import Result from "@/models/Result";
import Payment from "@/models/Payment";
import Notice from "@/models/Notice";
import Setting from "@/models/Setting";
import Activity from "@/models/Activity";

const MODEL_MAP = {
  users: User,
  students: Student,
  teachers: Teacher,
  courses: Course,
  classes: ClassSection,
  attendance: Attendance,
  examinations: Examination,
  results: Result,
  payments: Payment,
  notices: Notice,
  settings: Setting,
  activities: Activity,
};

let mongoSeeded = false;

async function ensureMongoSeeded() {
  if (mongoSeeded) return;
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    const seed = await buildInitialSeedData();
    const entries = Object.entries(seed);
    for (const [col, docs] of entries) {
      const Model = MODEL_MAP[col];
      if (Model && docs.length > 0) {
        const cleanDocs = docs.map(({ _id, ...rest }) => rest);
        await Model.insertMany(cleanDocs, { ordered: false }).catch(() => {});
      }
    }
  }
  mongoSeeded = true;
}

async function isMongoReady() {
  const conn = await connectDB();
  if (!conn) return false;
  await ensureMongoSeeded();
  return true;
}

function serialize(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  if (obj._id) {
    obj._id = String(obj._id);
  }
  return obj;
}

function matchesQuery(item, query = {}) {
  return Object.entries(query).every(([key, val]) => {
    if (val === undefined || val === null || val === "") return true;
    if (typeof val === "object" && val !== null && "$regex" in val) {
      const re = new RegExp(val.$regex, val.$options || "i");
      return re.test(String(item[key] || ""));
    }
    return item[key] === val;
  });
}

export const repo = {
  async findAll(collection, query = {}, sort = { createdAt: -1 }) {
    if (await isMongoReady()) {
      const Model = MODEL_MAP[collection];
      const docs = await Model.find(query).sort(sort).lean();
      return docs.map(serialize);
    }

    const store = await getLocalStore();
    const list = (store[collection] || []).filter((item) => matchesQuery(item, query));
    const sortEntries = Object.entries(sort || {});
    if (sortEntries.length > 0) {
      const [field, dir] = sortEntries[0];
      list.sort((a, b) => {
        const av = a[field] ?? "";
        const bv = b[field] ?? "";
        if (av < bv) return dir === 1 ? -1 : 1;
        if (av > bv) return dir === 1 ? 1 : -1;
        return 0;
      });
    }
    return list.map(serialize);
  },

  async findOne(collection, query = {}) {
    if (await isMongoReady()) {
      const Model = MODEL_MAP[collection];
      const doc = await Model.findOne(query).lean();
      return serialize(doc);
    }

    const store = await getLocalStore();
    const found = (store[collection] || []).find((item) => matchesQuery(item, query));
    return serialize(found);
  },

  async findById(collection, id) {
    if (await isMongoReady()) {
      const Model = MODEL_MAP[collection];
      try {
        const doc = await Model.findById(id).lean();
        return serialize(doc);
      } catch {
        return null;
      }
    }

    const store = await getLocalStore();
    const found = (store[collection] || []).find((item) => String(item._id) === String(id));
    return serialize(found);
  },

  async create(collection, data) {
    const payload = { ...data };
    if (await isMongoReady()) {
      const Model = MODEL_MAP[collection];
      const created = await Model.create(payload);
      return serialize(created);
    }

    const store = await getLocalStore();
    const prefix = collection.slice(0, 3);
    const newDoc = {
      _id: generateId(prefix),
      ...payload,
      createdAt: payload.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store[collection] = [newDoc, ...(store[collection] || [])];
    saveLocalStore();
    return serialize(newDoc);
  },

  async updateById(collection, id, updates) {
    const payload = { ...updates, updatedAt: new Date().toISOString() };
    delete payload._id;

    if (await isMongoReady()) {
      const Model = MODEL_MAP[collection];
      const updated = await Model.findByIdAndUpdate(id, payload, { new: true }).lean();
      return serialize(updated);
    }

    const store = await getLocalStore();
    const list = store[collection] || [];
    const idx = list.findIndex((item) => String(item._id) === String(id));
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...payload };
    saveLocalStore();
    return serialize(list[idx]);
  },

  async upsertSetting(key, updates) {
    if (await isMongoReady()) {
      const updated = await Setting.findOneAndUpdate(
        { key },
        { ...updates, key },
        { new: true, upsert: true }
      ).lean();
      return serialize(updated);
    }

    const store = await getLocalStore();
    const list = store.settings || [];
    const idx = list.findIndex((item) => item.key === key);
    if (idx === -1) {
      const created = { _id: generateId("set"), key, ...updates };
      store.settings = [...list, created];
      saveLocalStore();
      return serialize(created);
    }
    list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
    saveLocalStore();
    return serialize(list[idx]);
  },

  async deleteById(collection, id) {
    if (await isMongoReady()) {
      const Model = MODEL_MAP[collection];
      const deleted = await Model.findByIdAndDelete(id).lean();
      return serialize(deleted);
    }

    const store = await getLocalStore();
    const list = store[collection] || [];
    const idx = list.findIndex((item) => String(item._id) === String(id));
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    saveLocalStore();
    return serialize(removed);
  },

  async logActivity({ type, title, description, actor }) {
    try {
      await this.create("activities", {
        type,
        title,
        description,
        actor: actor || "System",
        timestamp: new Date().toISOString(),
      });
    } catch {
      // Non-blocking activity logging
    }
  },
};
