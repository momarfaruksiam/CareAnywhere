const bcrypt = require('bcrypt')
const User = require('../../models/userSchema')
const { setSession } = require('../../middlewares/optionalAuth')

module.exports = async function signIn(req, res) {
    const { email, password } = req.body ?? {}
    let user
    if (typeof email === 'string' && email.length <= 254 && typeof password === 'string' && Buffer.byteLength(password) <= 72) {
        user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password')
        if (user && await bcrypt.compare(password, user.password)) {
            setSession(res, user)
            return res.json({ success: true, message: 'Signed in.', data: { id: user.id, name: user.name, email: user.email } })
        }
    }
    return res.status(401).json({ success: false, message: 'Invalid email or password.' })
}
