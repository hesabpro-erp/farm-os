import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.FARM_DB || path.join(DB_DIR, 'farm.db');

fs.mkdirSync(DB_DIR, { recursive: true });
export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','agent','client')),
  job_title TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', photo TEXT NOT NULL DEFAULT '',
  staff_id INTEGER
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS staff (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, role TEXT NOT NULL,
  area TEXT NOT NULL, photo TEXT NOT NULL DEFAULT '', hired_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS plots (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, crop TEXT NOT NULL,
  area REAL NOT NULL, soil TEXT NOT NULL, irrigation TEXT NOT NULL, planted_day TEXT NOT NULL,
  harvest_day TEXT NOT NULL, status TEXT NOT NULL, photo TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS crops (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, name TEXT NOT NULL, plot_id INTEGER NOT NULL REFERENCES plots(id),
  planted_day TEXT NOT NULL, expected_day TEXT NOT NULL, area REAL NOT NULL, expected_tons REAL NOT NULL,
  actual_tons REAL NOT NULL DEFAULT 0, status TEXT NOT NULL, progress INTEGER NOT NULL DEFAULT 0, photo TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS herds (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, name TEXT NOT NULL,
  head INTEGER NOT NULL, location TEXT NOT NULL, health TEXT NOT NULL, vaccine_due TEXT NOT NULL,
  feed TEXT NOT NULL, photo TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
  plot_id INTEGER REFERENCES plots(id), herd_id INTEGER REFERENCES herds(id),
  staff_id INTEGER NOT NULL REFERENCES staff(id), kind TEXT NOT NULL, due_day TEXT NOT NULL,
  priority TEXT NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS inputs (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, kind TEXT NOT NULL,
  qty REAL NOT NULL, unit TEXT NOT NULL, unit_cost REAL NOT NULL, reorder_level REAL NOT NULL,
  supplier TEXT NOT NULL, photo TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS irrigation (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, plot_id INTEGER NOT NULL REFERENCES plots(id),
  source TEXT NOT NULL, method TEXT NOT NULL, hours REAL NOT NULL, last_run TEXT NOT NULL,
  next_run TEXT NOT NULL, status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pests (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, plot_id INTEGER NOT NULL REFERENCES plots(id),
  pest TEXT NOT NULL, severity TEXT NOT NULL, found_day TEXT NOT NULL, treatment TEXT NOT NULL, status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS harvest (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, crop TEXT NOT NULL, plot_id INTEGER NOT NULL REFERENCES plots(id),
  day TEXT NOT NULL, tons REAL NOT NULL, price_per_ton REAL NOT NULL, revenue REAL NOT NULL, status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS finance (
  id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, category TEXT NOT NULL,
  amount REAL NOT NULL, day TEXT NOT NULL, note TEXT NOT NULL DEFAULT ''
);
`;

export function one(sql, ...params) { return db.prepare(sql).get(...params); }
export function all(sql, ...params) { return db.prepare(sql).all(...params); }
export function run(sql, ...params) { return db.prepare(sql).run(...params); }

export function isSeeded() {
  try {
    const row = one("SELECT name FROM sqlite_master WHERE type='table' AND name='plots'");
    if (!row) return false;
    return one('SELECT count(*) AS n FROM plots').n > 0;
  } catch { return false; }
}
export function createSchema() { db.exec(SCHEMA); }
export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}
export function setSetting(key, value) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
}
