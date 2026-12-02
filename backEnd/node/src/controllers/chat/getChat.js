const Chat = require('../../models/chatSchema')
const Message = require('../../models/messageSchema')
const { readTurns } = require('./sendMessage')
module.exports = async function getChat(req, res) {
    const chat = await Chat.findOne({ clientId: req.params.chatId, userId: req.user._id }).lean()
    if (!chat) return res.status(404).json({ success: false, message: 'Conversation not found.' })
    const rows = await Message.find({ chatId: chat._id, part: 0 }).sort({ createdAt: 1, _id: 1 }).lean()
    const messages = await readTurns(rows)
    return res.json({ success: true, message: 'Conversation loaded.', data: {
        id: chat.clientId, title: chat.title, updatedAt: chat.updatedAt,
        conversation: messages.map(({ _id, role, content }) => ({ id: String(_id), role, content }))
    } })
}
