const { describe, it, before, after, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const net = require('node:net')
const os = require('node:os')
const path = require('node:path')
const jwt = require('jsonwebtoken')

const app = require('../app')
const { getJwtSecret } = require('../config/jwt')
const { initDatabase, getDb, closeDatabase } = require('../db/database')
const { createUser, findUserByUsername } = require('../models/userModel')

let server
let baseUrl

before(async () => {
  process.env.JWT_SECRET = 'test-secret-key'
  initDatabase(':memory:')
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      baseUrl = `http://127.0.0.1:${port}`
      resolve()
    })
  })
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  closeDatabase()
})

beforeEach(() => {
  getDb().exec('DELETE FROM users')
})

async function request(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, options)
  const text = await res.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  return { status: res.status, body }
}

function postJson(path, payload, headers = {}) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  })
}

describe('Health & 404', () => {
  it('GET / and GET /api/health return 200', async () => {
    const root = await request('/')
    assert.equal(root.status, 200)
    assert.equal(root.body.message, 'Auth backend is running')

    const health = await request('/api/health')
    assert.equal(health.status, 200)
    assert.deepEqual(health.body, { status: 'ok' })
  })

  it('unknown route returns 404', async () => {
    const res = await request('/api/unknown')
    assert.equal(res.status, 404)
    assert.match(res.body.error, /Route not found/)
  })

  it('malformed JSON returns 400', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"username": ',
    })
    assert.equal(res.status, 400)
    assert.equal(res.body.error, 'Invalid JSON payload')
  })

  it('oversized JSON payload (>100kb) returns 413', async () => {
    const res = await postJson('/api/auth/signup', {
      username: 'oversize',
      password: 'a'.repeat(120 * 1024),
    })
    assert.equal(res.status, 413)
    assert.equal(res.body.error, 'Request payload too large')
  })

  it('responds to CORS preflight requests from Vite dev server', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type, Authorization',
      },
    })
    assert.equal(res.status, 204)
    assert.equal(res.headers.get('access-control-allow-origin'), '*')
  })
})

