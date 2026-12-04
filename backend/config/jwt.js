const DEV_FALLBACK_SECRET = 'dev-secret-change-me-in-production'

function getJwtSecret() {
  const secret = typeof process.env.JWT_SECRET === 'string' ? process.env.JWT_SECRET.trim() : ''
  if (secret) {
    return secret
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production')
  }

  return DEV_FALLBACK_SECRET
}

function getJwtExpiresIn() {
  const expiresIn =
    typeof process.env.JWT_EXPIRES_IN === 'string' ? process.env.JWT_EXPIRES_IN.trim() : ''
  return expiresIn || '7d'
}

module.exports = {
  getJwtSecret,
  getJwtExpiresIn,
}
