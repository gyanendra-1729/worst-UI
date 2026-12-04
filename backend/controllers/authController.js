const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { getJwtSecret, getJwtExpiresIn } = require('../config/jwt')
const {
  createUser,
  findUserByUsername,
  findUserByEmail,
  findUsersByIdentifier,
} = require('../models/userModel')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const SALT_ROUNDS = 10

function signToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username },
    getJwtSecret(),
    { expiresIn: getJwtExpiresIn() }
  )
}

function pickLoginField(body) {
  for (const field of ['identifier', 'username', 'email']) {
    const value = body[field]
    if (typeof value === 'string' && value.trim().length > 0) {
      return { field, value: value.trim() }
    }
  }
  return null
}

async function signup(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}
    const { username: rawUsername, email: rawEmail, password, confirmPassword } = body

    if (typeof rawUsername !== 'string' || rawUsername.trim().length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters long' })
    }

    const username = rawUsername.trim()
    if (username.length > 50) {
      return res.status(400).json({ error: 'Username must be at most 50 characters long' })
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' })
    }

    if (password.trim().length === 0) {
      return res.status(400).json({ error: 'Password cannot be blank' })
    }

    if (password.length > 128) {
      return res.status(400).json({ error: 'Password must be at most 128 characters long' })
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return res.status(400).json({ error: 'Passwords do not match' })
    }

    let email = null
    if (rawEmail !== undefined && rawEmail !== null) {
      if (typeof rawEmail !== 'string') {
        return res.status(400).json({ error: 'Invalid email address' })
      }
      const trimmedEmail = rawEmail.trim()
      if (trimmedEmail.length > 0) {
        if (trimmedEmail.length > 254 || !EMAIL_REGEX.test(trimmedEmail)) {
          return res.status(400).json({ error: 'Invalid email address' })
        }
        email = trimmedEmail.toLowerCase()
      }
    }

    if (findUserByUsername(username)) {
      return res.status(409).json({ error: 'Username is already taken' })
    }

    if (email && findUserByEmail(email)) {
      return res.status(409).json({ error: 'Email is already registered' })
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

    let user
    try {
      user = createUser({ username, email, passwordHash })
    } catch (err) {
      if (err && typeof err.message === 'string' && err.message.includes('UNIQUE constraint failed')) {
        return res.status(409).json({ error: 'Username or email already exists' })
      }
      throw err
    }

    const token = signToken(user)
    return res.status(201).json({
      message: 'User created successfully',
      token,
      user,
    })
  } catch (err) {
    return next(err)
  }
}

async function login(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}
    const loginField = pickLoginField(body)
    const { password } = body

    if (!loginField || typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'Username (or email) and password are required' })
    }

    let candidates
    if (loginField.field === 'email') {
      const byEmail = findUserByEmail(loginField.value)
      candidates = byEmail ? [byEmail] : []
    } else {
      candidates = findUsersByIdentifier(loginField.value)
    }

    let matchedUser = null
    for (const candidate of candidates) {
      if (await bcrypt.compare(password, candidate.passwordHash)) {
        matchedUser = candidate
        break
      }
    }

    if (!matchedUser) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const user = {
      id: matchedUser.id,
      username: matchedUser.username,
      email: matchedUser.email,
      createdAt: matchedUser.createdAt,
    }
    const token = signToken(user)

    return res.status(200).json({
      message: 'Login successful',
      token,
      user,
    })
  } catch (err) {
    return next(err)
  }
}

function getMe(req, res) {
  return res.status(200).json({ user: req.user })
}

module.exports = {
  signup,
  login,
  getMe,
}
