import { GoogleGenAI } from '@google/genai';

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Charon', 'Zephyr', 'Puck', 'Fenrir']);
const MAX_TTS_CACHE_ENTRIES = 40;
const ttsWavCache = new Map();

export default async function handler(req) {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = await req.json();
    const { text, voiceName, cacheKey } = body || {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      return new Response(JSON.stringify({ error: 'Не передано текст для озвучення лекції.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'Озвучення Gemini тимчасово недоступне: не налаштовано GEMINI_API_KEY у Netlify.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const safeVoice =
      typeof voiceName === 'string' && ALLOWED_TTS_VOICES.has(voiceName) ? voiceName : 'Kore';
    const safeText = text.trim().slice(0, 4500);
    const effectiveCacheKey =
      typeof cacheKey === 'string' && cacheKey.trim()
        ? `${cacheKey.trim().slice(0, 120)}:${safeVoice}`
        : null;

    if (effectiveCacheKey && ttsWavCache.has(effectiveCacheKey)) {
      const cachedBuffer = ttsWavCache.get(effectiveCacheKey);
      ttsWavCache.delete(effectiveCacheKey);
      ttsWavCache.set(effectiveCacheKey, cachedBuffer);
      return new Response(cachedBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'audio/wav',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    const ttsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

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
      return new Response(
        JSON.stringify({
          error: 'Модель озвучення не повернула аудіодані. Спробуйте ще раз або оберіть іншу частину лекції.',
        }),
        { status: 502, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');

    if (effectiveCacheKey) {
      if (ttsWavCache.size >= MAX_TTS_CACHE_ENTRIES) {
        const oldestKey = ttsWavCache.keys().next().value;
        if (oldestKey) ttsWavCache.delete(oldestKey);
      }
      ttsWavCache.set(effectiveCacheKey, wavBuffer);
    }

    return new Response(wavBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    const status = err?.status === 429 ? 429 : err?.status === 403 || err?.status === 401 ? 403 : 500;
    const errorMsg =
      status === 429
        ? 'Перевищено ліміт запитів на генерацію аудіо. Зачекайте кілька секунд і спробуйте знову.'
        : status === 403
        ? 'Помилка доступу Gemini TTS. Перевірте налаштування ключа GEMINI_API_KEY у Netlify.'
        : 'Не вдалося синтезувати звукову лекцію. Спробуйте ще раз або скористайтеся офлайн-озвученням пристрою.';
    return new Response(JSON.stringify({ error: errorMsg }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
