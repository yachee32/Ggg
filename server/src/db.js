import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ADMIN_SEED,
  CLIENT_SEED,
  masters as mastersSeed,
  services as servicesSeed,
} from "./data.js";
import { hashPassword } from "./auth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
mkdirSync(dataDir, { recursive: true });

export const dbPath = path.join(dataDir, "choptop.db");
export const db = new DatabaseSync(dbPath);

db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

/* ==========================================================================
   Схема
   ========================================================================== */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_key TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL DEFAULT '',
  birthday TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS client_sessions (
  token TEXT PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  duration TEXT NOT NULL DEFAULT '',
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  lead TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS masters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  experience TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  service_slug TEXT NOT NULL DEFAULT '',
  service_title TEXT NOT NULL DEFAULT '',
  master_id INTEGER REFERENCES masters(id) ON DELETE SET NULL,
  master_name TEXT NOT NULL DEFAULT 'Любой мастер',
  visit_date TEXT NOT NULL,
  visit_time TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  price INTEGER NOT NULL DEFAULT 0,
  comment TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'confirmed', 'completed', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  text TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(visit_date, visit_time);
CREATE INDEX IF NOT EXISTS idx_bookings_phone_date ON bookings(phone, visit_date, visit_time);
CREATE INDEX IF NOT EXISTS idx_client_sessions_expires ON client_sessions(expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_email
  ON clients(lower(email)) WHERE email <> '';
`;

db.exec(SCHEMA);

/* ==========================================================================
   Миграции старой базы
   ========================================================================== */

function tableColumns(table) {
  return new Set(
    db
      .prepare(`PRAGMA table_info(${table})`)
      .all()
      .map((row) => row.name),
  );
}

function ensureColumn(table, column, definition) {
  if (!tableColumns(table).has(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function durationToMinutes(value) {
  const text = String(value ?? "");
  const hours = text.match(/(\d+)\s*ч/);
  const minutes = text.match(/(\d+)\s*мин/);
  return (Number(hours?.[1] ?? 0) * 60 + Number(minutes?.[1] ?? 0)) || 60;
}

function migrate() {
  if (!tableColumns("services").has("duration_minutes")) {
    ensureColumn("services", "duration_minutes", "INTEGER NOT NULL DEFAULT 60");
  }
  ensureColumn("services", "description", "TEXT NOT NULL DEFAULT ''");

  if (!tableColumns("masters").has("description")) {
    ensureColumn("masters", "description", "TEXT NOT NULL DEFAULT ''");
  }

  const services = db.prepare("SELECT id, duration, duration_minutes FROM services").all();
  const updateDuration = db.prepare("UPDATE services SET duration_minutes = ? WHERE id = ?");
  for (const service of services) {
    if (!service.duration_minutes) {
      updateDuration.run(durationToMinutes(service.duration), service.id);
    }
  }

  const bookingColumns = tableColumns("bookings");
  const bookingSql = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'bookings'")
    .get()?.sql ?? "";
  const needsRebuild =
    !bookingColumns.has("client_id") ||
    !bookingColumns.has("service_slug") ||
    !bookingColumns.has("duration_minutes") ||
    !bookingColumns.has("price") ||
    !bookingColumns.has("email") ||
    !bookingColumns.has("updated_at") ||
    !bookingSql.includes("completed");

  if (needsRebuild) {
    const hasClientId = bookingColumns.has("client_id");
    const hasEmail = bookingColumns.has("email");
    const hasSlug = bookingColumns.has("service_slug");
    const hasPrice = bookingColumns.has("price");
    const hasDuration = bookingColumns.has("duration_minutes");
    const hasUpdated = bookingColumns.has("updated_at");

    db.exec("PRAGMA foreign_keys = OFF");
    try {
      db.exec("BEGIN");
      db.exec(`
        CREATE TABLE bookings_new (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
          name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT NOT NULL DEFAULT '',
          service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
          service_slug TEXT NOT NULL DEFAULT '',
          service_title TEXT NOT NULL DEFAULT '',
          master_id INTEGER REFERENCES masters(id) ON DELETE SET NULL,
          master_name TEXT NOT NULL DEFAULT 'Любой мастер',
          visit_date TEXT NOT NULL,
          visit_time TEXT NOT NULL,
          duration_minutes INTEGER NOT NULL DEFAULT 60,
          price INTEGER NOT NULL DEFAULT 0,
          comment TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'new'
            CHECK (status IN ('new', 'confirmed', 'completed', 'cancelled')),
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);
      db.exec(`
        INSERT INTO bookings_new (
          id, client_id, name, phone, email, service_id, service_slug,
          service_title, master_id, master_name, visit_date, visit_time,
          duration_minutes, price, comment, status, created_at, updated_at
        )
        SELECT
          b.id,
          ${hasClientId ? "b.client_id" : "NULL"},
          b.name,
          b.phone,
          ${hasEmail ? "b.email" : "''"},
          b.service_id,
          ${hasSlug ? "COALESCE(NULLIF(b.service_slug, ''), s.slug, '')" : "COALESCE(s.slug, '')"},
          b.service_title,
          b.master_id,
          b.master_name,
          b.visit_date,
          b.visit_time,
          ${hasDuration ? "COALESCE(NULLIF(b.duration_minutes, 0), s.duration_minutes, 60)" : "COALESCE(s.duration_minutes, 60)"},
          ${hasPrice ? "COALESCE(b.price, s.price, 0)" : "COALESCE(s.price, 0)"},
          b.comment,
          CASE
            WHEN b.status IN ('new', 'confirmed', 'completed', 'cancelled') THEN b.status
            ELSE 'new'
          END,
          b.created_at,
          ${hasUpdated ? "b.updated_at" : "b.created_at"}
        FROM bookings b
        LEFT JOIN services s ON s.id = b.service_id
      `);
      db.exec("DROP TABLE bookings");
      db.exec("ALTER TABLE bookings_new RENAME TO bookings");
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    } finally {
      db.exec("PRAGMA foreign_keys = ON");
    }
  }

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(visit_date, visit_time);
    CREATE INDEX IF NOT EXISTS idx_bookings_client ON bookings(client_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_phone_date ON bookings(phone, visit_date, visit_time);
  `);
}

migrate();

/* ==========================================================================
   Утилиты
   ========================================================================== */

export function normalizePhone(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) return `7${digits.slice(1)}`;
  if (digits.length === 10) return `7${digits}`;
  return digits;
}

export function phoneKey(value) {
  return normalizePhone(value);
}

function parseJson(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function getSetting(key) {
  return db.prepare("SELECT value FROM settings WHERE key = ?").get(key)?.value ?? null;
}

function setSetting(key, value) {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, String(value));
}

function serviceFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    price: row.price,
    duration: row.duration,
    durationMinutes: row.duration_minutes,
    lead: row.lead,
    description: row.description,
    badge: row.badge,
    image: row.image,
    items: parseJson(row.items, []),
    isActive: Boolean(row.is_active),
    sort: row.sort,
  };
}

function masterFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    role: row.role,
    experience: row.experience,
    description: row.description,
    image: row.image,
    isActive: Boolean(row.is_active),
    sort: row.sort,
  };
}

function clientFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    birthday: row.birthday,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function bookingFromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    clientId: row.client_id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    serviceSlug: row.service_slug,
    serviceTitle: row.service_title,
    masterId: row.master_id,
    masterName: row.master_name,
    visitDate: row.visit_date,
    visitTime: row.visit_time,
    durationMinutes: row.duration_minutes,
    price: row.price,
    comment: row.comment,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function messageFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    contact: row.contact,
    text: row.text,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

/* ==========================================================================
   Услуги
   ========================================================================== */

export function listServices({ includeInactive = false } = {}) {
  const sql = includeInactive
    ? "SELECT * FROM services ORDER BY sort ASC, id ASC"
    : "SELECT * FROM services WHERE is_active = 1 ORDER BY sort ASC, id ASC";
  return db.prepare(sql).all().map(serviceFromRow);
}

export function findServiceBySlug(slug) {
  return serviceFromRow(db.prepare("SELECT * FROM services WHERE slug = ?").get(slug));
}

export function findServiceById(id) {
  return serviceFromRow(db.prepare("SELECT * FROM services WHERE id = ?").get(Number(id)));
}

export function insertService(service) {
  const info = db
    .prepare(
      `INSERT INTO services
        (slug, title, price, duration, duration_minutes, lead, description, badge, image, items, is_active, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      service.slug,
      service.title,
      service.price ?? 0,
      service.duration ?? "",
      service.durationMinutes ?? durationToMinutes(service.duration),
      service.lead ?? "",
      service.description ?? "",
      service.badge ?? "",
      service.image ?? "",
      JSON.stringify(service.items ?? []),
      service.isActive === false ? 0 : 1,
      service.sort ?? 0,
    );
  return findServiceById(info.lastInsertRowid);
}

