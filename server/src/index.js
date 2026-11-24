import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createToken, verifyPassword, hashPassword } from "./auth.js";
import {
  db,
  seedIfEmpty,
  deleteExpiredSessions,
  normalizePhone,
  listServices,
  findServiceBySlug,
  findServiceById,
  insertService,
  updateService,
  deleteService,
  listMasters,
  findMasterById,
  findMasterBySlug,
  insertMaster,
  updateMaster,
  deleteMaster,
  findClientById,
  findClientWithHashByLogin,
  findClientByPhone,
  findClientByEmail,
  createClient,
  updateClient,
  setClientPassword,
  deleteClient,
  listClients,
  createClientSession,
  findClientBySession,
  deleteSession,
  loyaltyForClient,
  loyaltyFromVisits,
  clientStats,
  listBookings,
  findBookingById,
  listDayBookings,
  insertBooking,
  updateBooking,
  deleteBooking,
  listMessages,
  insertMessage,
  markMessage,
  deleteMessage,
  getStats,
} from "./db.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4010;
const DIST = path.join(__dirname, "..", "..", "dist");
const ADMIN_PAGE = path.join(__dirname, "..", "admin", "index.html");

seedIfEmpty();

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "400kb" }));

/* ==========================================================================
   Общие помощники
   ========================================================================== */

const ADMIN_COOKIE = "choptop_session";
const CLIENT_COOKIE = "choptop_client";
const ADMIN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const CLIENT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const BOOKING_STATUSES = ["new", "confirmed", "completed", "cancelled"];
const WORK_START = 10 * 60;
const WORK_END = 22 * 60;
const SLOT_STEP = 30;
const LEAD_MINUTES = 30;
const BOOKING_HORIZON_DAYS = 90;

