require('dotenv').config()

const { STATUS_CODES } = require('node:http')
const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const helmet = require('helmet')
const routes = require('./routes/routes')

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
    credentials: true
}))

app.use(express.json({ limit: '30mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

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

app.listen(PORT, error => {
    if (error) {
        console.error(
            'Could not start the CareAnywhere server:',
            error.code || 'listen failed'
        )

        process.exitCode = 1
        return
    }

    console.log(`Server is running on port ${PORT}`)
    console.log('Allowed origins:', allowedOrigins)
})
