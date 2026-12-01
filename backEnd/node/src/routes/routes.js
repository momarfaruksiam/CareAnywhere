const routes = require('express').Router()
const apis = require('./apis/_apis')

routes.use('/api/v1', apis)

module.exports = routes