class HttpError extends Error {
  constructor(status, message, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

function handle(fn) {
  return (req, res, next) => {
    try {
      return fn(req, res, next);
    } catch (error) {
      return next(error);
    }
  };
}

function parseCookies(header = "") {
  return header.split(";").reduce((acc, part) => {
    const index = part.indexOf("=");
    if (index > 0) {
      const key = part.slice(0, index).trim();
      const value = part.slice(index + 1).trim();
      try {
        acc[key] = decodeURIComponent(value);
      } catch {
        acc[key] = value;
      }
    }
    return acc;
  }, {});
}

function text(value, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

function digits(value) {
  return String(value ?? "").replace(/\D/g, "");
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  return localDateString(date) === value;
}

function isTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function timeToMinutes(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value) {
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const RU_WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
const RU_MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

function formatVisitDate(value) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return `${RU_WEEKDAYS[date.getDay()]}, ${date.getDate()} ${RU_MONTHS[date.getMonth()]}`;
}

function addDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

function currentMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

function formatDuration(minutes) {
  const value = Number(minutes) || 0;
  const hours = Math.floor(value / 60);
  const rest = value % 60;
  if (hours && rest) return `${hours} ч ${rest} мин`;
  if (hours) return `${hours} ч`;
  return `${rest} мин`;
}

function durationToMinutes(value) {
  const source = String(value ?? "");
  const hours = source.match(/(\d+)\s*ч/);
  const minutes = source.match(/(\d+)\s*мин/);
  return (Number(hours?.[1] ?? 0) * 60 + Number(minutes?.[1] ?? 0)) || 60;
}

const TRANSLIT = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
  и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
};

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .split("")
    .map((char) => TRANSLIT[char] ?? char)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function uniqueSlug(table, base, excludeId = null) {
  const clean = slugify(base) || "item";
  let candidate = clean;
  let index = 2;
  const check = db.prepare(`SELECT id FROM ${table} WHERE slug = ?`);
  while (true) {
    const row = check.get(candidate);
    if (!row || (excludeId !== null && row.id === Number(excludeId))) return candidate;
    candidate = `${clean}-${index++}`;
  }
}

function itemList(value) {
  if (Array.isArray(value)) return value.map((item) => text(item, 160)).filter(Boolean);
  return String(value ?? "")
    .split(/\r?\n|;/)
    .map((item) => text(item, 160))
    .filter(Boolean);
}

function resolveMaster(value) {
  if (value === null || value === undefined || value === "" || value === "any") {
    return null;
  }
  if (/^\d+$/.test(String(value))) {
    const byId = findMasterById(value);
    if (byId) return byId;
  }
  return findMasterBySlug(String(value));
}

/* ==========================================================================
   Клиентские сессии
   ========================================================================== */

function currentClient(req) {
  const token = parseCookies(req.headers.cookie)[CLIENT_COOKIE];
  const client = findClientBySession(token);
  if (client) req.clientToken = token;
  return client;
}

function currentAdmin(req) {
  const token = parseCookies(req.headers.cookie)[ADMIN_COOKIE];
  if (!token) return null;
  return (
    db
      .prepare(
        `SELECT a.id, a.login FROM sessions s
         JOIN admins a ON a.id = s.admin_id
         WHERE s.token = ? AND s.expires_at > ?`,
      )
      .get(token, new Date().toISOString()) ?? null
  );
}

app.use((req, _res, next) => {
  req.client = currentClient(req);
  next();
});

function requireClient(req, res, next) {
  if (!req.client) return res.status(401).json({ error: "Войдите в аккаунт" });
  next();
}

function requireAdmin(req, res, next) {
  const admin = currentAdmin(req);
  if (!admin) return res.status(401).json({ error: "Требуется вход в админку" });
  req.admin = admin;
  next();
}

function setClientCookie(res, token) {
  res.cookie(CLIENT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: CLIENT_TTL_MS,
  });
}

function publicClient(client) {
  if (!client) return null;
  return {
    id: client.id,
    name: client.name,
    phone: client.phone,
    email: client.email,
    birthday: client.birthday,
    notes: client.notes,
    createdAt: client.createdAt,
    loyalty: loyaltyForClient(client.id),
  };
}

function startClientSession(res, clientId) {
  const token = createToken();
  const expiresAt = new Date(Date.now() + CLIENT_TTL_MS).toISOString();
  createClientSession(clientId, token, expiresAt);
  setClientCookie(res, token);
}

/* ==========================================================================
   Свободные окна
   ========================================================================== */

function busyIntervals(bookings, masterId) {
  const intervals = [];
  for (const booking of bookings) {
    if (booking.masterId === null) {
      intervals.push({
        start: timeToMinutes(booking.visitTime),
        end: timeToMinutes(booking.visitTime) + (booking.durationMinutes || 60),
      });
      continue;
    }
    if (Number(booking.masterId) !== Number(masterId)) continue;
    intervals.push({
      start: timeToMinutes(booking.visitTime),
      end: timeToMinutes(booking.visitTime) + (booking.durationMinutes || 60),
    });
  }
  return intervals;
}

function masterIsFree(bookings, masterId, start, end) {
  return !busyIntervals(bookings, masterId).some((interval) =>
    overlaps(start, end, interval.start, interval.end),
  );
}

function availabilityFor(date, service, masterFilter = null, { ignoreBookingId = null } = {}) {
  const masters = listMasters();
  const selected = masterFilter
    ? masters.filter((master) => Number(master.id) === Number(masterFilter))
    : masters;

  const bookings = listDayBookings(date).filter(
    (booking) => Number(booking.id) !== Number(ignoreBookingId),
  );
  const duration = service.durationMinutes || 60;
  const today = localDateString();
  const isToday = date === today;
  const earliest = isToday ? currentMinutes() + LEAD_MINUTES : 0;

  const slots = [];
  for (let start = WORK_START; start + duration <= WORK_END; start += SLOT_STEP) {
    if (start < earliest) continue;
    const end = start + duration;
    const free = selected.filter((master) => masterIsFree(bookings, master.id, start, end));
    slots.push({
      time: minutesToTime(start),
      available: free.length > 0,
      masters: free.map((master) => ({ id: master.id, name: master.name })),
    });
  }

  return {
    date,
    durationMinutes: duration,
    service,
    slots,
    masters: selected.map((master) => ({ id: master.id, name: master.name, role: master.role })),
  };
}

function validateAvailabilityDate(date) {
  if (!isDate(date)) throw new HttpError(400, "Выберите корректную дату");
  const today = localDateString();
  if (date < today) throw new HttpError(400, "Нельзя записаться на прошедшую дату");
  if (date > addDays(BOOKING_HORIZON_DAYS)) {
    throw new HttpError(400, "Запись открыта на 90 дней вперёд");
  }
}

/* ==========================================================================
   Создание записи
   ========================================================================== */

function createBookingFromBody(body, { client = null, admin = false } = {}) {
  const name = client ? client.name : text(body.name, 60);
  const phone = client ? client.phone : text(body.phone, 25);
  const email = client ? client.email : text(body.email, 120);
  const serviceSlug = text(body.service ?? body.serviceSlug, 60);
  const visitDate = text(body.visitDate, 10);
  const visitTime = text(body.visitTime, 5);
  const comment = text(body.comment, 500);
  const masterRaw = body.master ?? body.masterId;

  const errors = [];
  if (name.length < 2) errors.push("Укажите, как к вам обращаться");
  if (digits(phone).length < 10) errors.push("Укажите телефон целиком");
  if (email && !isEmail(email)) errors.push("Проверьте адрес почты");
  if (!isDate(visitDate)) errors.push("Выберите дату визита");
  if (!isTime(visitTime)) errors.push("Выберите время визита");
  if (errors.length) throw new HttpError(400, errors[0], errors);

  validateAvailabilityDate(visitDate);
  if (isTime(visitTime)) {
    const start = timeToMinutes(visitTime);
    if (start < WORK_START || start > WORK_END) {
      errors.push(`Запись возможна с ${minutesToTime(WORK_START)} до ${minutesToTime(WORK_END)}`);
    }
    if (visitDate === localDateString() && start < currentMinutes() + LEAD_MINUTES) {
      errors.push("До визита должно остаться хотя бы 30 минут");
    }
  }

  const service = findServiceBySlug(serviceSlug);
  if (!service || !service.isActive) errors.push("Выберите услугу");
  if (errors.length) throw new HttpError(400, errors[0], errors);

  const duration = service.durationMinutes || 60;
  const start = timeToMinutes(visitTime);
  const end = start + duration;
  if (end > WORK_END) {
    throw new HttpError(400, "Услуга не помещается в рабочий день. Выберите другое время.");
  }

  let specificMaster = null;
  if (masterRaw !== undefined && masterRaw !== null && masterRaw !== "" && masterRaw !== "any") {
    specificMaster = resolveMaster(masterRaw);
    if (!specificMaster || !specificMaster.isActive) {
      throw new HttpError(400, "Выберите мастера");
    }
  }

  const allMasters = listMasters();
  const candidates = specificMaster ? [specificMaster] : allMasters;
  const bookings = listDayBookings(visitDate);
  const free = candidates.filter((master) => masterIsFree(bookings, master.id, start, end));
  if (!free.length) {
    throw new HttpError(
      409,
      "На это время мастер уже занят. Выберите другое окно.",
      ["На это время мастер уже занят. Выберите другое окно."],
    );
  }
  const master = specificMaster ?? free[0];

  const linkedClient = client ?? findClientByPhone(phone);
  const loyalty = linkedClient ? loyaltyForClient(linkedClient.id) : loyaltyFromVisits(0);
  const price = Math.round(service.price * (1 - loyalty.discount / 100));
  const status = admin && BOOKING_STATUSES.includes(body.status) ? body.status : "new";

  const booking = insertBooking({
    clientId: linkedClient?.id ?? null,
    name,
    phone,
    email,
    serviceId: service.id,
    serviceSlug: service.slug,
    serviceTitle: service.title,
    masterId: master.id,
    masterName: master.name,
    visitDate,
    visitTime,
    durationMinutes: duration,
    price,
    comment,
    status,
  });

  return {
    booking,
    loyalty,
    message: `Записали вас к мастеру ${master.name}: «${service.title}», ${formatVisitDate(visitDate)} в ${visitTime}.`,
  };
}

/* ==========================================================================
   Публичное API
   ========================================================================== */

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "choptop" });
});