const SERVICE_COLUMNS = {
  slug: "slug",
  title: "title",
  price: "price",
  duration: "duration",
  durationMinutes: "duration_minutes",
  lead: "lead",
  description: "description",
  badge: "badge",
  image: "image",
  items: "items",
  isActive: "is_active",
  sort: "sort",
};

export function updateService(id, fields) {
  const entries = Object.entries(fields).filter(([key]) => key in SERVICE_COLUMNS);
  if (!entries.length) return findServiceById(id);
  const sets = entries.map(([key]) => `${SERVICE_COLUMNS[key]} = ?`);
  const values = entries.map(([key, value]) => {
    if (key === "items") return JSON.stringify(Array.isArray(value) ? value : []);
    if (key === "isActive") return value ? 1 : 0;
    if (key === "price" || key === "durationMinutes" || key === "sort") return Number(value) || 0;
    return String(value ?? "");
  });
  db.prepare(`UPDATE services SET ${sets.join(", ")} WHERE id = ?`).run(...values, Number(id));
  return findServiceById(id);
}

export function deleteService(id) {
  return db.prepare("DELETE FROM services WHERE id = ?").run(Number(id)).changes > 0;
}

/* ==========================================================================
   Мастера
   ========================================================================== */

export function listMasters({ includeInactive = false } = {}) {
  const sql = includeInactive
    ? "SELECT * FROM masters ORDER BY sort ASC, id ASC"
    : "SELECT * FROM masters WHERE is_active = 1 ORDER BY sort ASC, id ASC";
  return db.prepare(sql).all().map(masterFromRow);
}

