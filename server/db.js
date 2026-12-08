import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = path.resolve(ROOT, process.env.DATA_DIR || 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
mkdirSync(UPLOAD_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'campus.db'));

const NOW = "(strftime('%Y-%m-%dT%H:%M:%fZ','now'))";

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL CHECK (length(trim(full_name)) >= 2),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','faculty','admin')),
  department TEXT DEFAULT '',
  campus_id TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW}
);

-- Password hashes live apart from profiles so they are never returned by profile queries.
CREATE TABLE IF NOT EXISTS credentials (
  user_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('session','reset')),
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  icon TEXT DEFAULT 'Package',
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK (length(trim(title)) >= 3 AND length(title) <= 140),
  item_type TEXT NOT NULL CHECK (item_type IN ('lost','found')),
  description TEXT NOT NULL CHECK (length(trim(description)) >= 10),
  identifying_details TEXT DEFAULT '',
  location TEXT NOT NULL CHECK (length(trim(location)) >= 2),
  event_date TEXT NOT NULL,
  contact_info TEXT NOT NULL CHECK (length(trim(contact_info)) >= 3),
  image_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','recovered')),
  is_flagged INTEGER NOT NULL DEFAULT 0,
  flag_reason TEXT DEFAULT '',
  flagged_by TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  admin_notes TEXT DEFAULT '',
  recovered_at TEXT,
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS claim_requests (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  claimant_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ownership_proof TEXT NOT NULL CHECK (length(trim(ownership_proof)) >= 10),
  contact_phone TEXT NOT NULL CHECK (length(trim(contact_phone)) >= 5),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  reviewer_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  reviewer_notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT ${NOW},
  updated_at TEXT NOT NULL DEFAULT ${NOW},
  UNIQUE (item_id, claimant_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system' CHECK (type IN ('approval','rejection','claim','recovery','fraud','system')),
  related_item_id TEXT REFERENCES items(id) ON DELETE SET NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed')),
  created_at TEXT NOT NULL DEFAULT ${NOW}
);

CREATE INDEX IF NOT EXISTS idx_items_status_type ON items(status, item_type);
CREATE INDEX IF NOT EXISTS idx_items_user_id ON items(user_id);
CREATE INDEX IF NOT EXISTS idx_claims_item_id ON claim_requests(item_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant_id ON claim_requests(claimant_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at);
`);

const BOOL_COLUMNS = ['is_active', 'is_flagged', 'is_read'];

function toRow(row) {
  if (!row) return null;
  const out = { ...row };
  for (const key of BOOL_COLUMNS) if (key in out) out[key] = Boolean(out[key]);
  return out;
}

const toSql = (v) => (typeof v === 'boolean' ? Number(v) : v ?? null);

export const all = (sql, ...params) => db.prepare(sql).all(...params.map(toSql)).map(toRow);
export const get = (sql, ...params) => toRow(db.prepare(sql).get(...params.map(toSql)));
export const run = (sql, ...params) => db.prepare(sql).run(...params.map(toSql));

// Table and column names passed to insert/update always come from server code, never from the client.
export function insert(table, values) {
  const row = { id: randomUUID(), ...values };
  const keys = Object.keys(row);
  run(
    `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`,
    ...keys.map((k) => row[k])
  );
  return get(`SELECT * FROM ${table} WHERE id = ?`, row.id);
}

export function update(table, id, values) {
  const keys = Object.keys(values);
  if (keys.length) {
    const touch = ['profiles', 'items', 'claim_requests'].includes(table) ? `, updated_at = ${NOW}` : '';
    run(
      `UPDATE ${table} SET ${keys.map((k) => `${k} = ?`).join(', ')}${touch} WHERE id = ?`,
      ...keys.map((k) => values[k]),
      id
    );
  }
  return get(`SELECT * FROM ${table} WHERE id = ?`, id);
}

export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const CATEGORIES = [
  ['Electronics', 'electronics', 'Laptops, phones, tablets, chargers, headphones, and calculators', 'Laptop'],
  ['ID Cards & Keys', 'id-cards-keys', 'Student/Faculty ID cards, smart cards, dorm keys, and keychains', 'KeyRound'],
  ['Bags & Backpacks', 'bags-backpacks', 'Backpacks, laptop sleeves, briefcases, and totes', 'Briefcase'],
  ['Books & Notes', 'books-notes', 'Textbooks, lab notebooks, binders, and lecture folders', 'BookOpen'],
  ['Accessories & Jewelry', 'accessories-jewelry', 'Watches, glasses, rings, water bottles, and umbrellas', 'Watch'],
  ['Clothing & Gear', 'clothing-gear', 'Jackets, hoodies, lab coats, sports equipment', 'Shirt'],
  ['Documents & Wallets', 'documents-wallets', 'Wallets, purses, transcripts, certificates, passports', 'Wallet'],
  ['Other', 'other', 'Miscellaneous campus belongings', 'Package'],
];

for (const [name, slug, description, icon] of CATEGORIES) {
  run(
    'INSERT OR IGNORE INTO categories (id, name, slug, description, icon) VALUES (?,?,?,?,?)',
    randomUUID(), name, slug, description, icon
  );
}