app.get(
  "/api/services",
  handle((_req, res) => {
    res.json(listServices());
  }),
);

app.get(
  "/api/services/:slug",
  handle((req, res) => {
    const service = findServiceBySlug(req.params.slug);
    if (!service || !service.isActive) {
      return res.status(404).json({ error: "Услуга не найдена" });
    }
    res.json(service);
  }),
);

app.get(
  "/api/masters",
  handle((_req, res) => {
    res.json(listMasters());
  }),
);

app.get(
  "/api/masters/:slug",
  handle((req, res) => {
    const master = findMasterBySlug(req.params.slug);
    if (!master || !master.isActive) {
      return res.status(404).json({ error: "Мастер не найден" });
    }
    res.json(master);
  }),
);

app.get(
  "/api/availability",
  handle((req, res) => {
    const date = text(req.query.date, 10);
    const serviceSlug = text(req.query.service, 60);
    const masterRaw = text(req.query.master, 20);
    validateAvailabilityDate(date);

    const service = findServiceBySlug(serviceSlug);
    if (!service || !service.isActive) {
      throw new HttpError(400, "Выберите услугу");
    }
    let masterFilter = null;
    if (masterRaw && masterRaw !== "any") {
      const master = resolveMaster(masterRaw);
      if (!master || !master.isActive) throw new HttpError(400, "Выберите мастера");
      masterFilter = master.id;
    }

    res.json(availabilityFor(date, service, masterFilter));
  }),
);