export function findMasterById(id) {
  return masterFromRow(db.prepare("SELECT * FROM masters WHERE id = ?").get(Number(id)));
}

export function findMasterBySlug(slug) {
  return masterFromRow(db.prepare("SELECT * FROM masters WHERE slug = ?").get(slug));
}

export function insertMaster(master) {
  const info = db
    .prepare(
      `INSERT INTO masters (slug, name, role, experience, description, image, is_active, sort)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      master.slug,
      master.name,
      master.role ?? "",
      master.experience ?? "",
      master.description ?? "",
      master.image ?? "",
      master.isActive === false ? 0 : 1,
      master.sort ?? 0,
    );
  return findMasterById(info.lastInsertRowid);
}

const MASTER_COLUMNS = {
  slug: "slug",
  name: "name",
  role: "role",
  experience: "experience",
  description: "description",
  image: "image",
  isActive: "is_active",
  sort: "sort",
};

export function updateMaster(id, fields) {
  const entries = Object.entries(fields).filter(([key]) => key in MASTER_COLUMNS);
  if (!entries.length) return findMasterById(id);
  const sets = entries.map(([key]) => `${MASTER_COLUMNS[key]} = ?`);
  const values = entries.map(([key, value]) => {
    if (key === "isActive") return value ? 1 : 0;
    if (key === "sort") return Number(value) || 0;
    return String(value ?? "");
  });
  db.prepare(`UPDATE masters SET ${sets.join(", ")} WHERE id = ?`).run(...values, Number(id));
  return findMasterById(id);
}

export function deleteMaster(id) {
  return db.prepare("DELETE FROM masters WHERE id = ?").run(Number(id)).changes > 0;
}

/* ==========================================================================
   Клиенты и сессии
   ========================================================================== */

export function findClientById(id) {
  return clientFromRow(db.prepare("SELECT * FROM clients WHERE id = ?").get(Number(id)));
}

export function findClientWithHashByLogin(login) {
  const value = String(login ?? "").trim();
  if (!value) return null;
  const byPhone = db
    .prepare("SELECT * FROM clients WHERE phone_key = ?")
    .get(normalizePhone(value));
  if (byPhone) return byPhone;
  if (value.includes("@")) {
    return (
      db
        .prepare("SELECT * FROM clients WHERE lower(email) = lower(?)")
        .get(value) ?? null
    );
  }
  return null;
}

export function findClientByPhone(phone) {
  return clientFromRow(
    db.prepare("SELECT * FROM clients WHERE phone_key = ?").get(normalizePhone(phone)),
  );
}

export function findClientByEmail(email) {
  if (!email) return null;
  return clientFromRow(
    db.prepare("SELECT * FROM clients WHERE lower(email) = lower(?)").get(String(email)),
  );
}

export function createClient({ name, phone, email = "", birthday = "", password, notes = "" }) {
  const info = db
    .prepare(
      `INSERT INTO clients (name, phone, phone_key, email, birthday, password_hash, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      name,
      phone,
      normalizePhone(phone),
      email,
      birthday,
      hashPassword(password),
      notes,
    );
  return findClientById(info.lastInsertRowid);
}

const CLIENT_COLUMNS = {
  name: "name",
  phone: "phone",
  email: "email",
  birthday: "birthday",
  notes: "notes",
};

export function updateClient(id, fields) {
  const entries = Object.entries(fields).filter(([key]) => key in CLIENT_COLUMNS);
  if (!entries.length) return findClientById(id);
  const sets = entries.map(([key]) => `${CLIENT_COLUMNS[key]} = ?`);
  const values = entries.map(([, value]) => String(value ?? ""));
  if ("phone" in fields) {
    sets.push("phone_key = ?");
    values.push(normalizePhone(fields.phone));
  }
  sets.push("updated_at = datetime('now')");
  db.prepare(`UPDATE clients SET ${sets.join(", ")} WHERE id = ?`).run(...values, Number(id));
  return findClientById(id);
}

export function setClientPassword(id, password) {
  db.prepare(
    "UPDATE clients SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(hashPassword(password), Number(id));
}

export function deleteClient(id) {
  return db.prepare("DELETE FROM clients WHERE id = ?").run(Number(id)).changes > 0;
}

export function listClients() {
  return db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM bookings b WHERE b.client_id = c.id AND b.status = 'completed') AS visits,
        (SELECT COALESCE(SUM(b.price), 0) FROM bookings b WHERE b.client_id = c.id AND b.status = 'completed') AS spend,
        (SELECT MAX(b.visit_date) FROM bookings b WHERE b.client_id = c.id AND b.status = 'completed') AS last_visit
       FROM clients c
       ORDER BY c.created_at DESC, c.id DESC`,
    )
    .all()
    .map((row) => ({
      ...clientFromRow(row),
      visits: row.visits,
      spend: row.spend,
      lastVisit: row.last_visit,
      loyalty: loyaltyFromVisits(row.visits),
    }));
}

export function createClientSession(clientId, token, expiresAt) {
  db.prepare(
    "INSERT INTO client_sessions (token, client_id, expires_at) VALUES (?, ?, ?)",
  ).run(token, Number(clientId), expiresAt);
}

export function findClientBySession(token) {
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT c.* FROM client_sessions s
       JOIN clients c ON c.id = s.client_id
       WHERE s.token = ? AND s.expires_at > ?`,
    )
    .get(token, new Date().toISOString());
  return row ? clientFromRow(row) : null;
}

