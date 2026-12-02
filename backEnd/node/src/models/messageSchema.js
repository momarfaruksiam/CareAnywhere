const mongoose = require('mongoose')
const schema = new mongoose.Schema({
    chatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true },
    turnId: { type: String, required: true },
    part: { type: Number, default: 0, required: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: mongoose.Schema.Types.Mixed, required: true }
}, { timestamps: true })
schema.index({ chatId: 1, turnId: 1, role: 1, part: 1 }, { unique: true })
schema.index({ chatId: 1, createdAt: 1, _id: 1 })
module.exports = mongoose.model('Message', schema)
