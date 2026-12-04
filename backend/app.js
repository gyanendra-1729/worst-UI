const express = require('express')
const cors = require('cors')
const authRouter = require('./routers/authRouter')
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware')

const app = express()

app.use(cors())
app.use(express.json({ limit: '100kb' }))

app.get('/', (req, res) => {
  res.status(200).json({ message: 'Auth backend is running' })
})

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' })
})

app.use('/api/auth', authRouter)

app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app