export function deleteSession(table, token) {
  if (!token) return;
  db.prepare(`DELETE FROM ${table} WHERE token = ?`).run(token);
}

export function deleteExpiredSessions() {
  const now = new Date().toISOString();
  db.prepare("DELETE FROM client_sessions WHERE expires_at <= ?").run(now);
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
}

/* ==========================================================================
   Лояльность
   ========================================================================== */

export function loyaltyFromVisits(visits) {
  const count = Number(visits) || 0;
  const levels = [
    { level: "Новичок", min: 0, discount: 0, next: 3 },
    { level: "Свой", min: 3, discount: 5, next: 7 },
    { level: "Близкий", min: 7, discount: 10, next: 12 },
    { level: "Легенда", min: 12, discount: 15, next: null },
  ];
  const current = [...levels].reverse().find((item) => count >= item.min) ?? levels[0];
  return {
    visits: count,
    level: current.level,
    discount: current.discount,
    nextAt: current.next,
    toNext: current.next ? Math.max(0, current.next - count) : 0,
  };
}

export function loyaltyForClient(clientId) {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS visits, COALESCE(SUM(price), 0) AS spend
       FROM bookings WHERE client_id = ? AND status = 'completed'`,
    )
    .get(Number(clientId));
  return {
    ...loyaltyFromVisits(row.visits),
    spend: row.spend,
  };
}

export function clientStats(clientId) {
  return db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status IN ('new', 'confirmed') AND visit_date >= date('now') THEN 1 ELSE 0 END) AS upcoming
       FROM bookings WHERE client_id = ?`,
    )
    .get(Number(clientId));
}