app.post(
  "/api/bookings",
  handle((req, res) => {
    const result = createBookingFromBody(req.body ?? {}, { client: req.client });
    res.status(201).json({
      id: result.booking.id,
      booking: result.booking,
      message: result.message,
    });
  }),
);

app.post(
  "/api/messages",
  handle((req, res) => {
    const body = req.body ?? {};
    const name = text(body.name, 60);
    const contact = text(body.contact, 120);
    const messageText = text(body.text, 1000);

    const errors = [];
    if (name.length < 2) errors.push("Укажите имя");
    if (contact.length < 5) errors.push("Оставьте телефон или почту для ответа");
    if (messageText.length < 5) errors.push("Напишите сообщение");
    if (errors.length) throw new HttpError(400, errors[0], errors);

    const message = insertMessage({ name, contact, text: messageText });
    res.status(201).json({
      id: message.id,
      message: "Сообщение отправлено. Ответим в рабочее время.",
    });
  }),
);

/* ==========================================================================
   Аккаунты клиентов
   ========================================================================== */

app.post(
  "/api/auth/register",
  handle((req, res) => {
    const body = req.body ?? {};
    const name = text(body.name, 60);
    const phone = text(body.phone, 25);
    const email = text(body.email, 120);
    const birthday = text(body.birthday, 10);
    const password = String(body.password ?? "");

    const errors = [];
    if (name.length < 2) errors.push("Укажите имя");
    if (digits(phone).length < 10) errors.push("Укажите телефон целиком");
    if (email && !isEmail(email)) errors.push("Проверьте адрес почты");
    if (birthday && !isDate(birthday)) errors.push("Проверьте дату рождения");
    if (password.length < 6) errors.push("Пароль должен быть не короче 6 символов");
    if (errors.length) throw new HttpError(400, errors[0], errors);

    if (findClientByPhone(phone)) {
      throw new HttpError(409, "Аккаунт с таким телефоном уже есть", [
        "Аккаунт с таким телефоном уже есть. Войдите или восстановите пароль.",
      ]);
    }
    if (email && findClientByEmail(email)) {
      throw new HttpError(409, "Аккаунт с такой почтой уже есть", [
        "Аккаунт с такой почтой уже есть. Войдите или укажите другую почту.",
      ]);
    }

    const client = createClient({ name, phone, email, birthday, password });
    startClientSession(res, client.id);
    res.status(201).json({ client: publicClient(client) });
  }),
);

app.post(
  "/api/auth/login",
  handle((req, res) => {
    const login = text(req.body?.login, 120);
    const password = String(req.body?.password ?? "");
    if (!login || !password) {
      throw new HttpError(400, "Введите телефон или почту и пароль");
    }
    const row = findClientWithHashByLogin(login);
    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new HttpError(401, "Неверный логин или пароль");
    }
    startClientSession(res, row.id);
    const client = findClientById(row.id);
    res.json({ client: publicClient(client) });
  }),
);

app.post(
  "/api/auth/logout",
  handle((req, res) => {
    const token = parseCookies(req.headers.cookie)[CLIENT_COOKIE];
    if (token) deleteSession("client_sessions", token);
    res.clearCookie(CLIENT_COOKIE, { path: "/" });
    res.json({ ok: true });
  }),
);

