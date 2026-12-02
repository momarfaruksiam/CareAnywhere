const { optionalAuth } = require('./optionalAuth')
module.exports = function authenticate(req, res, next) {
    return optionalAuth(req, res, () => {
        if (req.user) return next()
        return res.status(401).json({ success: false, message: 'Sign in to access saved conversations.' })
    })
}
