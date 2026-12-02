const Chat = require('../../models/chatSchema')
module.exports = async function getChats(req, res) {
    const chats = await Chat.find({ userId: req.user._id }).sort({ updatedAt: -1 }).select('clientId title updatedAt').lean()
    res.json({ success: true, message: 'Conversations loaded.', data: chats.map(chat => ({ id: chat.clientId, title: chat.title, updatedAt: chat.updatedAt })) })
}
