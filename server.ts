import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const DEFAULT_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '8732883493:AAEMxGa6eTVg39XnBB4Mjum9nHV2d16Tw0I';

interface UserSyncData {
  userId: string;
  chatId: string | number;
  botToken?: string;
  username?: string;
  firstName?: string;
  habits: any[];
  logs: Record<string, any>;
  remindersEnabled: boolean;
  lastReminderDate?: string;
  lastReminderTimeSlot?: string;
  notifiedTasks?: Record<string, boolean>; // key: `${habitId}_${date}_${time}`
  updatedAt: number;
}

const SYNC_FILE_PATH = path.join(process.cwd(), 'journey_sync_data.json');

// Load stored user data
let userStore: Record<string, UserSyncData> = {};
try {
  if (fs.existsSync(SYNC_FILE_PATH)) {
    const raw = fs.readFileSync(SYNC_FILE_PATH, 'utf-8');
    userStore = JSON.parse(raw);
  }
} catch (e) {
  console.error('Error loading sync data:', e);
}

function persistStore() {
  try {
    fs.writeFileSync(SYNC_FILE_PATH, JSON.stringify(userStore, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error saving sync data:', e);
  }
}

function getTodayKey(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function sendTelegramMessage(botToken: string, chatId: string | number, text: string, replyMarkup?: any) {
  const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
  const body: any = {
    chat_id: chatId,
    text,
    parse_mode: 'Markdown'
  };
  if (replyMarkup) {
    body.reply_markup = replyMarkup;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.description || `Telegram API Error (${res.status})`);
  }
  return data;
}

async function editTelegramMessage(botToken: string, chatId: string | number, messageId: number, text: string, replyMarkup?: any) {
  const url = `https://api.telegram.org/bot${botToken}/editMessageText`;
  const body: any = {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: 'Markdown'
  };
  if (replyMarkup) {
    body.reply_markup = replyMarkup;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return await res.json();
}

async function answerTelegramCallback(botToken: string, callbackQueryId: string, text: string, showAlert = false) {
  const url = `https://api.telegram.org/bot${botToken}/answerCallbackQuery`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      callback_query_id: callbackQueryId,
      text,
      show_alert: showAlert
    })
  });
}

function formatCheckInReminderMessage(userData: UserSyncData, appUrl: string) {
  const todayKey = getTodayKey();
  const habits = userData.habits || [];
  const logs = userData.logs || {};

  const todayHabits = habits.filter((h: any) => {
    if (h.archived) return false;
    if (h.date) return h.date === todayKey;
    return true;
  });

  const pendingHabits = todayHabits.filter((h: any) => {
    const logKey = `${h.id}_${todayKey}`;
    return logs[logKey]?.status !== 'done';
  });

  const doneCount = todayHabits.length - pendingHabits.length;

  let text = `👋 *Привет! Как проходит ваш день? Вы всё успели сделать?*\n\n`;
  const inlineKeyboard: any[] = [];

  if (pendingHabits.length === 0 && todayHabits.length > 0) {
    text += `🎉 *Отлично! Все задачи (${todayHabits.length}) на сегодня уже выполнены!* Вы молодец! ✨\n`;
  } else if (todayHabits.length === 0) {
    text += `У вас пока нет задач на сегодня. Откройте трекер, чтобы добавить новые цели и заботу о себе!\n`;
  } else {
    text += `Осталось невыполненных дел: *${pendingHabits.length}* из *${todayHabits.length}*:\n\n`;
    pendingHabits.forEach((h: any) => {
      const icon = h.icon || '💊';
      const timeNote = h.notes ? ` _(${h.notes})_` : '';
      text += `⏳ *${icon} ${h.title}*${timeNote}\n`;
      inlineKeyboard.push([
        {
          text: `✅ Отметить: ${h.title}`,
          callback_data: `done_${h.id}_${todayKey}`
        }
      ]);
    });
  }

  inlineKeyboard.push([
    { text: '🚀 Открыть трекер Journey', web_app: { url: appUrl } }
  ]);

  return {
    text,
    replyMarkup: { inline_keyboard: inlineKeyboard }
  };
}

