const mongoose = require('mongoose')

module.exports = async function connectDatabase() {
    await mongoose.connect(process.env.CARE_ANYWHERE_MONDODB_URL, {
        dbName: 'CareAnywhere',
        serverSelectionTimeoutMS: 8000
    })
}