app.get(
  "/api/auth/me",
  handle((req, res) => {
    if (!req.client) return res.json({ client: null });
    res.json({
      client: publicClient(req.client),
      stats: clientStats(req.client.id),
    });
  }),
);

app.patch(
  "/api/auth/profile",
  requireClient,
  handle((req, res) => {
    const body = req.body ?? {};
    const fields = {};
    if (body.name !== undefined) {
      const name = text(body.name, 60);
      if (name.length < 2) throw new HttpError(400, "Укажите имя");
      fields.name = name;
    }
    if (body.phone !== undefined) {
      const phone = text(body.phone, 25);
      if (digits(phone).length < 10) throw new HttpError(400, "Укажите телефон целиком");
      const existing = findClientByPhone(phone);
      if (existing && existing.id !== req.client.id) {
        throw new HttpError(409, "Этот телефон уже привязан к другому аккаунту");
      }
      fields.phone = phone;
    }
    if (body.email !== undefined) {
      const email = text(body.email, 120);
      if (email && !isEmail(email)) throw new HttpError(400, "Проверьте адрес почты");
      const existing = email ? findClientByEmail(email) : null;
      if (existing && existing.id !== req.client.id) {
        throw new HttpError(409, "Эта почта уже привязана к другому аккаунту");
      }
      fields.email = email;
    }
    if (body.birthday !== undefined) {
      const birthday = text(body.birthday, 10);
      if (birthday && !isDate(birthday)) throw new HttpError(400, "Проверьте дату рождения");
      fields.birthday = birthday;
    }
    if (body.notes !== undefined) fields.notes = text(body.notes, 500);

    const updated = updateClient(req.client.id, fields);
    res.json({
      client: publicClient(updated),
      message: "Профиль обновлён",
    });
  }),
);

app.post(
  "/api/auth/password",
  requireClient,
  handle((req, res) => {
    const currentPassword = String(req.body?.currentPassword ?? "");
    const newPassword = String(req.body?.newPassword ?? "");
    if (newPassword.length < 6) {
      throw new HttpError(400, "Новый пароль должен быть не короче 6 символов");
    }
    const row = db
      .prepare("SELECT password_hash FROM clients WHERE id = ?")
      .get(req.client.id);
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
      throw new HttpError(400, "Текущий пароль неверный");
    }
    setClientPassword(req.client.id, newPassword);
    res.json({ ok: true, message: "Пароль обновлён" });
  }),
);

app.get(
  "/api/account/bookings",
  requireClient,
  handle((req, res) => {
    res.json(listBookings({ clientId: req.client.id, limit: 100 }));
  }),
);

app.patch(
  "/api/account/bookings/:id/cancel",
  requireClient,
  handle((req, res) => {
    const booking = findBookingById(req.params.id);
    if (!booking || booking.clientId !== req.client.id) {
      throw new HttpError(404, "Запись не найдена");
    }
    if (booking.status === "cancelled") {
      throw new HttpError(409, "Запись уже отменена");
    }
    if (booking.status === "completed") {
      throw new HttpError(409, "Завершённую запись нельзя отменить");
    }
    const now = new Date();
    const start = new Date(`${booking.visitDate}T${booking.visitTime}:00`);
    if (start.getTime() < now.getTime()) {
      throw new HttpError(409, "Время визита уже прошло");
    }
    const updated = updateBooking(booking.id, { status: "cancelled" });
    res.json({ booking: updated, message: "Запись отменена" });
  }),
);

/* ==========================================================================
   Админка: вход
   ========================================================================== */

app.post(
  "/api/admin/login",
  handle((req, res) => {
    const login = text(req.body?.login, 60).toLowerCase();
    const password = String(req.body?.password ?? "");
    const admin = db.prepare("SELECT * FROM admins WHERE login = ?").get(login);

    if (!admin || !verifyPassword(password, admin.password_hash)) {
      throw new HttpError(401, "Неверный логин или пароль");
    }

    const token = createToken();
    const expiresAt = new Date(Date.now() + ADMIN_TTL_MS).toISOString();
    db.prepare("INSERT INTO sessions (token, admin_id, expires_at) VALUES (?, ?, ?)").run(
      token,
      admin.id,
      expiresAt,
    );
    res.cookie(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_TTL_MS,
    });
    res.json({ login: admin.login });
  }),
);

