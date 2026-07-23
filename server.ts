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