/* ==========================================================================
   Записи
   ========================================================================== */

const BOOKING_SELECT = `
  SELECT b.*, c.email AS client_email
  FROM bookings b
  LEFT JOIN clients c ON c.id = b.client_id
`;

export function listBookings({ status = "", date = "", query = "", clientId = null, limit = 300 } = {}) {
  const where = [];
  const values = [];
  if (status) {
    where.push("b.status = ?");
    values.push(status);
  }
  if (date) {
    where.push("b.visit_date = ?");
    values.push(date);
  }
  if (query) {
    where.push("(lower(b.name) LIKE ? OR b.phone LIKE ?)");
    values.push(`%${query.toLowerCase()}%`, `%${query.replace(/\D/g, "")}%`);
  }
  if (clientId) {
    where.push("b.client_id = ?");
    values.push(Number(clientId));
  }
  const sql = `${BOOKING_SELECT}
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY b.visit_date DESC, b.visit_time DESC, b.id DESC
    LIMIT ?`;
  return db
    .prepare(sql)
    .all(...values, Number(limit) || 300)
    .map(bookingFromRow);
}

export function findBookingById(id) {
  return bookingFromRow(
    db.prepare(`${BOOKING_SELECT} WHERE b.id = ?`).get(Number(id)),
  );
}

export function listDayBookings(date) {
  return db
    .prepare(
      `SELECT b.* FROM bookings b
       WHERE b.visit_date = ? AND b.status <> 'cancelled'
       ORDER BY b.visit_time ASC`,
    )
    .all(date)
    .map(bookingFromRow);
}

