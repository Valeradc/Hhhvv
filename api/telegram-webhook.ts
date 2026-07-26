import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const protocol = (req.headers['x-forwarded-proto'] as string) || 'https';
    const host = req.headers.host;
    const appUrl = process.env.APP_URL || `${protocol}://${host}`;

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
    return res.status(200).send('OK');
  } catch (err) {
    console.error('Telegram Webhook Error:', err);
    return res.status(200).send('OK');
  }
}
