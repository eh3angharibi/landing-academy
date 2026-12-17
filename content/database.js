import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import defaults from "./site.json";

let database;

export function getDatabase() {
  if (database) return database;
  const path = resolve(/* turbopackIgnore: true */ process.env.CMS_DB_PATH || ".cms/site.sqlite");
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path, { timeout: 5000 });
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS content (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        revision INTEGER NOT NULL,
        document TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        credential_hash TEXT NOT NULL,
        expires INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS login_attempts (
        bucket INTEGER PRIMARY KEY,
        attempts INTEGER NOT NULL
      ) STRICT;
    `);
    db.prepare("INSERT OR IGNORE INTO content VALUES (1, 0, ?)").run(JSON.stringify(defaults));
  } catch (error) {
    db.close();
    throw error;
  }
  database = db;
  return database;
}

export function readPublishedContent() {
  const { revision, document } = getDatabase().prepare("SELECT revision, document FROM content WHERE id = 1").get();
  const content = JSON.parse(document);
  content.pages ??= defaults.pages ?? [];
  return { revision, content };
}

export function publishContent(content, revision) {
  const { changes } = getDatabase().prepare(
    "UPDATE content SET revision = revision + 1, document = ? WHERE id = 1 AND revision = ?",
  ).run(JSON.stringify(content), revision);
  return changes === 1;
}
