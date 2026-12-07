import { GoogleGenAI } from '@google/genai';

const SYSTEM_INSTRUCTION = `Ти — VerHist ШІ-репетитор, фаховий викладач історії України та експерт із підготовки до НМТ.
Відповідай українською мовою точно за програмою НМТ, стисло і структуровано. Коли просять асоціацію до дати — давай яскравий мнемонічний образ.`;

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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'Не налаштовано GEMINI_API_KEY у середовищі Netlify.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const contextParts = [];
    if (context?.topicTitle) contextParts.push(`Тема: ${String(context.topicTitle).slice(0, 200)}`);
    if (context?.date) contextParts.push(`Дата: ${String(context.date).slice(0, 80)}`);
    if (context?.event) contextParts.push(`Подія: ${String(context.event).slice(0, 200)}`);
    if (context?.mode === 'mnemonic') contextParts.push('Потрібна нова асоціація для запам’ятовування.');

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter((item) => item && (item.role === 'user' || item.role === 'model') && typeof item.text === 'string')
          .map((item) => ({ role: item.role, parts: [{ text: item.text.slice(0, 2000) }] }))
      : [];

    const userPrompt =
      contextParts.length > 0
        ? `[Контекст: ${contextParts.join(' | ')}]\n\nЗапитання учня: ${message.trim().slice(0, 2000)}`
        : message.trim().slice(0, 2000);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [...formattedHistory, { role: 'user', parts: [{ text: userPrompt }] }],
      config: { systemInstruction: SYSTEM_INSTRUCTION },
    });

    return new Response(JSON.stringify({ reply: response.text?.trim() || '' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Помилка запиту до Gemini API. Спробуйте ще раз.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
}
