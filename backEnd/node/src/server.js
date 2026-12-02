require('dotenv').config()

const { STATUS_CODES } = require('node:http')
const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const helmet = require('helmet')
const routes = require('./routes/routes')
const connectDatabase = require('./config/database')
const { cookieName } = require('./middlewares/optionalAuth')

const app = express()

// Allowed origins
const allowedOrigins = [
    'http://localhost:5173',
    'https://careanywhere.netlify.app',
    process.env.CLIENT_URL?.trim().replace(/\/+$/, '')
].filter(Boolean)

// Middlewares
app.use(helmet())

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
    exposedHeaders: ['X-Conversation-Id']
}))

app.use(cookieParser())
app.use((req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    const origin = req.get('Origin')
    const accountRequest = req.path.startsWith('/api/v1/auth/')
    if ((accountRequest || req.cookies[cookieName]) && !allowedOrigins.includes(origin)) {
        return res.status(403).json({ success: false, message: 'This request origin is not allowed.' })
    }
    return next()
})
app.use(express.json({ limit: '32mb' }))
app.use(express.urlencoded({ extended: true }))

// Routes
app.use(routes)

// Server health check
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'CareAnywhere server is running'
    })
})

// Error handling middleware
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (res.destroyed) return

    const errorStatus = error.status || error.statusCode

    const status =
        Number.isInteger(errorStatus) &&
            errorStatus >= 400 &&
            errorStatus <= 599
            ? errorStatus
            : 500

    const message = STATUS_CODES[status] || 'Request failed'

    res.set('Cache-Control', 'no-store')

    res.status(status).json({
        success: false,
        message
    })
})

// Start server
const PORT = process.env.PORT || 5000

async function startServer() {
    if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
        throw new Error('Set JWT_SECRET to a random secret of at least 32 bytes.')
    }
    if (!process.env.CARE_ANYWHERE_MONDODB_URL) throw new Error('Set CARE_ANYWHERE_MONDODB_URL.')
    await connectDatabase()
    await Promise.all([
        require('./models/userSchema').init(),
        require('./models/chatSchema').init(),
        require('./models/messageSchema').init()
    ])
    app.listen(PORT, error => {
        if (error) {
            console.error('Could not start the CareAnywhere server:', error.code || 'listen failed')
            process.exit(1)
        }
        console.log(`Server is running on port ${PORT}`)
    })
}

startServer().catch(() => {
    console.error('Could not start CareAnywhere. Check MongoDB connectivity and required environment variables.')
    process.exit(1)
})
