const mongoose = require('mongoose');

const VerifyCodeSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  code: { type: String, required: true },
  verified: { type: Boolean, default: false },
  expires: { type: Date, required: true }
});

module.exports = mongoose.model('VerifyCode', VerifyCodeSchema);
