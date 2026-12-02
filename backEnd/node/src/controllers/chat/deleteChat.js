const mongoose = require('mongoose')
const Chat = require('../../models/chatSchema')
const Message = require('../../models/messageSchema')
module.exports = async function deleteChat(req, res) {
    const deleted = await mongoose.connection.transaction(async session => {
        const chat = await Chat.findOneAndDelete({ clientId: req.params.chatId, userId: req.user._id }, { session })
        if (!chat) return false
        await Message.deleteMany({ chatId: chat._id }, { session })
        return true
    })
    if (!deleted) return res.status(404).json({ success: false, message: 'Conversation not found.' })
    return res.json({ success: true, message: 'Conversation deleted.', data: {} })
}
