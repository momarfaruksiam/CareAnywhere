const mongoose = require('mongoose')
const schema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false }
}, { timestamps: true })
module.exports = mongoose.model('User', schema)
