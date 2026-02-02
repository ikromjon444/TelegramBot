const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true, // Emailni har doim kichik harfda saqlaydi
    trim: true       // Bo'shliqlarni olib tashlaydi
  },
  password: { 
    type: String, 
    required: true 
  },
  userId: { 
    type: String, 
    unique: true, 
    default: () => Math.random().toString(36).substring(2, 11) 
  }
});

module.exports = mongoose.model('User', UserSchema);