export function insertBooking(data) {
  const info = db
    .prepare(
      `INSERT INTO bookings
        (client_id, name, phone, email, service_id, service_slug, service_title,
         master_id, master_name, visit_date, visit_time, duration_minutes, price,
         comment, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      data.clientId ?? null,
      data.name,
      data.phone,
      data.email ?? "",
      data.serviceId ?? null,
      data.serviceSlug ?? "",
      data.serviceTitle ?? "",
      data.masterId ?? null,
      data.masterName ?? "Любой мастер",
      data.visitDate,
      data.visitTime,
      data.durationMinutes ?? 60,
      data.price ?? 0,
      data.comment ?? "",
      data.status ?? "new",
      data.createdAt ?? new Date().toISOString(),
      data.updatedAt ?? new Date().toISOString(),
    );
  return findBookingById(info.lastInsertRowid);
}

const BOOKING_COLUMNS = {
  status: "status",
  visitDate: "visit_date",
  visitTime: "visit_time",
  masterId: "master_id",
  masterName: "master_name",
  comment: "comment",
  price: "price",
  durationMinutes: "duration_minutes",
};

export function updateBooking(id, fields) {
  const entries = Object.entries(fields).filter(([key]) => key in BOOKING_COLUMNS);
  if (!entries.length) return findBookingById(id);
  const sets = entries.map(([key]) => `${BOOKING_COLUMNS[key]} = ?`);
  const values = entries.map(([key, value]) => {
    if (key === "masterId") return value === null || value === "" ? null : Number(value);
    if (key === "price" || key === "durationMinutes") return Number(value) || 0;
    return String(value ?? "");
  });
  sets.push("updated_at = datetime('now')");
  db.prepare(`UPDATE bookings SET ${sets.join(", ")} WHERE id = ?`).run(...values, Number(id));
  return findBookingById(id);
}

export function deleteBooking(id) {
  return db.prepare("DELETE FROM bookings WHERE id = ?").run(Number(id)).changes > 0;
}

/* ==========================================================================
   Сообщения и сводка
   ========================================================================== */

export function listMessages() {
  return db
    .prepare("SELECT * FROM messages ORDER BY created_at DESC, id DESC LIMIT 300")
    .all()
    .map(messageFromRow);
}

export function findMessageById(id) {
  const row = db.prepare("SELECT * FROM messages WHERE id = ?").get(Number(id));
  return row ? messageFromRow(row) : null;
}

export function insertMessage({ name, contact, text }) {
  const info = db
    .prepare("INSERT INTO messages (name, contact, text) VALUES (?, ?, ?)")
    .run(name, contact, text);
  return findMessageById(info.lastInsertRowid);
}

export function markMessage(id, isRead) {
  db.prepare("UPDATE messages SET is_read = ? WHERE id = ?").run(
    isRead ? 1 : 0,
    Number(id),
  );
  return findMessageById(id);
}

export function deleteMessage(id) {
  return db.prepare("DELETE FROM messages WHERE id = ?").run(Number(id)).changes > 0;
}

export function getStats() {
  const rows = db.prepare("SELECT status, COUNT(*) AS count FROM bookings GROUP BY status").all();
  const counts = { new: 0, confirmed: 0, completed: 0, cancelled: 0 };
  for (const row of rows) counts[row.status] = row.count;
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

  const today = db
    .prepare(
      "SELECT COUNT(*) AS c FROM bookings WHERE visit_date = date('now') AND status <> 'cancelled'",
    )
    .get().c;
  const upcoming = db
    .prepare(
      "SELECT COUNT(*) AS c FROM bookings WHERE visit_date >= date('now') AND status IN ('new', 'confirmed')",
    )
    .get().c;
  const revenue = db
    .prepare("SELECT COALESCE(SUM(price), 0) AS sum FROM bookings WHERE status = 'completed'")
    .get().sum;
  const unread = db.prepare("SELECT COUNT(*) AS c FROM messages WHERE is_read = 0").get().c;
  const messages = db.prepare("SELECT COUNT(*) AS c FROM messages").get().c;
  const services = db.prepare("SELECT COUNT(*) AS c FROM services WHERE is_active = 1").get().c;
  const masters = db.prepare("SELECT COUNT(*) AS c FROM masters WHERE is_active = 1").get().c;
  const clients = db.prepare("SELECT COUNT(*) AS c FROM clients").get().c;

  return {
    bookings: { ...counts, total, today, upcoming },
    messages: { unread, total: messages },
    services,
    masters,
    clients,
    revenue,
  };
}

/* ==========================================================================
   Наполнение
   ========================================================================== */

export function seedAdmin() {
  const existing = db.prepare("SELECT id FROM admins WHERE login = ?").get(ADMIN_SEED.login);
  if (existing) return false;
  db.prepare("INSERT INTO admins (login, password_hash) VALUES (?, ?)").run(
    ADMIN_SEED.login,
    hashPassword(ADMIN_SEED.password),
  );
  return true;
}

export function seedCatalog({ force = false } = {}) {
  const servicesCount = db.prepare("SELECT COUNT(*) AS c FROM services").get().c;
  const mastersCount = db.prepare("SELECT COUNT(*) AS c FROM masters").get().c;
  if (servicesCount > 0 && mastersCount > 0 && !force) {
    syncCatalogFromSeed();
    return 0;
  }
  if (force) db.exec("DELETE FROM services; DELETE FROM masters;");
  for (const service of servicesSeed) insertService(service);
  for (const master of mastersSeed) insertMaster(master);
  return servicesSeed.length + mastersSeed.length;
}

function syncCatalogFromSeed() {
  const serviceBySlug = db.prepare("SELECT * FROM services WHERE slug = ?");
  const updateServiceRow = db.prepare(
    "UPDATE services SET description = ?, duration_minutes = ?, image = ?, items = ? WHERE id = ?",
  );
  for (const seed of servicesSeed) {
    const row = serviceBySlug.get(seed.slug);
    if (!row) continue;
    const needsUpdate =
      !row.description ||
      !row.duration_minutes ||
      String(row.image ?? "").endsWith(".svg");
    if (!needsUpdate) continue;
    updateServiceRow.run(
      seed.description ?? "",
      seed.durationMinutes ?? durationToMinutes(seed.duration),
      seed.image,
      JSON.stringify(seed.items ?? []),
      row.id,
    );
  }

  const masterBySlug = db.prepare("SELECT * FROM masters WHERE slug = ?");
  const updateMasterImage = db.prepare("UPDATE masters SET image = ? WHERE id = ?");
  for (const seed of mastersSeed) {
    const row = masterBySlug.get(seed.slug);
    if (!row) continue;
    if (String(row.image ?? "").endsWith(".svg")) {
      updateMasterImage.run(seed.image, row.id);
    }
  }
}

export function seedClient({ force = false } = {}) {
  const existing = db
    .prepare("SELECT id FROM clients WHERE phone_key = ?")
    .get(normalizePhone(CLIENT_SEED.phone));
  if (existing && !force) return false;
  if (existing && force) {
    db.prepare("DELETE FROM client_sessions WHERE client_id = ?").run(existing.id);
    db.prepare("DELETE FROM clients WHERE id = ?").run(existing.id);
  }
  createClient(CLIENT_SEED);
  return true;
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function seedDemoContent({ force = false } = {}) {
  if (!force && getSetting("demo_seeded") === "1") return false;

  const client = findClientByPhone(CLIENT_SEED.phone);
  if (!client) return false;

  const services = new Map(listServices().map((service) => [service.slug, service]));
  const masters = listMasters();
  if (!services.size || !masters.length) return false;

  const haircut = services.get("haircut");
  const beard = services.get("beard");
  const complex = services.get("complex");
  const shave = services.get("shave");
  const [ilya, artem, danila] = masters;

  const demoBookings = [
    {
      clientId: client.id,
      name: client.name,
      phone: client.phone,
      email: client.email,
      service: complex,
      master: ilya,
      visitDate: dateOffset(-12),
      visitTime: "12:00",
      status: "completed",
      comment: "Всё как в прошлый раз, только короче по бокам.",
    },
    {
      clientId: client.id,
      name: client.name,
      phone: client.phone,
      email: client.email,
      service: haircut,
      master: artem,
      visitDate: dateOffset(-38),
      visitTime: "16:30",
      status: "completed",
      comment: "",
    },
    {
      clientId: client.id,
      name: client.name,
      phone: client.phone,
      email: client.email,
      service: beard,
      master: artem,
      visitDate: dateOffset(3),
      visitTime: "18:30",
      status: "confirmed",
      comment: "Подровнять бороду, оставить длину.",
    },
    {
      clientId: client.id,
      name: client.name,
      phone: client.phone,
      email: client.email,
      service: haircut,
      master: danila,
      visitDate: dateOffset(6),
      visitTime: "14:00",
      status: "new",
      comment: "Первый раз к Даниле.",
    },
    {
      name: "Сергей Кузьмин",
      phone: "+79035551234",
      email: "",
      service: shave,
      master: ilya,
      visitDate: dateOffset(2),
      visitTime: "11:30",
      status: "new",
      comment: "Королевское бритьё перед встречей.",
    },
    {
      name: "Алексей Бирюков",
      phone: "+79041112233",
      email: "",
      service: complex,
      master: artem,
      visitDate: dateOffset(9),
      visitTime: "19:00",
      status: "new",
      comment: "",
    },
  ];

  for (const item of demoBookings) {
    if (!item.service || !item.master) continue;
    insertBooking({
      clientId: item.clientId ?? null,
      name: item.name,
      phone: item.phone,
      email: item.email,
      serviceId: item.service.id,
      serviceSlug: item.service.slug,
      serviceTitle: item.service.title,
      masterId: item.master.id,
      masterName: item.master.name,
      visitDate: item.visitDate,
      visitTime: item.visitTime,
      durationMinutes: item.service.durationMinutes,
      price: item.service.price,
      comment: item.comment,
      status: item.status,
    });
  }

  insertMessage({
    name: "Артём",
    contact: "+7 (903) 118-44-90",
    text: "Здравствуйте! Хочу записаться на комплекс к Илье в субботу вечером. Есть окна?",
  });
  const read = insertMessage({
    name: "Марина",
    contact: "marina@example.com",
    text: "Делаете ли вы стрижку сыну 5 лет? И сколько это стоит?",
  });
  markMessage(read.id, true);

  setSetting("demo_seeded", "1");
  return true;
}

export function seedIfEmpty() {
  seedAdmin();
  seedCatalog();
  seedClient();
  seedDemoContent();
  deleteExpiredSessions();
}
