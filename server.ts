import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const SYSTEM_INSTRUCTION = `Ти — VerHist ШІ-репетитор, фаховий викладач історії України та експерт із підготовки до НМТ (Національного мультипредметного тесту).
Твоя мова — виключно грамотна, жива, зрозуміла українська мова.

Правила роботи:
1. Відповідай точно відповідно до чинної програми ЗНО/НМТ з історії України (32 теми: від первісних часів до сьогодення).
2. Якщо учень просить асоціацію (мнемоніку) до дати або події — запропонуй яскравий, дотепний, легко запам’ятовуваний образ або гру цифр/риму (наприклад, розклади цифри року на асоціацію, звукову схожість чи логічний ланцюжок) і коротко закріпи саму дату та подію.
3. Якщо учень запитує про тему, термін, діяча або історичну подію — дай структуроване, стисле пояснення (суть, ключова дата, наслідок, типова пастка на НМТ).
4. Не вигадуй неіснуючих дат або фактів. Якщо запитання не стосується історії України чи навчання, ввічливо поверни розмову до підготовки до НМТ.
5. Уникай надмірних стін тексту: використовуй чіткі абзаци або короткі марковані списки.`;

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, history, context } = req.body ?? {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Будь ласка, введіть запитання.' });
      }

      const ai = createGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'ШІ-сервіс тимчасово недоступний: не налаштовано ключ GEMINI_API_KEY на сервері.',
        });
      }

      const contextParts: string[] = [];
      if (context?.topicTitle) {
        contextParts.push(`Поточна тема учня: ${String(context.topicTitle).slice(0, 200)}`);
      }
      if (context?.date) {
        contextParts.push(`Дата, яку вивчає учень: ${String(context.date).slice(0, 80)}`);
      }
      if (context?.event) {
        contextParts.push(`Подія: ${String(context.event).slice(0, 200)}`);
      }
      if (context?.mode === 'mnemonic') {
        contextParts.push('Учень просить придумати нову, ще яскравішу асоціацію для запам’ятовування цієї дати чи події.');
      }

      const formattedHistory = Array.isArray(history)
        ? history
            .slice(-8)
            .filter(
              (item) =>
                item &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0,
            )
            .map((item) => ({
              role: item.role as 'user' | 'model',
              parts: [{ text: item.text.slice(0, 2000) }],
            }))
        : [];

      const userPrompt =
        contextParts.length > 0
          ? `[Контекст: ${contextParts.join(' | ')}]\n\nЗапитання учня: ${message.trim().slice(0, 2000)}`
          : message.trim().slice(0, 2000);

      const contents = [
        ...formattedHistory,
        {
          role: 'user' as const,
          parts: [{ text: userPrompt }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'ШІ повернув порожню відповідь. Спробуйте переформулювати запитання.' });
      }

      return res.json({ reply });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Gemini API error:', errorObj?.message || err);

      if (errorObj?.status === 429) {
        return res.status(429).json({
          error: 'Перевищено ліміт запитів до ШІ. Зачекайте трохи і спробуйте знову.',
        });
      }
      if (errorObj?.status === 403 || errorObj?.status === 401) {
        return res.status(403).json({
          error: 'Помилка авторизації Gemini API. Перевірте GEMINI_API_KEY у налаштуваннях проєкту.',
        });
      }
      return res.status(500).json({
        error: 'Не вдалося отримати відповідь від ШІ. Спробуйте ще раз за кілька секунд.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VerHist server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
