import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(filename = process.env.JANSATHI_DB || fileURLToPath(new URL('../.runtime/jansathi.sqlite', import.meta.url))) {
  if (filename !== ':memory:') mkdirSync(dirname(resolve(filename)), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
  return db;
}

export function transaction(db, perform) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = perform();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
