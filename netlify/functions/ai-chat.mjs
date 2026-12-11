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

  try {
    const body = await req.json();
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
        JSON.stringify({ error: 'Не налаштовано GEMINI_API_KEY у середовищі Netlify.' }),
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

    const contents = buildContents(message, history, context);
    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: { systemInstruction: SYSTEM_INSTRUCTION },
      });
    } catch (primaryErr) {
      if (isInvalidApiKeyError(primaryErr)) throw primaryErr;
      const errStatus = Number(primaryErr?.status || 0);
      if (errStatus === 404 || errStatus === 400) {
        try {
          response = await betaAi.models.generateContent({
            model: 'gemini-2.5-flash',
            contents,
            config: { systemInstruction: SYSTEM_INSTRUCTION },
          });
        } catch (secondErr) {
          if (isInvalidApiKeyError(secondErr)) throw secondErr;
          if (Number(secondErr?.status) === 404 || Number(secondErr?.status) === 429) {
            response = await betaAi.models.generateContent({
              model: 'gemini-2.5-flash-lite',
              contents,
              config: { systemInstruction: SYSTEM_INSTRUCTION },
            });
          } else {
            throw secondErr;
          }
        }
      } else {
        throw primaryErr;
      }
    }

    const reply = response.text?.trim() || '';
    if (!reply) {
      return new Response(
        JSON.stringify({ error: 'ШІ повернув порожню відповідь. Спробуйте переформулювати запитання.' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    if (isInvalidApiKeyError(err)) {
      return new Response(
        JSON.stringify({ error: 'Недійсний GEMINI_API_KEY у налаштуваннях Netlify.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      );
    }
    const rawStatus = Number(err?.status || 0);
    const status = rawStatus === 429 ? 429 : rawStatus === 403 || rawStatus === 401 ? 403 : 500;
    const detail = sanitizeErrorDetail(err);
    const errorMsg =
      status === 429
        ? 'Перевищено ліміт запитів до Gemini. Зачекайте трохи і спробуйте знову.'
        : status === 403
        ? `Помилка авторизації Gemini API (${detail}). Перевірте GEMINI_API_KEY у налаштуваннях Netlify.`
        : `Помилка запиту до Gemini API (${detail || 'помилка сервера'}). Спробуйте ще раз.`;
    return new Response(JSON.stringify({ error: errorMsg }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
