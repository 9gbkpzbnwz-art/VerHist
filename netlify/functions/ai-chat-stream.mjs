import { GoogleGenAI } from '@google/genai';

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

function cleanApiKey(raw) {
  return String(raw || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

function sanitizeErrorDetail(err) {
  const status = err?.status ? `[${err.status}] ` : '';
  const raw = String(err?.message || '')
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[KEY]')
    .replace(/\s+/g, ' ')
    .trim();
  return `${status}${raw}`.slice(0, 180);
}

function isInvalidApiKeyError(err) {
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('api_key_invalid') || msg.includes('api key not valid');
}

function buildContents(message, history, context) {
  const contextParts = [];
  if (context?.topicTitle) contextParts.push(`Поточна тема учня: ${String(context.topicTitle).slice(0, 200)}`);
  if (context?.date) contextParts.push(`Дата, яку вивчає учень: ${String(context.date).slice(0, 80)}`);
  if (context?.event) contextParts.push(`Подія: ${String(context.event).slice(0, 200)}`);
  if (context?.mode === 'mnemonic') {
    contextParts.push('Учень просить придумати нову, ще яскравішу асоціацію для запам’ятовування цієї дати чи події.');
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
        .map((item) => ({ role: item.role, parts: [{ text: item.text.slice(0, 2500) }] }))
    : [];

  const userPrompt =
    contextParts.length > 0
      ? `[Контекст: ${contextParts.join(' | ')}]\n\nЗапитання учня: ${message.trim().slice(0, 2500)}`
      : message.trim().slice(0, 2500);

  return [...formattedHistory, { role: 'user', parts: [{ text: userPrompt }] }];
}

export default async function handler(req) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Некоректний формат запиту.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { message, history, context } = body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return new Response(JSON.stringify({ error: 'Будь ласка, введіть запитання.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = cleanApiKey(process.env.GEMINI_API_KEY);
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'Gemini бот тимчасово недоступний: не налаштовано GEMINI_API_KEY у Netlify.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
  const betaAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });

  const encoder = new TextEncoder();
  const contents = buildContents(message, history, context);

  const streamBody = new ReadableStream({
    async start(controller) {
      const writeEvent = (payload) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      const runStreamWithModel = async (client, modelName) => {
        let emittedAny = false;
        const stream = await client.models.generateContentStream({
          model: modelName,
          contents,
          config: { systemInstruction: SYSTEM_INSTRUCTION },
        });
        for await (const chunk of stream) {
          const delta = chunk.text;
          if (delta) {
            emittedAny = true;
            writeEvent({ delta });
          }
        }
        return emittedAny;
      };

      try {
        let emittedAny = false;
        try {
          emittedAny = await runStreamWithModel(ai, 'gemini-4-hydrogen');
        } catch (primaryErr) {
          if (isInvalidApiKeyError(primaryErr)) throw primaryErr;
          const errStatus = Number(primaryErr?.status || 0);
          if (errStatus === 404 || errStatus === 400) {
            try {
              emittedAny = await runStreamWithModel(betaAi, 'gemini-2.5-flash');
            } catch (secondErr) {
              if (isInvalidApiKeyError(secondErr)) throw secondErr;
              if (Number(secondErr?.status) === 404 || Number(secondErr?.status) === 429) {
                emittedAny = await runStreamWithModel(betaAi, 'gemini-2.5-flash-lite');
              } else {
                throw secondErr;
              }
            }
          } else {
            throw primaryErr;
          }
        }

        if (!emittedAny) {
          writeEvent({ error: 'Gemini бот повернув порожню відповідь. Спробуйте уточнити запит.' });
        } else {
          writeEvent({ done: true });
        }
      } catch (err) {
        console.error('Netlify chat stream error:', err?.status, err?.message || err);
        const rawStatus = Number(err?.status || 0);
        const detail = sanitizeErrorDetail(err);
        const msg = isInvalidApiKeyError(err)
          ? 'Недійсний GEMINI_API_KEY у налаштуваннях Netlify.'
          : rawStatus === 429
          ? 'Перевищено ліміт запитів до Gemini. Зачекайте трохи і спробуйте знову.'
          : rawStatus === 403 || rawStatus === 401
          ? `Помилка авторизації Gemini API (${detail}). Перевірте GEMINI_API_KEY у налаштуваннях Netlify.`
          : `Не вдалося отримати відповідь від Gemini (${detail || 'помилка сервера'}). Спробуйте ще раз.`;
        writeEvent({ error: msg });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(streamBody, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
    },
  });
}
