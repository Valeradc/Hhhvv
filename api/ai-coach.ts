import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.json({
        advice: 'Дисциплина создается небольшими регулярными шагами каждый день. Начните с самых простых привычек утром!'
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const { habits } = req.body || {};
    const habitTitles = (habits || []).map((h: any) => h.title).join(', ');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Ты — элитный коуч по привычкам в Telegram Web App. Список текущих привычек пользователя: [${habitTitles}]. 
Дай короткий, вдохновляющий и практичный совет (2-3 предложения) на русском языке для укрепления ежедневной дисциплины и предотвращения выгорания.`,
    });

    const text = response.text || 'Делайте привычки легковыполнимыми в начале, чтобы закрепить нейронную цепочку!';
    return res.json({ advice: text });
  } catch (err: any) {
    console.error('Gemini API Error:', err);
    return res.json({
      advice: 'Фокусируйтесь не на результате, а на системе. 1% улучшений каждый день дает колоссальный результат за год!'
    });
  }
}