describe('POST /api/auth/signup', () => {
  it('creates a user with username and password and returns a valid JWT', async () => {
    const res = await postJson('/api/auth/signup', {
      username: '  Alice  ',
      password: 'password123',
    })

    assert.equal(res.status, 201)
    assert.equal(res.body.message, 'User created successfully')
    assert.ok(res.body.token)
    assert.equal(res.body.user.username, 'Alice')
    assert.equal(res.body.user.email, null)
    assert.equal(res.body.user.passwordHash, undefined)
    assert.equal(res.body.user.password_hash, undefined)

    const row = getDb().prepare('SELECT * FROM users WHERE id = ?').get(res.body.user.id)
    assert.ok(row.password_hash)
    assert.notEqual(row.password_hash, 'password123')
  })

  it('creates a user with email and matching confirmPassword', async () => {
    const res = await postJson('/api/auth/signup', {
      username: 'BobUser',
      email: 'BOB@Example.COM ',
      password: 'secret99',
      confirmPassword: 'secret99',
    })

    assert.equal(res.status, 201)
    assert.equal(res.body.user.email, 'bob@example.com')
  })

  it('rejects duplicate username case-insensitively with 409', async () => {
    await postJson('/api/auth/signup', { username: 'Alice', password: 'password123' })
    const dup = await postJson('/api/auth/signup', { username: 'alice', password: 'otherpassword' })

    assert.equal(dup.status, 409)
    assert.equal(dup.body.error, 'Username is already taken')
  })

  it('rejects duplicate email case-insensitively with 409', async () => {
    await postJson('/api/auth/signup', {
      username: 'userone',
      email: 'same@example.com',
      password: 'password123',
    })
    const dup = await postJson('/api/auth/signup', {
      username: 'usertwo',
      email: 'SAME@example.com',
      password: 'password123',
    })

    assert.equal(dup.status, 409)
    assert.equal(dup.body.error, 'Email is already registered')
  })

  it('validates invalid inputs cleanly', async () => {
    const empty = await postJson('/api/auth/signup', {})
    assert.equal(empty.status, 400)

    const shortUser = await postJson('/api/auth/signup', { username: ' ab ', password: 'password123' })
    assert.equal(shortUser.status, 400)

    const nonString = await postJson('/api/auth/signup', { username: 12345, password: 123456 })
    assert.equal(nonString.status, 400)

    const shortPass = await postJson('/api/auth/signup', { username: 'validuser', password: '123' })
    assert.equal(shortPass.status, 400)

    const mismatch = await postJson('/api/auth/signup', {
      username: 'validuser',
      password: 'password123',
      confirmPassword: 'different',
    })
    assert.equal(mismatch.status, 400)
    assert.equal(mismatch.body.error, 'Passwords do not match')

    const badEmail = await postJson('/api/auth/signup', {
      username: 'validuser',
      email: 'not-an-email',
      password: 'password123',
    })
    assert.equal(badEmail.status, 400)

    const blankPassword = await postJson('/api/auth/signup', {
      username: 'validuser',
      password: '      ',
    })
    assert.equal(blankPassword.status, 400)
    assert.equal(blankPassword.body.error, 'Password cannot be blank')

    const tooLongEmail = await postJson('/api/auth/signup', {
      username: 'validuser',
      email: `${'a'.repeat(250)}@example.com`,
      password: 'password123',
    })
    assert.equal(tooLongEmail.status, 400)
  })

  it('treats empty optional email string as null', async () => {
    const res = await postJson('/api/auth/signup', {
      username: 'BlankEmailUser',
      email: '   ',
      password: 'password123',
    })
    assert.equal(res.status, 201)
    assert.equal(res.body.user.email, null)
  })

  it('handles concurrent duplicate signups with 409 conflict', async () => {
    const [first, second] = await Promise.all([
      postJson('/api/auth/signup', { username: 'RaceUser', password: 'password123' }),
      postJson('/api/auth/signup', { username: 'raceuser', password: 'password123' }),
    ])
    const statuses = [first.status, second.status].sort((a, b) => a - b)
    assert.deepEqual(statuses, [201, 409])
  })
})

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await postJson('/api/auth/signup', {
      username: 'Charlie',
      email: 'charlie@example.com',
      password: 'myPassword1!',
    })
  })

  it('logs in with username and password', async () => {
    const res = await postJson('/api/auth/login', {
      username: 'charlie',
      password: 'myPassword1!',
    })
    assert.equal(res.status, 200)
    assert.ok(res.body.token)
    assert.equal(res.body.user.username, 'Charlie')
    assert.equal(res.body.user.passwordHash, undefined)
  })

  it('logs in with email or identifier', async () => {
    const byEmail = await postJson('/api/auth/login', {
      email: 'CHARLIE@example.com',
      password: 'myPassword1!',
    })
    assert.equal(byEmail.status, 200)

    const byIdentifier = await postJson('/api/auth/login', {
      identifier: 'charlie@example.com',
      password: 'myPassword1!',
    })
    assert.equal(byIdentifier.status, 200)
  })

  it('rejects wrong password or unknown user with 401', async () => {
    const wrongPass = await postJson('/api/auth/login', {
      username: 'Charlie',
      password: 'wrongPassword',
    })
    assert.equal(wrongPass.status, 401)
    assert.equal(wrongPass.body.error, 'Invalid credentials')

    const unknownUser = await postJson('/api/auth/login', {
      username: 'nobody',
      password: 'myPassword1!',
    })
    assert.equal(unknownUser.status, 401)
  })

  it('rejects missing credentials with 400', async () => {
    const res = await postJson('/api/auth/login', { username: '   ', password: '' })
    assert.equal(res.status, 400)
  })

  it('logs in via email when earlier username/identifier fields are empty strings', async () => {
    const res = await postJson('/api/auth/login', {
      identifier: '',
      username: '',
      email: 'charlie@example.com',
      password: 'myPassword1!',
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.user.username, 'Charlie')
  })

  it('resolves login cleanly when one user username matches another user email', async () => {
    await postJson('/api/auth/signup', {
      username: 'shared@example.com',
      password: 'passwordOne1',
    })
    await postJson('/api/auth/signup', {
      username: 'EmailOwner',
      email: 'shared@example.com',
      password: 'passwordTwo2',
    })

    const userALogin = await postJson('/api/auth/login', {
      username: 'shared@example.com',
      password: 'passwordOne1',
    })
    assert.equal(userALogin.status, 200)
    assert.equal(userALogin.body.user.username, 'shared@example.com')

    const userBByEmail = await postJson('/api/auth/login', {
      email: 'shared@example.com',
      password: 'passwordTwo2',
    })
    assert.equal(userBByEmail.status, 200)
    assert.equal(userBByEmail.body.user.username, 'EmailOwner')

    const userBByIdentifier = await postJson('/api/auth/login', {
      identifier: 'shared@example.com',
      password: 'passwordTwo2',
    })
    assert.equal(userBByIdentifier.status, 200)
    assert.equal(userBByIdentifier.body.user.username, 'EmailOwner')
  })
})

