function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` })
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON payload' })
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload too large' })
  }

  const rawStatus = err.status ?? err.statusCode
  const status = Number.isInteger(rawStatus) && rawStatus >= 400 ? rawStatus : 500
  if (status >= 500) {
    console.error(err)
    return res.status(500).json({ error: 'Internal server error' })
  }

  return res.status(status).json({ error: err.message || 'Request failed' })
}

module.exports = {
  notFoundHandler,
  errorHandler,
}
