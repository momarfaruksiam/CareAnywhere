const Chat = require('../../models/chatSchema')
module.exports = async function renameChat(req, res) {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
    if (!title || title.length > 100) return res.status(400).json({ success: false, message: 'Enter a title of 1 to 100 characters.' })
    const chat = await Chat.findOneAndUpdate({ clientId: req.params.chatId, userId: req.user._id }, { title }, { returnDocument: 'after' })
    if (!chat) return res.status(404).json({ success: false, message: 'Conversation not found.' })
    return res.json({ success: true, message: 'Conversation renamed.', data: { id: chat.clientId, title: chat.title, updatedAt: chat.updatedAt } })
}