app.post(
  "/api/admin/logout",
  handle((req, res) => {
    const token = parseCookies(req.headers.cookie)[ADMIN_COOKIE];
    if (token) deleteSession("sessions", token);
    res.clearCookie(ADMIN_COOKIE, { path: "/" });
    res.json({ ok: true });
  }),
);

app.get("/api/admin/me", requireAdmin, (req, res) => {
  res.json({ login: req.admin.login });
});

app.post(
  "/api/admin/password",
  requireAdmin,
  handle((req, res) => {
    const currentPassword = String(req.body?.currentPassword ?? "");
    const newPassword = String(req.body?.newPassword ?? "");
    if (newPassword.length < 6) {
      throw new HttpError(400, "Новый пароль должен быть не короче 6 символов");
    }
    const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.admin.id);
    if (!admin || !verifyPassword(currentPassword, admin.password_hash)) {
      throw new HttpError(400, "Текущий пароль неверный");
    }
    db.prepare("UPDATE admins SET password_hash = ? WHERE id = ?").run(
      hashPassword(newPassword),
      admin.id,
    );
    res.json({ ok: true, message: "Пароль обновлён" });
  }),
);

/* ==========================================================================
   Админка: сводка и записи
   ========================================================================== */

app.get("/api/admin/stats", requireAdmin, (_req, res) => {
  res.json(getStats());
});

app.get(
  "/api/admin/bookings",
  requireAdmin,
  handle((req, res) => {
    const status = text(req.query.status, 20);
    const date = text(req.query.date, 10);
    const query = text(req.query.query, 80);
    if (status && !BOOKING_STATUSES.includes(status)) {
      throw new HttpError(400, "Неизвестный статус заявки");
    }
    if (date && !isDate(date)) throw new HttpError(400, "Некорректная дата");
    res.json(listBookings({ status, date, query, limit: 500 }));
  }),
);

app.post(
  "/api/admin/bookings",
  requireAdmin,
  handle((req, res) => {
    const result = createBookingFromBody(req.body ?? {}, { admin: true });
    res.status(201).json({ booking: result.booking, message: result.message });
  }),
);

app.patch(
  "/api/admin/bookings/:id",
  requireAdmin,
  handle((req, res) => {
    const booking = findBookingById(req.params.id);
    if (!booking) throw new HttpError(404, "Запись не найдена");

    const body = req.body ?? {};
    const fields = {};
    if (body.status !== undefined) {
      if (!BOOKING_STATUSES.includes(body.status)) {
        throw new HttpError(400, "Неизвестный статус записи");
      }
      fields.status = body.status;
    }
    if (body.comment !== undefined) fields.comment = text(body.comment, 500);

    const visitDate = body.visitDate !== undefined ? text(body.visitDate, 10) : booking.visitDate;
    const visitTime = body.visitTime !== undefined ? text(body.visitTime, 5) : booking.visitTime;
    const masterId =
      body.masterId !== undefined
        ? body.masterId === null || body.masterId === "" || body.masterId === "any"
          ? null
          : Number(body.masterId)
        : booking.masterId;

    const rescheduling =
      visitDate !== booking.visitDate ||
      visitTime !== booking.visitTime ||
      Number(masterId) !== Number(booking.masterId);

    if (rescheduling) {
      if (!isDate(visitDate)) throw new HttpError(400, "Некорректная дата");
      if (!isTime(visitTime)) throw new HttpError(400, "Некорректное время");
      validateAvailabilityDate(visitDate);
      const start = timeToMinutes(visitTime);
      const end = start + (booking.durationMinutes || 60);
      if (start < WORK_START || end > WORK_END) {
        throw new HttpError(400, "Время вне рабочих часов");
      }

      let master = null;
      if (masterId !== null) {
        master = findMasterById(masterId);
        if (!master) throw new HttpError(400, "Мастер не найден");
      }
      const candidates = master ? [master] : listMasters();
      const dayBookings = listDayBookings(visitDate).filter(
        (row) => row.id !== booking.id,
      );
      const free = candidates.filter((row) =>
        masterIsFree(dayBookings, row.id, start, end),
      );
      if (!free.length) {
        throw new HttpError(
          409,
          "На это время мастер уже занят",
          ["На это время мастер уже занят. Выберите другое окно."],
        );
      }
      const assigned = master ?? free[0];
      fields.visitDate = visitDate;
      fields.visitTime = visitTime;
      fields.masterId = assigned.id;
      fields.masterName = assigned.name;
    }

    const updated = updateBooking(booking.id, fields);
    res.json({ booking: updated, message: "Запись обновлена" });
  }),
);

