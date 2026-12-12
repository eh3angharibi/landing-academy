import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { getDatabase } from "./database";

export const sessionSeconds = 8 * 60 * 60;
const attemptWindow = 60;
const keyPattern = /^[a-f0-9]{64}$/;
const digest = (value) => createHash("sha256").update(value).digest("hex");

export function getAuthConfig() {
  const { CMS_ORIGIN, CMS_ACCESS_KEY_HASH: credentialHash } = process.env;
  if (!keyPattern.test(credentialHash ?? "")) return null;
  try {
    const url = new URL(CMS_ORIGIN);
    if (url.origin !== CMS_ORIGIN) return null;
    const secure = url.protocol === "https:";
    if (!secure && (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) return null;
    return { origin: url.origin, secure, credentialHash, cookieName: secure ? "__Host-academy-cms" : "academy-cms" };
  } catch {
    return null;
  }
}

export function checkKey(config, key) {
  return typeof key === "string" && keyPattern.test(key)
    && timingSafeEqual(Buffer.from(digest(key), "hex"), Buffer.from(config.credentialHash, "hex"));
}

export function allowLoginAttempt() {
  const bucket = Math.floor(Date.now() / 1000 / attemptWindow);
  const db = getDatabase();
  db.prepare("DELETE FROM login_attempts WHERE bucket < ?").run(bucket);
  return Boolean(db.prepare(`
    INSERT INTO login_attempts VALUES (?, 1)
    ON CONFLICT(bucket) DO UPDATE SET attempts = attempts + 1 WHERE attempts < 12 RETURNING attempts
  `).get(bucket));
}

export function startSession(config) {
  const token = randomBytes(32).toString("hex");
  const now = Math.floor(Date.now() / 1000);
  const db = getDatabase();
  db.prepare("DELETE FROM sessions WHERE expires <= ? OR credential_hash <> ?").run(now, config.credentialHash);
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(digest(token), config.credentialHash, now + sessionSeconds);
  return token;
}

export function hasSession(config, token) {
  return keyPattern.test(token ?? "") && Boolean(getDatabase().prepare(
    "SELECT 1 FROM sessions WHERE token_hash = ? AND credential_hash = ? AND expires > ?",
  ).get(digest(token), config.credentialHash, Math.floor(Date.now() / 1000)));
}

export function endSession(token) {
  if (keyPattern.test(token ?? "")) getDatabase().prepare("DELETE FROM sessions WHERE token_hash = ?").run(digest(token));
}
