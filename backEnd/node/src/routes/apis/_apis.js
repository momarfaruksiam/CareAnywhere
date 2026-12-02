const apis = require('express').Router()
const assistant = require('./assistant')

apis.use('/assistant', assistant)
apis.use('/auth', require('../authRoutes'))
apis.use('/chats', require('../chatRoutes'))

module.exports = apis
