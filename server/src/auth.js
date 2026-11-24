import crypto from "node:crypto";

/** Хеширование пароля администратора: scrypt + случайная соль. */
export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

/** Проверка пароля без утечки по времени сравнения. */
export function verifyPassword(password, stored) {
  if (typeof stored !== "string" || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  let expected;
  try {
    expected = Buffer.from(hash, "hex");
  } catch {
    return false;
  }
  const candidate = crypto.scryptSync(password, salt, 64);
  if (expected.length !== candidate.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function createToken() {
  return crypto.randomBytes(32).toString("hex");
}
