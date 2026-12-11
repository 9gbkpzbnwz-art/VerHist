import { Buffer } from 'node:buffer';
import { GoogleGenAI } from '@google/genai';

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Charon', 'Zephyr', 'Puck', 'Fenrir']);
const MAX_TTS_CACHE_ENTRIES = 40;
const ttsWavCache = new Map();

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

function ensureWavBuffer(rawBuffer, mimeType = '') {
  if (
    rawBuffer.length >= 4 &&
    rawBuffer[0] === 0x52 &&
    rawBuffer[1] === 0x49 &&
    rawBuffer[2] === 0x46 &&
    rawBuffer[3] === 0x46
  ) {
    return rawBuffer;
  }

  let sampleRate = 24000;
  const rateMatch = /rate=(\d+)/i.exec(String(mimeType));
  if (rateMatch) {
    const parsed = Number(rateMatch[1]);
    if (Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000) {
      sampleRate = parsed;
    }
  }

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = rawBuffer.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, rawBuffer]);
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
    const { text, voiceName, cacheKey } = body || {};
    if (!text || typeof text !== 'string' || !text.trim()) {
      return new Response(JSON.stringify({ error: 'Не передано текст для озвучення лекції.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const apiKey = cleanApiKey(process.env.GEMINI_API_KEY);
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: 'Озвучення Gemini недоступне: не задано GEMINI_API_KEY у налаштуваннях Netlify.',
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
      return new Response(new Uint8Array(cachedBuffer), {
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

    let response;
    try {
      response = await ttsAi.models.generateContent({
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
    } catch (primaryErr) {
      if (isInvalidApiKeyError(primaryErr)) {
        throw primaryErr;
      }
      const errStatus = Number(primaryErr?.status || 0);
      if (errStatus === 404 || errStatus === 400) {
        response = await ttsAi.models.generateContent({
          model: 'gemini-2.5-flash-preview-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Озвуч виразно, спокійно та чітко українською мовою як викладач історії:\n\n${safeText}`,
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
      } else {
        throw primaryErr;
      }
    }

    const inlinePart = response.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData?.data);
    const base64Audio = inlinePart?.inlineData?.data;
    const mimeType = inlinePart?.inlineData?.mimeType || '';

    if (!base64Audio) {
      return new Response(
        JSON.stringify({
          error:
            'Модель озвучення не повернула аудіодані. Спробуйте ще раз або скористайтеся офлайн-озвученням пристрою.',
        }),
        { status: 502, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const rawBuffer = Buffer.from(base64Audio, 'base64');
    const wavBuffer = ensureWavBuffer(rawBuffer, mimeType);

    if (effectiveCacheKey) {
      if (ttsWavCache.size >= MAX_TTS_CACHE_ENTRIES) {
        const oldestKey = ttsWavCache.keys().next().value;
        if (oldestKey) ttsWavCache.delete(oldestKey);
      }
      ttsWavCache.set(effectiveCacheKey, wavBuffer);
    }

    return new Response(new Uint8Array(wavBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    console.error('Netlify TTS error:', err?.status, err?.message || err);

    if (isInvalidApiKeyError(err)) {
      return new Response(
        JSON.stringify({
          error:
            'Недійсний ключ GEMINI_API_KEY у налаштуваннях Netlify. Перевірте ключ у Environment variables або скористайтеся офлайн-озвученням нижче.',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const rawStatus = Number(err?.status || 0);
    const status = rawStatus === 429 ? 429 : rawStatus === 403 || rawStatus === 401 ? 403 : 500;
    const detail = sanitizeErrorDetail(err);
    const errorMsg =
      status === 429
        ? 'Перевищено ліміт запитів на генерацію аудіо. Зачекайте кілька секунд або скористайтеся офлайн-озвученням нижче.'
        : status === 403
        ? `Помилка доступу Gemini TTS (${detail}). Перевірте GEMINI_API_KEY у Netlify.`
        : `Не вдалося синтезувати звукову лекцію (${detail || 'помилка сервера'}). Скористайтеся офлайн-озвученням нижче.`;

    return new Response(JSON.stringify({ error: errorMsg }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
