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
    'http://192.168.0.100:5173',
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
let startupStage = 'connecting to MongoDB'

async function startServer() {
    const problems = []
    if (Buffer.byteLength(process.env.JWT_SECRET?.trim() || '') < 32) {
        problems.push('Set JWT_SECRET to a random secret of at least 32 bytes.')
    }
    if (!process.env.CARE_ANYWHERE_MONDODB_URL?.trim()) {
        problems.push('Set CARE_ANYWHERE_MONDODB_URL to the MongoDB connection string.')
    }
    if (problems.length) {
        for (const problem of problems) console.error('CareAnywhere startup:', problem)
        process.exitCode = 1
        return
    }

    await connectDatabase()
    startupStage = 'initializing the CareAnywhere collections and indexes'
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

startServer().catch(error => {
    console.error(`CareAnywhere startup failed while ${startupStage}.`)
    if (error.code === 18) {
        console.error('MongoDB rejected the database credentials. Check the connection string in the service environment.')
    } else if (error.code === 13 || (error.code === 8000 && startupStage.startsWith('initializing'))) {
        console.error('Check that the database user can read, write, and create indexes in CareAnywhere.')
    } else if (error.name === 'MongooseServerSelectionError') {
        console.error('MongoDB was unreachable. Check the Atlas IP access list, cluster status, and connection string.')
    } else if (error.name === 'MongoParseError') {
        console.error('The MongoDB connection string has an invalid format.')
    } else {
        console.error('Check the MongoDB connection string and the database user’s access to CareAnywhere.')
    }
    process.exit(1)
})
