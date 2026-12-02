const bcrypt = require('bcrypt')
const User = require('../../models/userSchema')
const { setSession } = require('../../middlewares/optionalAuth')

module.exports = async function signUp(req, res) {
    const { name, email, password, confirmPassword } = req.body ?? {}
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 ||
        normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
        typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72 ||
        password !== confirmPassword) {
        return res.status(400).json({ success: false, message: 'Enter a valid name and email and matching passwords of at least 8 characters (up to 72 bytes).' })
    }
    try {
        const user = await User.create({ name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 12) })
        setSession(res, user)
        return res.status(201).json({ success: true, message: 'Account created.', data: { id: user.id, name: user.name, email: user.email } })
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ success: false, message: 'An account with this email already exists.' })
        throw error
    }
}
