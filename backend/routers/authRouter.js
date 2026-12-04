const express = require('express')
const { signup, login, getMe } = require('../controllers/authController')
const { requireAuth } = require('../middleware/authMiddleware')

const authRouter = express.Router()

authRouter.post('/signup', signup)
authRouter.post('/login', login)
authRouter.get('/me', requireAuth, getMe)

module.exports = authRouter