function formatTodayTasksMessage(userData: UserSyncData, appUrl: string) {
  const todayKey = getTodayKey();
  const habits = userData.habits || [];
  const logs = userData.logs || {};

  const todayHabits = habits.filter((h: any) => {
    if (h.archived) return false;
    if (h.date) return h.date === todayKey;
    return true;
  });

  if (todayHabits.length === 0) {
    return {
      text: `📋 *Ваш план заботы на сегодня (${todayKey})*:\n\nУ вас пока нет активных задач.\nОткройте приложение Journey, чтобы добавить привычки и цели!`,
      replyMarkup: {
        inline_keyboard: [
          [{ text: '🚀 Открыть трекер Journey', web_app: { url: appUrl } }]
        ]
      }
    };
  }

  let text = `📋 *Ваш план заботы на сегодня (${todayKey})*:\n\n`;
  const inlineKeyboard: any[] = [];
  let pendingCount = 0;
  let doneCount = 0;

  todayHabits.forEach((h: any) => {
    const logKey = `${h.id}_${todayKey}`;
    const isDone = logs[logKey]?.status === 'done';
    const icon = h.icon || '💊';
    const timeNote = h.notes ? ` _(${h.notes})_` : '';

    if (isDone) {
      doneCount++;
      text += `✅ *${icon} ${h.title}*${timeNote} — _Выполнено_\n`;
    } else {
      pendingCount++;
      text += `⏳ *${icon} ${h.title}*${timeNote} — _Ожидает выполнения_\n`;
      // Add quick-complete button
      inlineKeyboard.push([
        {
          text: `✅ Отметить: ${h.title}`,
          callback_data: `done_${h.id}_${todayKey}`
        }
      ]);
    }
  });

  if (pendingCount === 0 && doneCount > 0) {
    text += `\n🎉 *Все запланированные задачи на сегодня выполнены!* Вы отлично справляетесь! ✨`;
  } else {
    text += `\n🎯 Осталось выполнить: *${pendingCount}* из *${todayHabits.length}*`;
  }

  inlineKeyboard.push([
    { text: '🚀 Открыть приложение Journey', web_app: { url: appUrl } }
  ]);

  return {
    text,
    replyMarkup: { inline_keyboard: inlineKeyboard }
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: AI Coach Advice
  app.post('/api/ai-coach', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.json({
          advice: 'Дисциплина создается небольшими регулярными шагами каждый день. Начните с самых простых привычек утром!'
        });
      }

      const ai = new GoogleGenAI({ apiKey });
      const { habits } = req.body;
      const habitTitles = (habits || []).map((h: any) => h.title).join(', ');

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Ты — элитный коуч по привычкам в Telegram Web App. Список текущих привычек пользователя: [${habitTitles}]. 
Дай короткий, вдохновляющий и практичный совет (2-3 предложения) на русском языке для укрепления ежедневной дисциплины и предотвращения выгорания.`,
      });

      const text = response.text || 'Делайте привычки легковыполнимыми в начале, чтобы закрепить нейронную цепочку!';
      res.json({ advice: text });
    } catch (err: any) {
      console.error('Gemini API Error:', err);
      res.json({
        advice: 'Фокусируйтесь не на результате, а на системе. 1% улучшений каждый день дает колоссальный результат за год!'
      });
    }
  });

  // API Route: Sync Tasks from WebApp to Server / Bot Cache
  app.post('/api/sync-tasks', (req, res) => {
    try {
      const { userId, chatId, botToken, username, firstName, habits, logs, remindersEnabled } = req.body;
      const effectiveId = String(chatId || userId || 'default_user');

      const existing: UserSyncData = userStore[effectiveId] || {
        userId: effectiveId,
        chatId: chatId || userId || '',
        botToken: botToken || undefined,
        username: undefined,
        firstName: undefined,
        remindersEnabled: true,
        habits: [],
        logs: {},
        updatedAt: Date.now()
      };

      userStore[effectiveId] = {
        ...existing,
        userId: effectiveId,
        chatId: chatId || existing.chatId || effectiveId,
        botToken: botToken || existing.botToken,
        username: username !== undefined ? username : existing.username,
        firstName: firstName !== undefined ? firstName : existing.firstName,
        habits: habits !== undefined ? habits : existing.habits,
        logs: logs !== undefined ? logs : existing.logs,
        remindersEnabled: remindersEnabled !== undefined ? remindersEnabled : existing.remindersEnabled,
        updatedAt: Date.now()
      };

      persistStore();
      res.json({ success: true, count: userStore[effectiveId].habits.length });
    } catch (e: any) {
      console.error('Sync Error:', e);
      res.status(500).json({ error: e.message });
    }
  });

  // API Route: Test Bot Token & Send Greeting
  app.post('/api/test-bot', async (req, res) => {
    const { botToken: customToken, chatId } = req.body;
    const effectiveToken = (customToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();

    if (!effectiveToken) {
      return res.status(400).json({
        success: false,
        error: 'Токен бота не указан. Вставьте токен от @BotFather (например: 123456789:ABCDefGHIjk).'
      });
    }

    try {
      // 1. Verify Bot Token via Telegram getMe
      const getMeRes = await fetch(`https://api.telegram.org/bot${effectiveToken}/getMe`);
      const getMeData = await getMeRes.json();

      if (!getMeRes.ok || !getMeData.ok) {
        return res.status(400).json({
          success: false,
          error: `Неверный токен бота (${getMeData.description || 'Unauthorized'}). Проверьте правильность токена из @BotFather.`
        });
      }

      const bot = getMeData.result;

      // Automatically setup webhook for this bot so it receives messages and button callbacks
      const appUrl = process.env.APP_URL || (req.protocol + '://' + req.get('host'));
      const webhookUrl = `${appUrl}/api/telegram-webhook`;
      try {
        await fetch(`https://api.telegram.org/bot${effectiveToken}/setWebhook?url=${encodeURIComponent(webhookUrl)}`);
      } catch (whErr) {
        console.error('Webhook set error:', whErr);
      }

      // 2. If Chat ID provided, try sending a live verification message
      let messageSent = false;
      let sendError: string | null = null;

      if (chatId) {
        try {
          await sendTelegramMessage(
            effectiveToken,
            chatId,
            `🤖 *Связь с ботом @${bot.username} успешно установлена!*\n\n` +
            `Теперь все ваши задачи из приложения Journey будут приходить сюда в виде напоминаний («Вы всё успели сделать?») с кнопками выполнения.\n\n` +
            `Напишите /today в чат, чтобы получить актуальный список задач на сегодня!`,
            {
              inline_keyboard: [
                [{ text: '🚀 Открыть приложение Journey', web_app: { url: appUrl } }]
              ]
            }
          );
          messageSent = true;
        } catch (mErr: any) {
          sendError = mErr.message;
        }
      }

      // Save token for user if chatId provided
      if (chatId && userStore[String(chatId)]) {
        userStore[String(chatId)].botToken = effectiveToken;
        persistStore();
      }

      res.json({
        success: true,
        bot,
        messageSent,
        sendError,
        message: messageSent
          ? `Бот @${bot.username} подключен! Тестовое сообщение отправлено в ваш чат.`
          : `Бот @${bot.username} валиден! Откройте диалог с @${bot.username} в Telegram и нажмите /start.`
      });
    } catch (err: any) {
      res.status(500).json({
        success: false,
        error: `Ошибка проверки бота: ${err.message}`
      });
    }
  });

  // API Route: Send direct Telegram reminder into chat
  app.post('/api/send-reminder', async (req, res) => {
    const { chatId, userId, customMessage, botToken: directToken, habits, logs } = req.body;
    const targetId = chatId || userId;

    const storedUser = targetId ? userStore[String(targetId)] : null;
    const botToken = (directToken || storedUser?.botToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();

    if (!botToken) {
      return res.status(400).json({
        success: false,
        error: 'Токен Telegram бота не настроен. Введите токен вашего бота от @BotFather в окне синхронизации.'
      });
    }

    if (!targetId) {
      return res.status(400).json({
        success: false,
        error: 'Telegram Chat ID не указан. Введите ваш Chat ID (можно узнать в боте @userinfobot) или запустите WebApp внутри Telegram.'
      });
    }

    const appUrl = process.env.APP_URL || (req.protocol + '://' + req.get('host'));
    const userData: UserSyncData = storedUser || {
      userId: String(targetId),
      chatId: targetId,
      botToken,
      habits: habits || [],
      logs: logs || {},
      remindersEnabled: true,
      updatedAt: Date.now()
    };

    if (habits) userData.habits = habits;
    if (logs) userData.logs = logs;

    try {
      if (customMessage) {
        const result = await sendTelegramMessage(botToken, targetId, customMessage, {
          inline_keyboard: [
            [{ text: '🚀 Открыть Journey', web_app: { url: appUrl } }]
          ]
        });
        return res.json({ success: true, result });
      }

      const { text, replyMarkup } = formatCheckInReminderMessage(userData, appUrl);
      const result = await sendTelegramMessage(botToken, targetId, text, replyMarkup);
      res.json({ success: true, result });
    } catch (err: any) {
      console.error('Error sending reminder:', err);
      let userFriendlyError = err.message;
      if (err.message.includes('chat not found')) {
        userFriendlyError = 'Чат не найден! Вы еще не нажали /start в диалоге со своим ботом. Откройте бота в Telegram, нажмите "Запустить" (/start) и попробуйте снова.';
      } else if (err.message.includes('bot was blocked')) {
        userFriendlyError = 'Бот заблокирован в вашем Telegram. Разблокируйте бота в чате и нажмите /start.';
      } else if (err.message.includes('Unauthorized')) {
        userFriendlyError = 'Неверный токен бота. Проверьте токен, полученный от @BotFather.';
      }
      res.status(400).json({ success: false, error: userFriendlyError });
    }
  });

  // API Route: Telegram Webhook Handler
  app.post('/api/telegram-webhook', async (req, res) => {
    try {
      const update = req.body;
      const appUrl = process.env.APP_URL || (req.protocol + '://' + req.get('host'));

      // 1. Handle Callback Queries (when user taps button like "Done")
      if (update && update.callback_query) {
        const cq = update.callback_query;
        const callbackId = cq.id;
        const data = cq.data || '';
        const chatId = cq.message?.chat?.id;
        const messageId = cq.message?.message_id;

        const userData = userStore[String(chatId)];
        const effectiveToken = userData?.botToken || process.env.TELEGRAM_BOT_TOKEN;

        if (data.startsWith('done_') && chatId && messageId && effectiveToken) {
          const parts = data.split('_');
          const habitId = parts[1];
          const dateKey = parts[2] || getTodayKey();

          if (userData) {
            const logKey = `${habitId}_${dateKey}`;
            userData.logs[logKey] = {
              habitId,
              date: dateKey,
              status: 'done',
              currentValue: 1,
              updatedAt: Date.now()
            };
            userData.updatedAt = Date.now();
            persistStore();

            await answerTelegramCallback(effectiveToken, callbackId, '✨ Отлично! Задача отмечена выполненной!');

            // Update chat message with refreshed list
            const { text, replyMarkup } = formatTodayTasksMessage(userData, appUrl);
            await editTelegramMessage(effectiveToken, chatId, messageId, `⏰ *Journey Care*\n\n${text}`, replyMarkup);
          } else {
            await answerTelegramCallback(effectiveToken, callbackId, 'Задача отмечена!');
          }
        }
        return res.sendStatus(200);
      }

      // 2. Handle Text Messages
      if (update && update.message && update.message.chat) {
        const chatId = update.message.chat.id;
        const text = (update.message.text || '').trim();
        const from = update.message.from || {};
        const userName = from.first_name || from.username || 'друг';

        // Auto-register or update user info
        if (!userStore[String(chatId)]) {
          userStore[String(chatId)] = {
            userId: String(chatId),
            chatId: chatId,
            username: from.username,
            firstName: from.first_name,
            habits: [
              {
                id: 'care_1',
                title: 'Morning medication',
                category: 'health',
                icon: '💊',
                color: '#10b981',
                timeOfDay: 'morning',
                targetCount: 1,
                unit: 'times',
                notes: 'Planned at 8:00 AM'
              },
              {
                id: 'care_2',
                title: 'Breakfast',
                category: 'personal',
                icon: '🍳',
                color: '#f59e0b',
                timeOfDay: 'morning',
                targetCount: 1,
                unit: 'times',
                notes: 'Planned at 8:15 AM'
              }
            ],
            logs: {},
            remindersEnabled: true,
            updatedAt: Date.now()
          };
          persistStore();
        } else {
          userStore[String(chatId)].chatId = chatId;
          if (from.username) userStore[String(chatId)].username = from.username;
          if (from.first_name) userStore[String(chatId)].firstName = from.first_name;
          persistStore();
        }

        const userData = userStore[String(chatId)];
        const effectiveToken = userData?.botToken || process.env.TELEGRAM_BOT_TOKEN;

        if (effectiveToken) {
          if (text.startsWith('/start')) {
            const { text: tasksText, replyMarkup } = formatTodayTasksMessage(userData, appUrl);
            const welcomeText = `👋 Привет, *${userName}*!\n\nЯ твой персональный ассистент *Journey*. Я буду напоминать тебе о приеме лекарств, процедурах и важных ежедневных привычках.\n\n${tasksText}`;
            await sendTelegramMessage(effectiveToken, chatId, welcomeText, replyMarkup);
          } else if (text.startsWith('/today') || text.startsWith('/tasks') || text.toLowerCase().includes('задач') || text.toLowerCase().includes('план')) {
            const { text: tasksText, replyMarkup } = formatTodayTasksMessage(userData, appUrl);
            await sendTelegramMessage(effectiveToken, chatId, tasksText, replyMarkup);
          } else if (text.startsWith('/remind') || text.toLowerCase().includes('напомни')) {
            const { text: tasksText, replyMarkup } = formatTodayTasksMessage(userData, appUrl);
            const reminderText = `🔔 *Напоминание о заботе:*\n\n${tasksText}`;
            await sendTelegramMessage(effectiveToken, chatId, reminderText, replyMarkup);
          } else if (text.startsWith('/help')) {
            const helpText = `ℹ️ *Команды Journey Bot*:\n\n` +
              `• /start — Начать работу и открыть трекер\n` +
              `• /today — Посмотреть задачи и привычки на сегодня\n` +
              `• /remind — Получить напоминание о текущих задачах\n` +
              `• /help — Справка по боту\n\n` +
              `Все изменения в Web App мгновенно синхронизируются с ботом!`;
            await sendTelegramMessage(effectiveToken, chatId, helpText, {
              inline_keyboard: [
                [{ text: '🚀 Открыть Journey', web_app: { url: appUrl } }]
              ]
            });
          }
        }
      }

      res.sendStatus(200);
    } catch (err) {
      console.error('Telegram Webhook Error:', err);
      res.sendStatus(200);
    }
  });

  // API Route: Setup Webhook automatically
  app.get('/api/setup-telegram-webhook', async (req, res) => {
    const customToken = req.query.token as string;
    const botToken = customToken || process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      return res.status(400).json({ error: 'TELEGRAM_BOT_TOKEN is missing' });
    }
    const host = process.env.APP_URL || (req.protocol + '://' + req.get('host'));
    const webhookUrl = `${host}/api/telegram-webhook`;
    
    try {
      const resp = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook?url=${encodeURIComponent(webhookUrl)}`);
      const data = await resp.json();
      res.json({ webhookUrl, telegramResponse: data });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Check Bot Status & Info
  app.get('/api/bot-info', async (req, res) => {
    const customToken = req.query.token as string;
    const botToken = (customToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
    if (!botToken) {
      return res.json({ configured: false, message: 'TELEGRAM_BOT_TOKEN is not set' });
    }
    try {
      const resp = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
      const data = await resp.json();
      if (data.ok) {
        res.json({ configured: true, bot: data.result });
      } else {
        res.json({ configured: false, error: data.description });
      }
    } catch (e: any) {
      res.json({ configured: false, error: e.message });
    }
  });

  // Periodic Exact-Time & Time-Slot Task Reminder Service (Runs every 10s)
  setInterval(async () => {
    const now = new Date();
    const currentHours = String(now.getHours()).padStart(2, '0');
    const currentMinutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${currentHours}:${currentMinutes}`;
    const todayKey = getTodayKey();
    const currentHour = now.getHours();

    for (const [id, userData] of Object.entries(userStore)) {
      const botToken = userData.botToken || DEFAULT_BOT_TOKEN;
      if (!botToken || !userData.remindersEnabled || !userData.chatId) continue;

      if (!userData.notifiedTasks) {
        userData.notifiedTasks = {};
      }

      const habits = userData.habits || [];
      const logs = userData.logs || {};
      const appUrl = process.env.APP_URL || 'https://t.me';

      for (const h of habits) {
        if (h.archived) continue;
        if (h.date && h.date !== todayKey) continue;

        const logKey = `${h.id}_${todayKey}`;
        const isDone = logs[logKey]?.status === 'done';
        if (isDone) continue;

        // Check exact task time e.g. "15:00" in h.dueTime, h.time, or extracted from h.notes
        let taskTime = h.dueTime || h.time || '';
        if (!taskTime && h.notes) {
          const match = h.notes.match(/(\d{1,2}:\d{2})/);
          if (match) taskTime = match[1].padStart(5, '0');
        }

        if (taskTime) {
          const normalizedTaskTime = taskTime.length === 4 ? `0${taskTime}` : taskTime;
          const notifyKey = `${h.id}_${todayKey}_${normalizedTaskTime}`;

          if (!userData.notifiedTasks[notifyKey] && currentTimeStr >= normalizedTaskTime) {
            // Send exact time reminder!
            try {
              const icon = h.icon || '⏰';
              const reminderText = `⏰ *Напоминание о задаче!*\n\nПора: *${icon} ${h.title}*\n📅 Время: \`${normalizedTaskTime}\`\n\n_Вы всё успели сделать?_`;
              const keyboard = {
                inline_keyboard: [
                  [{ text: `✅ Отметить: ${h.title}`, callback_data: `done_${h.id}_${todayKey}` }],
                  [{ text: '🚀 Открыть трекер задач', web_app: { url: appUrl } }]
                ]
              };
              await sendTelegramMessage(botToken, userData.chatId, reminderText, keyboard);
              userData.notifiedTasks[notifyKey] = true;
              persistStore();
              console.log(`[Reminder] Sent exact-time notification for task "${h.title}" to ${userData.chatId}`);
            } catch (e: any) {
              console.error(`Failed to send exact task reminder to ${userData.chatId}:`, e.message);
            }
          }
        }
      }
    }
  }, 10 * 1000);

  // Background Telegram Long Polling Service for automatic connection
  async function startTelegramPolling() {
    console.log('[Telegram Bot] Starting polling worker with default bot token...');
    let offset = 0;

    // Set Menu Button for default bot
    try {
      const appUrl = process.env.APP_URL || 'https://ais-dev-mfdjq5turz4uzv376idixs-47018656489.us-west1.run.app';
      await fetch(`https://api.telegram.org/bot${DEFAULT_BOT_TOKEN}/deleteWebhook`);
      await fetch(`https://api.telegram.org/bot${DEFAULT_BOT_TOKEN}/setChatMenuButton`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menu_button: {
            type: 'web_app',
            text: '📋 Открыть трекер',
            web_app: { url: appUrl }
          }
        })
      });
      console.log('[Telegram Bot] Menu button configured successfully.');
    } catch (e: any) {
      console.log('[Telegram Bot] Menu button setup note:', e.message);
    }

    while (true) {
      try {
        const resp = await fetch(
          `https://api.telegram.org/bot${DEFAULT_BOT_TOKEN}/getUpdates?offset=${offset}&timeout=15`,
          { signal: AbortSignal.timeout(20000) }
        );
        const data = await resp.json();

        if (data.ok && Array.isArray(data.result)) {
          const appUrl = process.env.APP_URL || 'https://ais-dev-mfdjq5turz4uzv376idixs-47018656489.us-west1.run.app';

          for (const update of data.result) {
            offset = update.update_id + 1;

            // Handle callback query (e.g. click "Done")
            if (update.callback_query) {
              const cq = update.callback_query;
              const callbackId = cq.id;
              const callbackData = cq.data || '';
              const chatId = cq.message?.chat?.id;

              if (callbackData.startsWith('done_') && chatId) {
                const parts = callbackData.split('_');
                const habitId = parts.slice(1, -1).join('_') || parts[1];
                const dateKey = parts[parts.length - 1] || getTodayKey();

                const userEntry = userStore[String(chatId)];
                if (userEntry) {
                  const logKey = `${habitId}_${dateKey}`;
                  userEntry.logs[logKey] = {
                    habitId,
                    date: dateKey,
                    status: 'done',
                    currentValue: 1,
                    updatedAt: Date.now()
                  };
                  persistStore();
                }

                await answerTelegramCallback(DEFAULT_BOT_TOKEN, callbackId, '✅ Задача выполнена! Отлично!', false);

                if (cq.message) {
                  try {
                    await editTelegramMessage(
                      DEFAULT_BOT_TOKEN,
                      chatId,
                      cq.message.message_id,
                      `${cq.message.text}\n\n✅ *Задача успешно отмечена выполненной!* ✨`,
                      {
                        inline_keyboard: [
                          [{ text: '🚀 Открыть трекер задач', web_app: { url: appUrl } }]
                        ]
                      }
                    );
                  } catch {}
                }
              }
            }

            // Handle web_app_data if sent via tg.sendData
            if (update.message && (update.message as any).web_app_data) {
              const wad = (update.message as any).web_app_data.data;
              const chatId = update.message.chat.id;
              try {
                const payload = JSON.parse(wad);
                const action = payload.action;
                const userEntry = userStore[String(chatId)];
                if (userEntry) {
                  const todayKey = getTodayKey();
                  if (action === 'add') {
                    const newId = `task_${Date.now()}`;
                    const dueTime = payload.due_time || '15:00';
                    userEntry.habits.push({
                      id: newId,
                      title: payload.text || 'Новая задача',
                      category: 'personal',
                      icon: '📌',
                      color: '#3b82f6',
                      timeOfDay: 'afternoon',
                      targetCount: 1,
                      unit: 'times',
                      createdDate: todayKey,
                      dueTime: dueTime,
                      notes: `В ${dueTime}`
                    });
                    persistStore();
                    await sendTelegramMessage(
                      DEFAULT_BOT_TOKEN,
                      chatId,
                      `✅ Задача *«${payload.text}»* добавлена на \`${dueTime}\`!`
                    );
                  } else if (action === 'done') {
                    const taskId = payload.task_id || payload.id;
                    const logKey = `${taskId}_${todayKey}`;
                    userEntry.logs[logKey] = {
                      habitId: taskId,
                      date: todayKey,
                      status: 'done',
                      currentValue: 1,
                      updatedAt: Date.now()
                    };
                    persistStore();
                    await sendTelegramMessage(
                      DEFAULT_BOT_TOKEN,
                      chatId,
                      `✅ Задача отмечена выполненной!`
                    );
                  } else if (action === 'delete') {
                    const taskId = payload.task_id || payload.id;
                    userEntry.habits = userEntry.habits.filter((h: any) => h.id !== taskId);
                    persistStore();
                    await sendTelegramMessage(
                      DEFAULT_BOT_TOKEN,
                      chatId,
                      `🗑 Задача удалена.`
                    );
                  }
                }
              } catch (e: any) {
                console.error('Failed to parse web_app_data:', e);
              }
            }

            // Handle text messages and commands
            if (update.message && update.message.text) {
              const msg = update.message;
              const chatId = msg.chat.id;
              const text = msg.text.trim();
              const firstName = msg.from?.first_name || 'друг';

              // Register or update user
              if (!userStore[String(chatId)]) {
                userStore[String(chatId)] = {
                  userId: String(chatId),
                  chatId: chatId,
                  botToken: DEFAULT_BOT_TOKEN,
                  username: msg.from?.username,
                  firstName: msg.from?.first_name,
                  habits: [],
                  logs: {},
                  remindersEnabled: true,
                  updatedAt: Date.now()
                };
                persistStore();
              } else {
                userStore[String(chatId)].botToken = DEFAULT_BOT_TOKEN;
              }

              const userData = userStore[String(chatId)];

              if (text.startsWith('/start')) {
                const welcomeText =
                  `👋 Привет, *${firstName}*!\n\n` +
                  `Я твой персональный трекер задач с напоминаниями.\n\n` +
                  `Нажми кнопку *«🚀 Открыть трекер»* ниже, чтобы добавлять задачи и настраивать время напоминания!\n\n` +
                  `Доступные команды:\n` +
                  `• \`/tasks\` — Список всех задач с номерами и статусом\n` +
                  `• \`/done <ID>\` — Отметить задачу выполненной (например \`/done 1\`)\n` +
                  `• \`/help\` — Справка по боту`;
                
                await sendTelegramMessage(DEFAULT_BOT_TOKEN, chatId, welcomeText, {
                  inline_keyboard: [
                    [{ text: '🚀 Открыть трекер задач', web_app: { url: appUrl } }]
                  ]
                });
              } else if (text.startsWith('/tasks')) {
                const habits = userData.habits || [];
                const logs = userData.logs || {};
                const todayKey = getTodayKey();

                if (habits.length === 0) {
                  await sendTelegramMessage(
                    DEFAULT_BOT_TOKEN,
                    chatId,
                    `📭 *Нет активных задач.* Нажмите «Открыть трекер», чтобы создать новую!`,
                    {
                      inline_keyboard: [
                        [{ text: '🚀 Открыть трекер задач', web_app: { url: appUrl } }]
                      ]
                    }
                  );
                } else {
                  // Sort: pending first, then by time
                  const sortedHabits = [...habits].sort((a, b) => {
                    const aLog = logs[`${a.id}_${todayKey}`]?.status === 'done';
                    const bLog = logs[`${b.id}_${todayKey}`]?.status === 'done';
                    if (aLog !== bLog) return aLog ? 1 : -1;
                    const aTime = (a as any).dueTime || '99:99';
                    const bTime = (b as any).dueTime || '99:99';
                    return aTime.localeCompare(bTime);
                  });

                  let msgText = `📋 *Ваш список задач:*\n\n`;
                  const inlineBtns: any[] = [];

                  sortedHabits.forEach((h, index) => {
                    const num = index + 1;
                    const logKey = `${h.id}_${todayKey}`;
                    const isDone = logs[logKey]?.status === 'done';
                    const taskTime = (h as any).dueTime || h.notes?.match(/(\d{1,2}:\d{2})/)?.[1];
                    const timeStr = taskTime ? ` | ⏰ \`${taskTime}\`` : '';

                    let statusStr = '⬜ Ожидает';
                    if (isDone) {
                      statusStr = '✅ Выполнено';
                    }

                    msgText += `🔹 *[#${num}]* ${h.icon || '📌'} *${h.title}*${timeStr}\n   Статус: _${statusStr}_\n\n`;

                    if (!isDone) {
                      inlineBtns.push([
                        {
                          text: `✅ Выполнить #${num}: ${h.title.slice(0, 18)}`,
                          callback_data: `done_${h.id}_${todayKey}`
                        }
                      ]);
                    }
                  });

                  inlineBtns.push([
                    { text: '🚀 Открыть трекер задач', web_app: { url: appUrl } }
                  ]);

                  msgText += `💡 _Чтобы отметить задачу, напишите \`/done <ID>\` (например \`/done 1\`) или нажмите кнопку ниже._`;

                  await sendTelegramMessage(DEFAULT_BOT_TOKEN, chatId, msgText, {
                    inline_keyboard: inlineBtns
                  });
                }
              } else if (text.startsWith('/done')) {
                const parts = text.split(' ').filter(Boolean);
                if (parts.length < 2) {
                  await sendTelegramMessage(
                    DEFAULT_BOT_TOKEN,
                    chatId,
                    `⚠️ Пожалуйста, укажите номер задачи. Например:\n\`/done 1\``
                  );
                } else {
                  const targetNum = parseInt(parts[1], 10);
                  const habits = userData.habits || [];
                  const todayKey = getTodayKey();

                  if (isNaN(targetNum) || targetNum < 1 || targetNum > habits.length) {
                    await sendTelegramMessage(
                      DEFAULT_BOT_TOKEN,
                      chatId,
                      `❌ Задача с номером *#${parts[1]}* не найдена. Посмотрите список задач через команду /tasks.`
                    );
                  } else {
                    const habit = habits[targetNum - 1];
                    const logKey = `${habit.id}_${todayKey}`;
                    userData.logs[logKey] = {
                      habitId: habit.id,
                      date: todayKey,
                      status: 'done',
                      currentValue: 1,
                      updatedAt: Date.now()
                    };
                    persistStore();

                    await sendTelegramMessage(
                      DEFAULT_BOT_TOKEN,
                      chatId,
                      `🎉 Задача *#${targetNum}* («${habit.title}») успешно отмечена выполненной! ✅`
                    );
                  }
                }
              } else if (text.startsWith('/remind') || text.toLowerCase().includes('напомни')) {
                const { text: tasksText, replyMarkup } = formatCheckInReminderMessage(userData, appUrl);
                await sendTelegramMessage(DEFAULT_BOT_TOKEN, chatId, tasksText, replyMarkup);
              } else if (text.startsWith('/help')) {
                const helpText =
                  `📖 *Справка по боту:*\\n\\n` +
                  `1. Нажмите кнопку *«🚀 Открыть трекер задач»* внизу экрана, чтобы открыть приложение.\\n` +
                  `2. В приложении добавляйте задачи и указывайте точное время напоминания.\\n` +
                  `3. В указанное время бот сам пришлет уведомление в этот чат с кнопкой быстрой отметки!\\n\\n` +
                  `🔹 *Команды чата:*\\n` +
                  `• \`/tasks\` — показать задачи с номерами, сроком и статусом\\n` +
                  `• \`/done 1\` — отметить задачу №1 выполненной\\n` +
                  `• \`/help\` — справка`;
                await sendTelegramMessage(DEFAULT_BOT_TOKEN, chatId, helpText, {
                  inline_keyboard: [
                    [{ text: '🚀 Открыть трекер задач', web_app: { url: appUrl } }]
                  ]
                });
              }
            }
          }
        }
      } catch (err: any) {
        // Sleep on connection error before retry
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  // Start polling in background
  startTelegramPolling();

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