app.delete(
  "/api/admin/bookings/:id",
  requireAdmin,
  handle((req, res) => {
    if (!deleteBooking(req.params.id)) throw new HttpError(404, "Запись не найдена");
    res.json({ ok: true });
  }),
);

/* ==========================================================================
   Админка: услуги
   ========================================================================== */

function servicePayload(body, existing = null) {
  const title = text(body.title ?? existing?.title, 100);
  if (!title) throw new HttpError(400, "Укажите название услуги");
  const slugBase = text(body.slug ?? existing?.slug ?? title, 60);
  const slug = uniqueSlug("services", slugBase || title, existing?.id ?? null);
  const durationMinutes =
    Number(body.durationMinutes) ||
    (body.duration ? durationToMinutes(body.duration) : existing?.durationMinutes) ||
    60;
  const price = body.price !== undefined ? Number(body.price) || 0 : existing?.price ?? 0;
  return {
    slug,
    title,
    price,
    duration: text(body.duration, 40) || formatDuration(durationMinutes),
    durationMinutes,
    lead: text(body.lead ?? existing?.lead, 220),
    description: text(body.description ?? existing?.description, 2000),
    badge: text(body.badge ?? existing?.badge, 40),
    image: text(body.image ?? existing?.image, 300),
    items: body.items !== undefined ? itemList(body.items) : existing?.items ?? [],
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing?.isActive ?? true,
    sort: body.sort !== undefined ? Number(body.sort) || 0 : existing?.sort ?? 0,
  };
}

app.get("/api/admin/services", requireAdmin, (_req, res) => {
  res.json(listServices({ includeInactive: true }));
});

app.post(
  "/api/admin/services",
  requireAdmin,
  handle((req, res) => {
    const service = insertService(servicePayload(req.body ?? {}));
    res.status(201).json({ service });
  }),
);

app.patch(
  "/api/admin/services/:id",
  requireAdmin,
  handle((req, res) => {
    const existing = findServiceById(req.params.id);
    if (!existing) throw new HttpError(404, "Услуга не найдена");
    const service = updateService(
      req.params.id,
      servicePayload({ ...existing, ...req.body }, existing),
    );
    res.json({ service });
  }),
);

app.delete(
  "/api/admin/services/:id",
  requireAdmin,
  handle((req, res) => {
    if (!deleteService(req.params.id)) throw new HttpError(404, "Услуга не найдена");
    res.json({ ok: true });
  }),
);

/* ==========================================================================
   Админка: мастера
   ========================================================================== */

function masterPayload(body, existing = null) {
  const name = text(body.name ?? existing?.name, 80);
  if (!name) throw new HttpError(400, "Укажите имя мастера");
  const slug = uniqueSlug(
    "masters",
    text(body.slug ?? existing?.slug ?? name, 60) || name,
    existing?.id ?? null,
  );
  return {
    slug,
    name,
    role: text(body.role ?? existing?.role, 80),
    experience: text(body.experience ?? existing?.experience, 40),
    description: text(body.description ?? existing?.description, 1500),
    image: text(body.image ?? existing?.image, 300),
    isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing?.isActive ?? true,
    sort: body.sort !== undefined ? Number(body.sort) || 0 : existing?.sort ?? 0,
  };
}

app.get("/api/admin/masters", requireAdmin, (_req, res) => {
  res.json(listMasters({ includeInactive: true }));
});

app.post(
  "/api/admin/masters",
  requireAdmin,
  handle((req, res) => {
    const master = insertMaster(masterPayload(req.body ?? {}));
    res.status(201).json({ master });
  }),
);

app.patch(
  "/api/admin/masters/:id",
  requireAdmin,
  handle((req, res) => {
    const existing = findMasterById(req.params.id);
    if (!existing) throw new HttpError(404, "Мастер не найден");
    const master = updateMaster(
      req.params.id,
      masterPayload({ ...existing, ...req.body }, existing),
    );
    res.json({ master });
  }),
);

