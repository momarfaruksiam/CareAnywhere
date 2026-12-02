const mongoose = require('mongoose')
const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    clientId: { type: String, required: true },
    title: { type: String, required: true }
}, { timestamps: true })
schema.index({ userId: 1, clientId: 1 }, { unique: true })
schema.index({ userId: 1, updatedAt: -1 })
module.exports = mongoose.model('Chat', schema)
