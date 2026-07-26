import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return res.status(400).json({ error: 'TELEGRAM_BOT_TOKEN is missing in environment variables' });
  }
  const protocol = (req.headers['x-forwarded-proto'] as string) || 'https';
  const host = req.headers.host;
  const appUrl = process.env.APP_URL || `${protocol}://${host}`;
  const webhookUrl = `${appUrl}/api/telegram-webhook`;
  
  try {
    const resp = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook?url=${encodeURIComponent(webhookUrl)}`);
    const data = await resp.json();
    return res.json({ webhookUrl, telegramResponse: data });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
