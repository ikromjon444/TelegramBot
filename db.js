const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI) // hech qanday options kerak emas
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.log(err));

module.exports = mongoose;