app.delete(
  "/api/admin/masters/:id",
  requireAdmin,
  handle((req, res) => {
    if (!deleteMaster(req.params.id)) throw new HttpError(404, "Мастер не найден");
    res.json({ ok: true });
  }),
);

/* ==========================================================================
   Админка: клиенты
   ========================================================================== */

app.get("/api/admin/clients", requireAdmin, (_req, res) => {
  res.json(listClients());
});

app.patch(
  "/api/admin/clients/:id",
  requireAdmin,
  handle((req, res) => {
    const client = findClientById(req.params.id);
    if (!client) throw new HttpError(404, "Клиент не найден");

    const body = req.body ?? {};
    const fields = {};
    if (body.name !== undefined) {
      const name = text(body.name, 60);
      if (name.length < 2) throw new HttpError(400, "Укажите имя");
      fields.name = name;
    }
    if (body.phone !== undefined) {
      const phone = text(body.phone, 25);
      if (digits(phone).length < 10) throw new HttpError(400, "Укажите телефон целиком");
      const existing = findClientByPhone(phone);
      if (existing && existing.id !== client.id) {
        throw new HttpError(409, "Этот телефон уже привязан к другому клиенту");
      }
      fields.phone = phone;
    }
    if (body.email !== undefined) {
      const email = text(body.email, 120);
      if (email && !isEmail(email)) throw new HttpError(400, "Проверьте адрес почты");
      const existing = email ? findClientByEmail(email) : null;
      if (existing && existing.id !== client.id) {
        throw new HttpError(409, "Эта почта уже привязана к другому клиенту");
      }
      fields.email = email;
    }
    if (body.birthday !== undefined) {
      const birthday = text(body.birthday, 10);
      if (birthday && !isDate(birthday)) throw new HttpError(400, "Проверьте дату рождения");
      fields.birthday = birthday;
    }
    if (body.notes !== undefined) fields.notes = text(body.notes, 500);
    if (body.password) {
      if (String(body.password).length < 6) {
        throw new HttpError(400, "Пароль должен быть не короче 6 символов");
      }
      setClientPassword(client.id, String(body.password));
    }

    const updated = updateClient(client.id, fields);
    res.json({
      client: {
        ...updated,
        loyalty: loyaltyForClient(updated.id),
      },
      message: "Клиент обновлён",
    });
  }),
);

app.delete(
  "/api/admin/clients/:id",
  requireAdmin,
  handle((req, res) => {
    if (!deleteClient(req.params.id)) throw new HttpError(404, "Клиент не найден");
    res.json({ ok: true });
  }),
);

/* ==========================================================================
   Админка: сообщения
   ========================================================================== */

app.get("/api/admin/messages", requireAdmin, (_req, res) => {
  res.json(listMessages());
});

app.patch(
  "/api/admin/messages/:id",
  requireAdmin,
  handle((req, res) => {
    const message = markMessage(req.params.id, Boolean(req.body?.isRead));
    if (!message) throw new HttpError(404, "Сообщение не найдено");
    res.json({ message });
  }),
);

app.delete(
  "/api/admin/messages/:id",
  requireAdmin,
  handle((req, res) => {
    if (!deleteMessage(req.params.id)) throw new HttpError(404, "Сообщение не найдено");
    res.json({ ok: true });
  }),
);

/* ==========================================================================
   Статика и ошибки
   ========================================================================== */

app.get(["/admin", "/admin/"], (_req, res) => {
  res.sendFile(ADMIN_PAGE);
});

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/") || req.path.startsWith("/admin")) return next();
    res.sendFile(path.join(DIST, "index.html"));
  });
}

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Метод не найден" });
});

app.use((error, _req, res, _next) => {
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Некорректный JSON в запросе" });
  }
  if (error instanceof HttpError) {
    return res.status(error.status).json({
      error: error.message,
      errors: error.errors.length ? error.errors : undefined,
    });
  }
  if (String(error?.message ?? "").includes("UNIQUE constraint failed")) {
    return res.status(409).json({ error: "Такая запись уже существует" });
  }
  console.error(error);
  res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Chop-Top API: http://127.0.0.1:${PORT}`);
  console.log(`Админка: http://127.0.0.1:${PORT}/admin`);
});
