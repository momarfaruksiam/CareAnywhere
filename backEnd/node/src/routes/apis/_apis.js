const apis = require('express').Router()
const assistant = require('./assistant')

apis.use('/assistant', assistant)

module.exports = apis
