const { getDb } = require('../db/database')

function toPublicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    email: row.email ?? null,
    createdAt: row.created_at,
  }
}

function toAuthUser(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    email: row.email ?? null,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
  }
}

function createUser({ username, email = null, passwordHash }) {
  const db = getDb()
  const stmt = db.prepare(`
    INSERT INTO users (username, email, password_hash)
    VALUES (?, ?, ?)
  `)
  const result = stmt.run(username, email, passwordHash)
  return findPublicUserById(Number(result.lastInsertRowid))
}

function findUserByUsername(username) {
  const db = getDb()
  const row = db
    .prepare('SELECT id, username, email, password_hash, created_at FROM users WHERE username = ?')
    .get(username)
  return toAuthUser(row)
}

function findUserByEmail(email) {
  const db = getDb()
  const row = db
    .prepare('SELECT id, username, email, password_hash, created_at FROM users WHERE email = ?')
    .get(email)
  return toAuthUser(row)
}

function findUserByIdentifier(identifier) {
  const db = getDb()
  const row = db
    .prepare(
      'SELECT id, username, email, password_hash, created_at FROM users WHERE username = ? OR email = ?'
    )
    .get(identifier, identifier)
  return toAuthUser(row)
}

function findUsersByIdentifier(identifier) {
  const db = getDb()
  const rows = db
    .prepare(
      'SELECT id, username, email, password_hash, created_at FROM users WHERE username = ? OR email = ?'
    )
    .all(identifier, identifier)
  return rows.map(toAuthUser)
}

function findPublicUserById(id) {
  const db = getDb()
  const row = db
    .prepare('SELECT id, username, email, created_at FROM users WHERE id = ?')
    .get(id)
  return toPublicUser(row)
}

module.exports = {
  createUser,
  findUserByUsername,
  findUserByEmail,
  findUserByIdentifier,
  findUsersByIdentifier,
  findPublicUserById,
}
