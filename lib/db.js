import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';

const globalForDb = globalThis;

function init() {
  const dir = path.join(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'app.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('owner','manager','worker')),
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      day TEXT NOT NULL,
      check_in_at TEXT NOT NULL,
      check_in_lat REAL, check_in_lng REAL,
      check_out_at TEXT,
      check_out_lat REAL, check_out_lng REAL,
      forced_by INTEGER REFERENCES users(id),
      UNIQUE (user_id, day)
    );
    CREATE TABLE IF NOT EXISTS pings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attendance_id INTEGER NOT NULL REFERENCES attendance(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      status TEXT NOT NULL CHECK (status IN ('ok','off')),
      lat REAL, lng REAL, accuracy REAL,
      at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_pings_att ON pings(attendance_id, at);
  `);

  const count = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  if (count === 0) {
    const username = process.env.OWNER_USERNAME || 'owner';
    const password = process.env.OWNER_PASSWORD || 'ChangeMe123';
    db.prepare(
      'INSERT INTO users (name, username, password_hash, role) VALUES (?,?,?,?)'
    ).run(process.env.OWNER_NAME || 'Owner', username, bcrypt.hashSync(password, 10), 'owner');
    console.log(`[setup] Owner account created: ${username}`);
  }
  return db;
}

export function getDb() {
  if (!globalForDb.__attDb) globalForDb.__attDb = init();
  return globalForDb.__attDb;
}
