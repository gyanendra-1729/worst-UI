const fs = require('node:fs')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')

let db = null

function resolveDbPath(customPath) {
  const target = customPath || process.env.DB_PATH || path.join(__dirname, 'app.sqlite')
  if (target === ':memory:') {
    return ':memory:'
  }
  return path.isAbsolute(target)
    ? target
    : path.resolve(path.join(__dirname, '..'), target)
}

function initDatabase(customPath) {
  if (db) {
    db.close()
    db = null
  }

  const dbPath = resolveDbPath(customPath)
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  }

  db = new DatabaseSync(dbPath)
  db.exec('PRAGMA foreign_keys = ON;')
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;')
    db.exec('PRAGMA busy_timeout = 5000;')
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      email TEXT UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `)

  return db
}

function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.')
  }
  return db
}

function closeDatabase() {
  if (db) {
    db.close()
    db = null
  }
}

module.exports = {
  initDatabase,
  getDb,
  closeDatabase,
}