describe('GET /api/auth/me', () => {
  it('returns current user for valid token and rejects invalid tokens', async () => {
    const signup = await postJson('/api/auth/signup', {
      username: 'Dana',
      password: 'password123',
    })
    const token = signup.body.token

    const me = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    assert.equal(me.status, 200)
    assert.equal(me.body.user.username, 'Dana')

    const lowerCaseBearer = await request('/api/auth/me', {
      headers: { Authorization: `bearer ${token}` },
    })
    assert.equal(lowerCaseBearer.status, 200)
    assert.equal(lowerCaseBearer.body.user.username, 'Dana')

    const noHeader = await request('/api/auth/me')
    assert.equal(noHeader.status, 401)

    const badFormat = await request('/api/auth/me', {
      headers: { Authorization: `Token ${token}` },
    })
    assert.equal(badFormat.status, 401)

    const tampered = await request('/api/auth/me', {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    })
    assert.equal(tampered.status, 401)

    const expired = jwt.sign({ sub: signup.body.user.id, username: 'Dana' }, process.env.JWT_SECRET, {
      expiresIn: -10,
    })
    const expiredRes = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${expired}` },
    })
    assert.equal(expiredRes.status, 401)

    // User deleted from DB after token issued
    getDb().prepare('DELETE FROM users WHERE id = ?').run(signup.body.user.id)
    const deletedRes = await request('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    assert.equal(deletedRes.status, 401)
  })

  it('returns 500 instead of 401 when database lookup fails during auth', async () => {
    const signup = await postJson('/api/auth/signup', {
      username: 'DbErrUser',
      password: 'password123',
    })
    const token = signup.body.token

    closeDatabase()
    try {
      const originalConsoleError = console.error
      console.error = () => {}
      try {
        const res = await request('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        })
        assert.equal(res.status, 500)
        assert.equal(res.body.error, 'Internal server error')
      } finally {
        console.error = originalConsoleError
      }
    } finally {
      initDatabase(':memory:')
    }
  })
})

describe('JWT config & live server.js lifecycle', () => {
  it('requires JWT_SECRET in production mode', () => {
    const prevEnv = process.env.NODE_ENV
    const prevSecret = process.env.JWT_SECRET
    try {
      process.env.NODE_ENV = 'production'
      delete process.env.JWT_SECRET
      assert.throws(() => getJwtSecret(), /JWT_SECRET/)
    } finally {
      process.env.NODE_ENV = prevEnv
      process.env.JWT_SECRET = prevSecret
    }
  })

  it('boots server.js, handles auth requests, and shuts down promptly on SIGTERM', async () => {
    const freePort = await new Promise((resolve, reject) => {
      const probe = net.createServer()
      probe.listen(0, '127.0.0.1', () => {
        const { port } = probe.address()
        probe.close((err) => (err ? reject(err) : resolve(port)))
      })
    })

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-server-test-'))
    const tmpDbPath = path.join(tmpDir, 'live.sqlite')
    const serverPath = path.resolve(__dirname, '../server.js')

    const childEnv = {
      ...process.env,
      PORT: String(freePort),
      DB_PATH: tmpDbPath,
    }
    delete childEnv.JWT_SECRET
    delete childEnv.JWT_EXPIRES_IN

    const child = spawn(process.execPath, [serverPath], {
      cwd: path.resolve(__dirname, '..'),
      env: childEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString()
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })

    try {
      await new Promise((resolve, reject) => {
        const deadline = setTimeout(() => reject(new Error(`Server startup timeout. stderr=${stderr}`)), 5000)
        child.stdout.on('data', () => {
          if (stdout.includes(`http://localhost:${freePort}`)) {
            clearTimeout(deadline)
            resolve()
          }
        })
        child.on('exit', (code) => {
          clearTimeout(deadline)
          reject(new Error(`Server exited early with code ${code}. stderr=${stderr}`))
        })
      })

      const liveUrl = `http://127.0.0.1:${freePort}`
      const health = await fetch(`${liveUrl}/api/health`)
      assert.equal(health.status, 200)

      const signup = await fetch(`${liveUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'LiveUser', password: 'password123' }),
      })
      assert.equal(signup.status, 201)
      const signupBody = await signup.json()

      const me = await fetch(`${liveUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${signupBody.token}` },
      })
      assert.equal(me.status, 200)
      const meBody = await me.json()
      assert.equal(meBody.user.username, 'LiveUser')

      const shutDownStart = Date.now()
      const exitPromise = new Promise((resolve) => {
        child.once('exit', (code, signal) => resolve({ code, signal }))
      })
      child.kill('SIGTERM')
      const { code } = await exitPromise
      const elapsedMs = Date.now() - shutDownStart

      assert.equal(code, 0)
      assert.ok(elapsedMs < 2000, `Expected fast graceful shutdown, took ${elapsedMs}ms`)
      assert.equal(stderr, '')
    } finally {
      if (child.exitCode === null && child.signalCode === null) {
        child.kill('SIGKILL')
      }
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })
})

describe('File-backed SQLite persistence', () => {
  it('persists users across database close and reopen', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'auth-db-test-'))
    const tmpDbPath = path.join(tmpDir, 'test.sqlite')
    try {
      initDatabase(tmpDbPath)
      const created = createUser({
        username: 'PersistUser',
        email: 'persist@example.com',
        passwordHash: 'hashed-value',
      })
      assert.equal(created.username, 'PersistUser')

      closeDatabase()
      initDatabase(tmpDbPath)

      const loaded = findUserByUsername('persistuser')
      assert.ok(loaded)
      assert.equal(loaded.username, 'PersistUser')
      assert.equal(loaded.email, 'persist@example.com')
    } finally {
      closeDatabase()
      fs.rmSync(tmpDir, { recursive: true, force: true })
      initDatabase(':memory:')
    }
  })
})
