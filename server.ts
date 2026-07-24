import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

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

  // API Route: Telegram Webhook Handler
  app.post('/api/telegram-webhook', async (req, res) => {
    try {
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      const appUrl = process.env.APP_URL || (req.protocol + '://' + req.get('host'));

      const update = req.body;
      if (update && update.message && update.message.chat) {
        const chatId = update.message.chat.id;
        const text = update.message.text || '';

        if (text.startsWith('/start') && botToken) {
          await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: chatId,
              text: '👋 Добро пожаловать в *Aura Habit Tracker*!\n\nНажмите кнопку ниже, чтобы открыть ваш персональный трекер привычек:',
              parse_mode: 'Markdown',
              reply_markup: {
                inline_keyboard: [
                  [
                    {
                      text: '🚀 Открыть Aura Habit',
                      web_app: { url: appUrl }
                    }
                  ]
                ]
              }
            })
          });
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
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      return res.status(400).json({ error: 'TELEGRAM_BOT_TOKEN is missing in environment variables' });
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
