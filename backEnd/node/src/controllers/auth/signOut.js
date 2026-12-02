const { cookieName, cookieOptions } = require('../../middlewares/optionalAuth')
module.exports = function signOut(_req, res) {
    res.clearCookie(cookieName, cookieOptions())
    return res.json({ success: true, message: 'Signed out.', data: {} })
}
