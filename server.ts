import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const SYSTEM_INSTRUCTION = `Ти — VerHist Gemini Бот, персональний інтелектуальний наставник для українських старшокласників і абітурієнтів.
Твоя мова — виключно грамотна, жива, тепла й зрозуміла українська мова.

Сфери, у яких ти допомагаєш учню:
1. Підготовка до НМТ з історії України (усі 32 теми та 6 історичних оглядів: дати, постаті, терміни, причинно-наслідкові зв’язки, типові пастки тестів).
2. Мнемоніка й асоціації: яскраві, дотепні образи або рими для легкого запам’ятовування дат і подій.
3. Міні-тренування: якщо учень просить перевірити знання, дай 1–3 короткі питання формату НМТ або розбери його відповідь із поясненням.
4. Профорієнтація та вступ до університетів України: допомагай оцінити відповідність професій, вибір спеціальності, конкурсний бал НМТ і стратегію подачі заяв.
5. Психологічна підтримка перед НМТ: допомагай впоратися зі втомою, тривогою чи вигоранням, підтримуй реалістичними порадами.

Правила роботи:
- Не вигадуй неіснуючих дат або історичних фактів.
- Якщо запитання виходить за межі історії, навчання, вступу чи психологічної підтримки, ввічливо поверни розмову до підготовки учня.
- Пиши структуровано: короткими абзацами або маркованими списками, виділяй **ключові дати й поняття** жирним, уникай суцільних стін тексту.`;

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Charon', 'Zephyr', 'Puck', 'Fenrir']);
const MAX_TTS_CACHE_ENTRIES = 100;
const ttsWavCache = new Map<string, Buffer>();

function getModuleClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ai: null, ttsAi: null };
  }
  return {
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }),
    // speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
    ttsAi: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }),
  };
}

const { ai, ttsAi } = getModuleClients();

interface ChatContextPayload {
  topicTitle?: string;
  date?: string;
  event?: string;
  mode?: string;
}

function buildChatContents(
  message: string,
  history: unknown,
  context?: ChatContextPayload,
) {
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
    contextParts.push(
      'Учень просить придумати нову, ще яскравішу асоціацію для запам’ятовування цієї дати чи події.',
    );
  }

  const formattedHistory = Array.isArray(history)
    ? history
        .slice(-10)
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0,
        )
        .map((item) => ({
          role: item.role as 'user' | 'model',
          parts: [{ text: item.text.slice(0, 2500) }],
        }))
    : [];

  const userPrompt =
    contextParts.length > 0
      ? `[Контекст: ${contextParts.join(' | ')}]\n\nЗапитання учня: ${message.trim().slice(0, 2500)}`
      : message.trim().slice(0, 2500);

  return [
    ...formattedHistory,
    {
      role: 'user' as const,
      parts: [{ text: userPrompt }],
    },
  ];
}

function getGeminiErrorInfo(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; message?: string };
  if (errorObj?.status === 429) {
    return {
      status: 429,
      message: 'Перевищено ліміт запитів до Gemini. Зачекайте трохи і спробуйте знову.',
    };
  }
  if (errorObj?.status === 403 || errorObj?.status === 401) {
    return {
      status: 403,
      message: 'Помилка авторизації Gemini API. Перевірте GEMINI_API_KEY у налаштуваннях проєкту.',
    };
  }
  return {
    status: 500,
    message: 'Не вдалося отримати відповідь від Gemini. Спробуйте ще раз за кілька секунд.',
  };
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, history, context } = req.body ?? {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Будь ласка, введіть запитання.' });
      }

      if (!ai) {
        return res.status(503).json({
          error: 'ШІ-сервіс тимчасово недоступний: не налаштовано ключ GEMINI_API_KEY на сервері.',
        });
      }

      const contents = buildChatContents(message, history, context);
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
      console.error('Gemini API error:', (err as { message?: string })?.message || err);
      const mapped = getGeminiErrorInfo(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/chat/stream', async (req, res) => {
    const { message, history, context } = req.body ?? {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Будь ласка, введіть запитання.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'Gemini бот тимчасово недоступний: не налаштовано ключ GEMINI_API_KEY на сервері.',
      });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const contents = buildChatContents(message, history, context);
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      let emittedAny = false;
      for await (const chunk of stream) {
        const delta = chunk.text;
        if (delta) {
          emittedAny = true;
          writeEvent({ delta });
        }
      }

      if (!emittedAny) {
        writeEvent({ error: 'Gemini бот повернув порожню відповідь. Спробуйте уточнити запит.' });
      } else {
        writeEvent({ done: true });
      }
      return res.end();
    } catch (err: unknown) {
      console.error('Gemini stream error:', (err as { message?: string })?.message || err);
      const mapped = getGeminiErrorInfo(err);
      writeEvent({ error: mapped.message });
      return res.end();
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, voiceName, cacheKey } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Не передано текст для озвучення лекції.' });
      }

      if (!ttsAi) {
        return res.status(503).json({
          error: 'Озвучення Gemini тимчасово недоступне: не налаштовано ключ GEMINI_API_KEY на сервері.',
        });
      }

      const safeVoice =
        typeof voiceName === 'string' && ALLOWED_TTS_VOICES.has(voiceName) ? voiceName : 'Kore';
      const safeText = text.trim().slice(0, 4500);
      const effectiveCacheKey =
        typeof cacheKey === 'string' && cacheKey.trim()
          ? `${cacheKey.trim().slice(0, 120)}:${safeVoice}`
          : null;

      if (effectiveCacheKey && ttsWavCache.has(effectiveCacheKey)) {
        const cachedBuffer = ttsWavCache.get(effectiveCacheKey)!;
        // Refresh insertion order for LRU behavior
        ttsWavCache.delete(effectiveCacheKey);
        ttsWavCache.set(effectiveCacheKey, cachedBuffer);
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.send(cachedBuffer);
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: safeText,
                speechMetadata: {
                  style:
                    'Warm, articulate, engaging Ukrainian history lecturer explaining concepts clearly for high school students',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: safeVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({
          error: 'Модель озвучення не повернула аудіодані. Спробуйте ще раз або оберіть іншу частину лекції.',
        });
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');

      if (effectiveCacheKey) {
        if (ttsWavCache.size >= MAX_TTS_CACHE_ENTRIES) {
          const oldestKey = ttsWavCache.keys().next().value;
          if (oldestKey) ttsWavCache.delete(oldestKey);
        }
        ttsWavCache.set(effectiveCacheKey, wavBuffer);
      }

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(wavBuffer);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Gemini TTS error:', errorObj?.message || err);

      if (errorObj?.status === 429) {
        return res.status(429).json({
          error: 'Перевищено ліміт запитів на генерацію аудіо. Зачекайте кілька секунд і спробуйте знову.',
        });
      }
      if (errorObj?.status === 403 || errorObj?.status === 401) {
        return res.status(403).json({
          error: 'Помилка доступу Gemini TTS. Перевірте налаштування ключа GEMINI_API_KEY.',
        });
      }
      return res.status(500).json({
        error: 'Не вдалося синтезувати звукову лекцію. Спробуйте ще раз або скористайтеся офлайн-озвученням пристрою.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VerHist server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
