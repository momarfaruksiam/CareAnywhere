module.exports = function getUser(req, res) {
    const { id, name, email } = req.user
    res.json({ success: true, message: 'Session restored.', data: { id, name, email } })
}
