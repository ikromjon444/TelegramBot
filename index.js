require('dotenv').config();
const express = require('express');
const bcrypt = require('bcrypt');
const cors = require('cors');
const VerifyCode = require('./models/VerifyCode'); // 🔹 shu satr kerak

require('./db');
const User = require('./models/User');
const ResetCode = require('./models/ResetCode');
require('./telegram');

const app = express();
app.use(cors());
app.use(express.json());

// Register
app.post('/api/register', async (req,res)=>{
  const { email, password, verifyCode } = req.body;

  // 1️⃣ Verify code tekshirish
  const verify = await VerifyCode.findOne({ email, code: verifyCode });
  if(!verify) return res.status(400).json({ message:'Verify code noto‘g‘ri' });
  if(verify.expires < new Date()) return res.status(400).json({ message:'Verify code eskirgan' });

  // 2️⃣ User allaqachon mavjudligini tekshirish
  const existingUser = await User.findOne({ email });
  if(existingUser) return res.status(400).json({ message:'Email allaqachon mavjud' });

  // 3️⃣ Password hash va User yaratish
  const hash = await bcrypt.hash(password,10);
  await User.create({ email, password: hash });

  // 4️⃣ Verify code ni verified qilamiz
  await VerifyCode.updateOne({ email }, { verified:true });

  res.json({ success:true });
});


// Login
app.post('/api/login', async (req,res)=>{
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if(!user) return res.status(400).json({ message:'User yo‘q' });

  const ok = await bcrypt.compare(password, user.password);
  if(!ok) return res.status(400).json({ message:'Parol noto‘g‘ri' });

  res.json({ success:true });
});

// Reset password
// Reset password API
app.post('/api/reset', async (req, res) => {
  const { email, code, newPassword } = req.body;

  // 1️⃣ Email + code bo‘yicha tekshirish
  const reset = await ResetCode.findOne({ email, code });
  if (!reset) return res.status(400).json({ message: 'Code noto‘g‘ri yoki email mos emas' });

  // 2️⃣ Code muddati tekshirish
  if (reset.expires < new Date())
    return res.status(400).json({ message: 'Code eskirgan' });

  // 3️⃣ Passwordni hash qilib yangilash
  const hash = await bcrypt.hash(newPassword, 10);
  await User.updateOne({ email }, { password: hash });

  // 4️⃣ Reset code o‘chirib tashlash
  await ResetCode.deleteMany({ email });

  res.json({ success: true });
});

app.listen(process.env.PORT, ()=> console.log('🚀 Server running on port', process.env.PORT));