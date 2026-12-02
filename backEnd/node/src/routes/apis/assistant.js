const express = require('express')
const { rateLimit } = require('express-rate-limit')
const assistant = require('../../controllers/assistant/assistant')
const { optionalAuth } = require('../../middlewares/optionalAuth')

const router = express.Router()

const chatLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 12,
    message: { error: 'Too many chat requests. Wait a minute and try again.' }
})

router.post('/chat', chatLimit, express.json({ limit: '32mb' }), optionalAuth, assistant)

module.exports = router
