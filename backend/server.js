const path = require('node:path')
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true })

const app = require('./app')
const { getJwtSecret } = require('./config/jwt')
const { initDatabase, closeDatabase } = require('./db/database')

const PORT = Number(process.env.PORT) || 5000

// Fail fast in production if required secrets are missing
getJwtSecret()
initDatabase()

const server = app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`)
})

server.on('error', (err) => {
  console.error('Server error:', err.message)
  closeDatabase()
  process.exit(1)
})

let isShuttingDown = false

function shutdown() {
  if (isShuttingDown) return
  isShuttingDown = true

  const forceTimer = setTimeout(() => {
    server.closeAllConnections?.()
    closeDatabase()
    process.exit(0)
  }, 5000)
  forceTimer.unref()

  server.closeIdleConnections?.()
  server.close(() => {
    clearTimeout(forceTimer)
    closeDatabase()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
