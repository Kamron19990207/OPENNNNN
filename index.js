const { Telegraf, Markup } = require('telegraf');
const fs = require('fs');

const bot = new Telegraf("8974501345:AAHgfjp3Ern-k7YVBbe_XtLtL5XSV890ZDw");

// =====================
// CONFIG
// =====================
const ADMIN_IDS = [6816320197]; // o'zingni ID
const CHANNEL = { username: "Haydarovdan", link: "https://t.me/Haydarovdan" };
const VIP_GROUP = "https://t.me/+YOUR_VIP_GROUP";
const REF_THRESHOLD = 5;

// 🔥 FIX: DB FILE YO‘Q EDI
const DB_FILE = './db.json';

// =====================
// DB SAFE LOAD
// =====================
function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ users: {} }, null, 2));
  }

  const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

  if (!data.users) data.users = {};

  return data;
}

function saveDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// =====================
// SUB CHECK
// =====================
async function checkSub(ctx) {
  try {
    const res = await ctx.telegram.getChatMember(
      "@" + CHANNEL.username,
      ctx.from.id
    );

    return ['member', 'administrator', 'creator'].includes(res.status);
  } catch {
    return false;
  }
}

// =====================
// BUTTONS
// =====================
function subButtons() {
  return Markup.inlineKeyboard([
    [Markup.button.url("➕ Kanalga obuna bo'lish", CHANNEL.link)],
    [Markup.button.callback("🔄 Tekshirish", "check")]
  ]);
}

function mainMenu() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("🔗 Referral link", "my_link")],
    [Markup.button.callback("📊 Statistika", "my_stats")],
    [Markup.button.callback("👥 Referrallarim", "my_refs")]
  ]);
}

function adminMenu() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("👥 Users", "adm_users")],
    [Markup.button.callback("🏆 TOP 10", "adm_top")],
    [Markup.button.callback("📢 Broadcast", "adm_broadcast")],
    [Markup.button.callback("📊 Stats", "adm_stats")]
  ]);
}

function isAdmin(id) {
  return ADMIN_IDS.includes(id);
}

// =====================
// START
// =====================
bot.start(async (ctx) => {
  const db = loadDB();
  const userId = ctx.from.id;
  const ref = ctx.startPayload;

  const ok = await checkSub(ctx);

  if (!ok) {
    return ctx.reply("❌ Avval kanalga obuna bo'ling:", subButtons());
  }

  const isNew = !db.users[userId];

  if (isNew) {
    db.users[userId] = {
      id: userId,
      firstName: ctx.from.first_name || '',
      username: ctx.from.username || null,
      refCount: 0,
      refBy: null,
      joinedAt: new Date().toISOString(),
      vipGiven: false
    };

    // 🔥 FIXED REF SYSTEM
    const refId = Number(ref);

    if (ref && !isNaN(refId) && refId !== userId && db.users[refId]) {
      db.users[refId].refCount += 1;
      db.users[userId].refBy = refId;

      const inviter = db.users[refId];

      if (inviter.refCount === REF_THRESHOLD && !inviter.vipGiven) {
        inviter.vipGiven = true;

        try {
          await ctx.telegram.sendMessage(
            refId,
            `🎉 Siz ${REF_THRESHOLD} ta referral oldingiz!\n\nVIP:\n${VIP_GROUP}`
          );
        } catch {}
      }
    }

    saveDB(db);
  }

  const user = db.users[userId];

  const link =
    `https://t.me/${ctx.botInfo.username}?start=${userId}`;

  let msg =
    `✅ Xush kelibsiz, ${user.firstName}!\n\n` +
    `🔗 Link:\n${link}\n\n` +
    `👥 Ref: ${user.refCount}`;

  if (user.refCount >= REF_THRESHOLD) {
    msg += `\n\n🏆 VIP:\n${VIP_GROUP}`;
  } else {
    msg += `\n\n📌 VIP uchun: ${REF_THRESHOLD - user.refCount} ta qoldi`;
  }

  await ctx.reply(msg, mainMenu());
});

// =====================
// CHECK BUTTON
// =====================
bot.action("check", async (ctx) => {
  await ctx.answerCbQuery();

  const ok = await checkSub(ctx);

  if (!ok) {
    return ctx.reply("❌ Hali obuna emassiz!", subButtons());
  }

  await ctx.deleteMessage().catch(() => {});
  await ctx.reply("✅ Tasdiqlandi! /start bosing.");
});

// =====================
// STATS
// =====================
bot.action("my_stats", async (ctx) => {
  await ctx.answerCbQuery();

  const db = loadDB();
  const user = db.users[ctx.from.id];
  if (!user) return;

  const need = Math.max(0, REF_THRESHOLD - user.refCount);

  await ctx.reply(
    `📊 Statistika\n\n` +
    `👤 ${user.firstName}\n` +
    `👥 Ref: ${user.refCount}\n` +
    `🏆 VIP uchun: ${need}`
  );
});

// =====================
bot.launch();
console.log("BOT RUNNING...");