require('dotenv').config()

const { STATUS_CODES } = require('node:http')
const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const helmet = require('helmet')
const routes = require('./routes/routes')

const app = express()

app.use(helmet())

app.use(cors({
    origin: [
        'http://localhost:5173',
        process.env.CLIENT_URL
    ],
    credentials: true
}))

app.use(routes)

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'CareAnywhere server is running'
    })
})

// Parser errors can contain part of the request body. Return only the status text.
app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error)
    if (res.destroyed) return

    const errorStatus = error.status || error.statusCode
    const status = Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus <= 599
        ? errorStatus
        : 500
    const message = STATUS_CODES[status] || 'Request failed'
    res.set('Cache-Control', 'no-store')
    res.status(status).type('html').send(`<!DOCTYPE html><html lang="en"><title>Error</title><body><pre>${message}</pre></body></html>`)
})

const PORT = process.env.PORT || 5000

app.listen(PORT, '0.0.0.0', error => {
    if (error) {
        console.error('Could not start the CareAnywhere server:', error.code || 'listen failed')
        process.exitCode = 1
        return
    }
    console.log(`Server is running on port ${PORT}`)
})
