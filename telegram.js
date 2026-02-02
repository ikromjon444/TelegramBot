const TelegramBot = require('node-telegram-bot-api');
const ResetCode = require('./models/ResetCode');
const VerifyCode = require('./models/VerifyCode');

const bot = new TelegramBot(process.env.BOT_TOKEN, { polling: true });

const chatSessions = {};

// ======================
// Kod generator (Rasmda 6 talik raqam)
// ======================
function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ======================
// DOIMIY PASTKI MENU (Reply Keyboard)
// ======================
const mainMenu = {
  reply_markup: {
    keyboard: [
      ['✅ Verify Email'],
      ['🔑 Reset Password'],
      ['🔄 Switch Account']
    ],
    resize_keyboard: true,
    persistent: true
  }
};

// ======================
// /start - Rasmning boshlanishi
// ======================
bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  delete chatSessions[chatId];

  const welcomeMsg = `👋 Welcome to Workify Bot!\nPlease select your account type:`;
  
  bot.sendMessage(chatId, welcomeMsg, {
    reply_markup: {
      inline_keyboard: [
        [{ text: "👨‍💻 I'm a Talent", callback_data: 'type_talent' }],
        [{ text: "🏢 I'm a Company", callback_data: 'type_company' }]
      ]
    }
  });
});

// ======================
// INLINE TUGMALAR ISHLOVCHISI
// ======================
bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const data = query.data;

  // 1. Account turi tanlanganda
  if (data === 'type_talent' || data === 'type_company') {
    chatSessions[chatId] = { step: 'waiting_email' };
    bot.sendMessage(chatId, "Please enter your registered Talent Email:");
  }

  // 2. Xabar ichidagi "Verify Email" bosilganda
  if (data === 'verify_now') {
    const session = chatSessions[chatId];
    if (session && session.email) {
      await sendVerificationCode(chatId, session.email);
    } else {
      bot.sendMessage(chatId, "Avval email kiriting!");
    }
  }

  // 3. Switch Account (Logout)
  if (data === 'logout_action') {
    delete chatSessions[chatId];
    bot.sendMessage(chatId, "🚪 Logged out successfully. Type /start to link a new account.", mainMenu);
  }

  bot.answerCallbackQuery(query.id);
});

// ======================
// MATNLI XABARLAR (Email va Menyu)
// ======================
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;

  if (!text || text.startsWith('/')) return;

  // --- ASOSIY PASTKI MENU LOGIKASI ---
  if (text === '✅ Verify Email') {
    const session = chatSessions[chatId];
    if (session && session.email) {
        await sendVerificationCode(chatId, session.email);
    } else {
        chatSessions[chatId] = { step: 'verify_email_input' };
        bot.sendMessage(chatId, "📧 Emailingizni kiriting:");
    }
    return;
  }

  if (text === '🔑 Reset Password') {
    chatSessions[chatId] = { step: 'reset_password_input' };
    return bot.sendMessage(chatId, '📧 Emailingizni kiriting:');
  }

  if (text === '🔄 Switch Account') {
    delete chatSessions[chatId];
    return bot.sendMessage(chatId, "🚪 Logged out successfully. Type /start to link a new account.", mainMenu);
  }

  // --- QADAMMA-QADAM INPUTLAR ---
  const session = chatSessions[chatId];
  if (!session) return;

  // 1. /start dan keyingi email kiritish (Rasmda ko'rsatilgan qism)
  if (session.step === 'waiting_email') {
    const email = text.toLowerCase();
    session.email = email;
    session.step = 'linked';

    bot.sendMessage(chatId, `✅ Your talent account (${email}) is now linked!`, {
      reply_markup: {
        inline_keyboard: [
          [{ text: "📩 Verify Email", callback_data: 'verify_now' }],
          [{ text: "🔄 Switch Account (Logout)", callback_data: 'logout_action' }]
        ]
      }
    });
    // Pastki menyuni ham chiqarish
    bot.sendMessage(chatId, "Asosiy menyu faollashdi:", mainMenu);
  }

  // 2. Verify Email inputi (Reply menyudan kelganda)
  if (session.step === 'verify_email_input') {
    await sendVerificationCode(chatId, text);
  }

  // 3. Reset Password inputi
  if (session.step === 'reset_password_input') {
    const code = generateCode();
    await ResetCode.create({
      email: text.toLowerCase(),
      code,
      expires: new Date(Date.now() + 5 * 60 * 1000)
    });
    delete chatSessions[chatId];
    bot.sendMessage(chatId, `🔑 Reset code: ${code}\n⏱ 5 daqiqa amal qiladi`, mainMenu);
  }
});

// ======================
// TASDIQLASH KODINI YUBORISH FUNKSIYASI
// ======================
async function sendVerificationCode(chatId, email) {
  const code = generateCode();
  
  await VerifyCode.findOneAndUpdate(
    { email: email.toLowerCase() },
    { code, verified: false, expires: new Date(Date.now() + 5 * 60 * 1000) },
    { upsert: true }
  );

  const msgText = `Your talent verification code:\n\n${code}\n\n⌛ Valid for 5 minutes.`;
  
  return bot.sendMessage(chatId, msgText, mainMenu);
}

module.exports = bot;