const jwt = require('jsonwebtoken')
const User = require('../models/userSchema')
const cookieName = 'careanywhere_session'
const lifetime = 7 * 24 * 60 * 60 * 1000

function cookieOptions() {
    const secure = process.env.NODE_ENV === 'production'
    return { httpOnly: true, secure, sameSite: secure ? 'none' : 'lax', partitioned: secure, path: '/' }
}

function setSession(res, user) {
    const token = jwt.sign({}, process.env.JWT_SECRET, { algorithm: 'HS256', subject: String(user._id), expiresIn: lifetime / 1000 })
    res.cookie(cookieName, token, { ...cookieOptions(), maxAge: lifetime })
}

async function optionalAuth(req, res, next) {
    req.user = null
    if (!req.cookies[cookieName]) return next()
    let userId
    try {
        userId = jwt.verify(req.cookies[cookieName], process.env.JWT_SECRET, { algorithms: ['HS256'] }).sub
    } catch {
        res.clearCookie(cookieName, cookieOptions())
        return res.status(401).json({ success: false, message: 'Your session expired. Sign in again.' })
    }
    if (/^[a-f0-9]{24}$/i.test(userId)) req.user = await User.findById(userId)
    if (req.user) return next()
    res.clearCookie(cookieName, cookieOptions())
    return res.status(401).json({ success: false, message: 'Your session expired. Sign in again.' })
}

module.exports = { optionalAuth, setSession, cookieOptions, cookieName }
