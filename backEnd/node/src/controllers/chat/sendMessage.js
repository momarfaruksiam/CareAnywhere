const mongoose = require('mongoose')
const Chat = require('../../models/chatSchema')
const Message = require('../../models/messageSchema')

async function readTurns(messages, session) {
    const users = messages.filter(message => message.role === 'user')
    if (!users.length) return messages
    const query = Message.find({
        chatId: users[0].chatId,
        turnId: { $in: users.map(message => message.turnId) },
        role: 'user',
        part: { $gt: 0 }
    }).sort({ part: 1 })
    if (session) query.session(session)
    const continuations = await query.lean()
    const byTurn = new Map(users.map(message => [message.turnId, message]))
    for (const part of continuations) byTurn.get(part.turnId).content.push(...part.content)
    return messages
}

async function startTurn(user, clientId, turnId, content, title, continueChat) {
    return mongoose.connection.transaction(async session => {
        const chat = await Chat.findOneAndUpdate(
            { userId: user._id, clientId },
            { $setOnInsert: { title } },
            { upsert: !continueChat, returnDocument: 'after', session }
        )
        if (!chat) return null
        const key = { chatId: chat._id, turnId }
        const existing = await Message.findOne({ ...key, role: 'user', part: 0 }).session(session).lean()
        if (!existing) {
            // Split large uploads across BSON documents while keeping one logical message.
            const groups = [[]]
            let bytes = 0
            for (const block of content) {
                const blockBytes = Buffer.byteLength(JSON.stringify(block))
                if (bytes + blockBytes > 12 * 1024 * 1024 && bytes) {
                    groups.push([])
                    bytes = 0
                }
                groups.at(-1).push(block)
                bytes += blockBytes
            }
            await Message.insertMany(groups.map((group, part) => ({
                ...key, role: 'user', part, content: group
            })), { session })
        }
        const previous = await Message.findOne({ ...key, role: 'assistant', part: 0 }).session(session).lean()
        const history = await Message.find({ chatId: chat._id, turnId: { $ne: turnId }, part: 0 })
            .sort({ createdAt: -1, _id: -1 }).limit(19).session(session).lean()
        return { chat, key, previous, history: await readTurns(history.reverse(), session) }
    })
}

async function finishTurn(turn, content) {
    await mongoose.connection.transaction(async session => {
        const chat = await Chat.findOneAndUpdate(
            { _id: turn.chat._id, userId: turn.chat.userId },
            { $set: { updatedAt: new Date() } },
            { session }
        )
        if (!chat) throw new Error('Conversation was deleted.')
        await Message.updateOne({ ...turn.key, role: 'assistant', part: 0 }, { $setOnInsert: { content } }, { upsert: true, session })
    })
}

module.exports = { startTurn, finishTurn, readTurns }
