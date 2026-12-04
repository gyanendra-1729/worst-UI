const jwt = require('jsonwebtoken')
const { getJwtSecret } = require('../config/jwt')
const { findPublicUserById } = require('../models/userModel')

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || typeof authHeader !== 'string') {
    return res.status(401).json({ error: 'Authorization token required' })
  }

  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim())
  if (!match) {
    return res.status(401).json({ error: 'Authorization token required' })
  }

  const token = match[1].trim()
  if (!token) {
    return res.status(401).json({ error: 'Authorization token required' })
  }

  let secret
  try {
    secret = getJwtSecret()
  } catch (err) {
    return next(err)
  }

  let payload
  try {
    payload = jwt.verify(token, secret)
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }

  const userId = Number(payload.sub)
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: 'Invalid or expired token' })
  }

  try {
    const user = findPublicUserById(userId)
    if (!user) {
      return res.status(401).json({ error: 'User no longer exists' })
    }

    req.user = user
    return next()
  } catch (err) {
    return next(err)
  }
}

module.exports = {
  requireAuth,
}
