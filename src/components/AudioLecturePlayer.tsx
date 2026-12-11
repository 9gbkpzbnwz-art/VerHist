import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpenText,
  Download,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildAudioLectureChapters,
  formatLectureDuration,
} from '../data/audioLectures';
import type { LessonRecord } from '../types';

interface AudioLecturePlayerProps {
  lesson: LessonRecord;
  autoPlayOnMount?: boolean;
}

type VoiceOptionId = 'Kore' | 'Charon' | 'Zephyr' | 'Puck';

const VOICE_OPTIONS: Array<{ id: VoiceOptionId; label: string; hint: string }> = [
  { id: 'Kore', label: 'Kore', hint: 'Класичний диктор' },
  { id: 'Charon', label: 'Charon', hint: 'Глибокий лектор' },
  { id: 'Zephyr', label: 'Zephyr', hint: 'Легкий темп' },
  { id: 'Puck', label: 'Puck', hint: 'Енергійний розбір' },
];

const SPEED_OPTIONS = [0.85, 1, 1.15, 1.25, 1.5];

export const AudioLecturePlayer: React.FC<AudioLecturePlayerProps> = ({
  lesson,
  autoPlayOnMount = false,
}) => {
  const chapters = useMemo(() => buildAudioLectureChapters(lesson), [lesson]);
  const totalEstimatedSeconds = useMemo(
    () => chapters.reduce((acc, ch) => acc + ch.estimatedSeconds, 0),
    [chapters],
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [voiceName, setVoiceName] = useState<VoiceOptionId>('Kore');
  const [speed, setSpeed] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingChapter, setIsLoadingChapter] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showTranscript, setShowTranscript] = useState(true);
  const [loadedKeys, setLoadedKeys] = useState<Record<string, boolean>>({});

  // Optional explicit device offline speech synthesis
  const [deviceSpeechPlaying, setDeviceSpeechPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlsRef = useRef<Map<string, string>>(new Map());
  const inFlightRef = useRef<Map<string, Promise<string>>>(new Map());
  const abortRef = useRef<AbortController | null>(null);
  const activeSessionKeyRef = useRef<string>('');
  const autoPlayedLessonRef = useRef<string | null>(null);

  const activeChapter = chapters[activeIdx] ?? chapters[0];
  const activeKey = `${activeChapter.id}:${voiceName}`;
  const activeBlobUrl = blobUrlsRef.current.get(activeKey) ?? null;

  const stopDeviceSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setDeviceSpeechPlaying(false);
  }, []);

  const stopAudioElement = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    setIsPlaying(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    const mapSnapshot = blobUrlsRef.current;
    return () => {
      abortRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      for (const url of mapSnapshot.values()) {
        URL.revokeObjectURL(url);
      }
      mapSnapshot.clear();
    };
  }, []);

  // Reset chapter index when lesson changes
  useEffect(() => {
    setActiveIdx(0);
    setCurrentTime(0);
    setDuration(0);
    setErrorMsg(null);
    stopAudioElement();
    stopDeviceSpeech();
  }, [lesson.id, stopAudioElement, stopDeviceSpeech]);

  // Keep playbackRate synced
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const fetchChapterAudioUrl = useCallback(
    async (
      chapterIdx: number,
      targetVoice: VoiceOptionId,
      signal?: AbortSignal,
    ): Promise<string> => {
      const ch = chapters[chapterIdx];
      if (!ch) throw new Error('Частину лекції не знайдено.');

      const key = `${ch.id}:${targetVoice}`;
      const existing = blobUrlsRef.current.get(key);
      if (existing) return existing;

      const ongoing = inFlightRef.current.get(key);
      if (ongoing) return ongoing;

      const promise = (async () => {
        const res = await fetch('/api/ai/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            text: ch.spokenText,
            voiceName: targetVoice,
            cacheKey: ch.id,
          }),
        });

        if (!res.ok) {
          let message = 'Не вдалося згенерувати звукову лекцію.';
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const payload = (await res.json().catch(() => null)) as { error?: string } | null;
            if (payload?.error) message = payload.error;
          }
          throw new Error(message);
        }

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        blobUrlsRef.current.set(key, url);
        setLoadedKeys((prev) => ({ ...prev, [key]: true }));
        return url;
      })();

      inFlightRef.current.set(key, promise);
      try {
        return await promise;
      } finally {
        inFlightRef.current.delete(key);
      }
    },
    [chapters],
  );

  const playChapter = useCallback(
    async (chapterIdx: number, targetVoice: VoiceOptionId = voiceName) => {
      const ch = chapters[chapterIdx];
      if (!ch) return;

      stopDeviceSpeech();
      setErrorMsg(null);
      setActiveIdx(chapterIdx);
      setCurrentTime(0);
      setDuration(0);

      const sessionKey = `${ch.id}:${targetVoice}:${Date.now()}`;
      activeSessionKeyRef.current = sessionKey;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const cached = blobUrlsRef.current.get(`${ch.id}:${targetVoice}`);
      if (!cached) {
        setIsLoadingChapter(true);
      }

      try {
        const url = await fetchChapterAudioUrl(chapterIdx, targetVoice, controller.signal);
        if (activeSessionKeyRef.current !== sessionKey) return;

        const audio = audioRef.current;
        if (!audio) return;

        if (audio.src !== url) {
          audio.src = url;
        }
        audio.currentTime = 0;
        audio.playbackRate = speed;
        await audio.play();
        setIsPlaying(true);

        // Background prefetch of next chapter so transitions feel seamless
        if (chapterIdx + 1 < chapters.length) {
          void fetchChapterAudioUrl(chapterIdx + 1, targetVoice).catch(() => {
            // Prefetch failures are non-fatal; actual click handles errors explicitly
          });
        }
      } catch (err: unknown) {
        const errName = (err as { name?: string })?.name;
        if (errName === 'AbortError') return;
        setIsPlaying(false);
        if (errName === 'NotAllowedError') {
          setErrorMsg('Аудіо завантажено — натисніть «Слухати лекцію» ще раз, щоб увімкнути звук.');
        } else {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Помилка відтворення аудіолекції. Спробуйте ще раз.',
          );
        }
      } finally {
        if (activeSessionKeyRef.current === sessionKey) {
          setIsLoadingChapter(false);
        }
      }
    },
    [chapters, fetchChapterAudioUrl, speed, stopDeviceSpeech, voiceName],
  );

  // Trigger optional autoPlay when opened directly via "Аудіолекція" card shortcut
  useEffect(() => {
    if (autoPlayOnMount && autoPlayedLessonRef.current !== lesson.id) {
      autoPlayedLessonRef.current = lesson.id;
      void playChapter(0, voiceName);
    }
  }, [autoPlayOnMount, lesson.id, playChapter, voiceName]);

  const handleTogglePlayPause = () => {
    stopDeviceSpeech();
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    const cached = blobUrlsRef.current.get(activeKey);
    if (cached && audio.src === cached) {
      audio.playbackRate = speed;
      void audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setErrorMsg('Натисніть ще раз, щоб дозволити відтворення звуку.'));
      return;
    }

    void playChapter(activeIdx, voiceName);
  };

  const handleSelectVoice = (nextVoice: VoiceOptionId) => {
    setVoiceName(nextVoice);
    if (isPlaying || isLoadingChapter) {
      void playChapter(activeIdx, nextVoice);
    } else {
      stopAudioElement();
      setCurrentTime(0);
      setDuration(0);
    }
  };

  const handleSeek = (nextTime: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(duration) || duration <= 0) return;
    const clamped = Math.max(0, Math.min(duration, nextTime));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const handleSkipSeconds = (delta: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    handleSeek((audio.currentTime || 0) + delta);
  };

  const handlePlayDeviceSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setErrorMsg('Озвучення пристроєм не підтримується у цьому браузері.');
      return;
    }
    stopAudioElement();

    if (deviceSpeechPlaying) {
      stopDeviceSpeech();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(activeChapter.spokenText);
    const voices = window.speechSynthesis.getVoices();
    const ukVoice = voices.find((v) => v.lang.toLowerCase().startsWith('uk'));
    if (ukVoice) {
      utterance.voice = ukVoice;
    }
    utterance.lang = 'uk-UA';
    utterance.rate = speed;
    utterance.onend = () => setDeviceSpeechPlaying(false);
    utterance.onerror = () => setDeviceSpeechPlaying(false);
    setDeviceSpeechPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const isCurrentChapterReady = Boolean(loadedKeys[activeKey]);

  return (
    <div className="space-y-6">
      {/* Hidden native audio element */}
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          e.currentTarget.playbackRate = speed;
        }}
        onEnded={() => {
          if (activeIdx + 1 < chapters.length) {
            void playChapter(activeIdx + 1, voiceName);
          } else {
            setIsPlaying(false);
          }
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Main Aristocratic Studio Player Card */}
      <section className="rounded-[24px] vh-hero-gradient text-white p-5 sm:p-8 space-y-6 vh-shadow">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-5">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#d6ad62] flex items-center gap-2">
              <Headphones className="w-4 h-4" />
              <span>Звукова лекція VerHist · {chapters.length} частини</span>
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
              {activeChapter.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#d3dbe6] font-mono-num tabular-nums">
              Частина {activeIdx + 1} з {chapters.length} · Загальна тривалість теми ~
              {formatLectureDuration(totalEstimatedSeconds)}
            </p>
          </div>

          {/* Voice selector */}
          <div className="space-y-1.5 shrink-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#d6ad62]">
              Голос лектора
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VOICE_OPTIONS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelectVoice(v.id)}
                  title={v.hint}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors min-h-[36px] ${
                    voiceName === v.id
                      ? 'border-[#d6ad62] bg-[#d6ad62] text-[#101b2d]'
                      : 'border-white/20 bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  {v.hint}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrubber & Timers */}
        <div className="space-y-2">
          <input
            type="range"
            aria-label="Позиція аудіолекції"
            min={0}
            max={duration > 0 ? duration : activeChapter.estimatedSeconds}
            step={0.5}
            value={currentTime}
            disabled={duration <= 0}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full accent-[#d6ad62] cursor-pointer disabled:opacity-60"
          />
          <div className="flex items-center justify-between text-xs text-[#d3dbe6] font-mono-num tabular-nums">
            <span>{formatLectureDuration(currentTime)}</span>
            <span>
              {duration > 0
                ? formatLectureDuration(duration)
                : `~${formatLectureDuration(activeChapter.estimatedSeconds)}`}
            </span>
          </div>
        </div>

        {/* Transport & Speed Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => void playChapter(activeIdx - 1, voiceName)}
              aria-label="Попередня частина"
              className="w-11 h-11 rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/15 disabled:opacity-40 flex items-center justify-center transition-colors"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={duration <= 0}
              onClick={() => handleSkipSeconds(-10)}
              aria-label="Назад на 10 секунд"
              title="-10 сек"
              className="w-11 h-11 rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/15 disabled:opacity-40 flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlayPause}
              disabled={isLoadingChapter}
              aria-label={isPlaying ? 'Пауза' : 'Відтворити лекцію'}
              className="h-14 px-6 rounded-2xl bg-[#d6ad62] text-[#101b2d] font-bold text-sm hover:brightness-105 disabled:opacity-80 inline-flex items-center gap-2.5 transition-all shadow-[0_6px_18px_rgba(0,0,0,0.25)] min-w-[168px] justify-center"
            >
              {isLoadingChapter ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  <span>Озвучуємо...</span>
                </>
              ) : isPlaying ? (
                <>
                  <Pause className="w-5 h-5 fill-current shrink-0" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current shrink-0" />
                  <span>{isCurrentChapterReady ? 'Слухати' : 'Слухати лекцію'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={duration <= 0}
              onClick={() => handleSkipSeconds(10)}
              aria-label="Вперед на 10 секунд"
              title="+10 сек"
              className="w-11 h-11 rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/15 disabled:opacity-40 flex items-center justify-center transition-colors"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={activeIdx >= chapters.length - 1}
              onClick={() => void playChapter(activeIdx + 1, voiceName)}
              aria-label="Наступна частина"
              className="w-11 h-11 rounded-xl border border-white/20 bg-white/10 text-white hover:bg-white/15 disabled:opacity-40 flex items-center justify-center transition-colors"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
            {/* Speed controls */}
            <div className="flex items-center gap-1 bg-white/10 border border-white/15 rounded-xl p-1">
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSpeed(opt)}
                  className={`px-2 py-1 rounded-lg text-xs font-mono-num font-bold transition-colors min-h-[32px] ${
                    speed === opt
                      ? 'bg-[#d6ad62] text-[#101b2d]'
                      : 'text-[#d3dbe6] hover:text-white'
                  }`}
                >
                  {opt}×
                </button>
              ))}
            </div>

            {activeBlobUrl && (
              <a
                href={activeBlobUrl}
                download={`${lesson.id}-part-${activeIdx + 1}.wav`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/20 bg-white/10 text-xs font-semibold text-white hover:bg-white/15 min-h-[40px]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>WAV</span>
              </a>
            )}
          </div>
        </div>

        {/* Explicit Error Notice + Optional Device Offline Speech Fallback */}
        {errorMsg && (
          <div className="rounded-xl border border-[#f08c84]/50 bg-[#9e3b33]/25 p-4 space-y-3 text-sm">
            <div className="flex items-start gap-2.5 text-[#ffd5d1]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{errorMsg}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void playChapter(activeIdx, voiceName)}
                className="px-3.5 py-2 rounded-lg bg-[#d6ad62] text-[#101b2d] text-xs font-bold min-h-[38px]"
              >
                Спробувати знову
              </button>
              <button
                type="button"
                onClick={handlePlayDeviceSpeech}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/25 bg-white/10 text-white text-xs font-semibold min-h-[38px]"
              >
                {deviceSpeechPlaying ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Зупинити голос пристрою</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Озвучити офлайн голосом пристрою</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {!errorMsg && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-xs text-[#c8d2e2]">
            <span>
              Студійна українська озвучка VerHist · можна слухати на фоні під час перегляду конспекту
            </span>
            <button
              type="button"
              onClick={handlePlayDeviceSpeech}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e4c783] hover:underline min-h-[32px]"
            >
              {deviceSpeechPlaying ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Зупинити офлайн-голос</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Або озвучити голосом браузера (офлайн)</span>
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* Chapters Playlist + Live Transcript Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Chapter List */}
        <section className="lg:col-span-5 rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 space-y-3 vh-shadow">
          <div className="flex items-center justify-between gap-2 border-b border-[#e9e1d3] dark:border-[#2a3b58] pb-3">
            <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Розділи аудіолекції
            </h3>
            <span className="text-xs text-[#718096] dark:text-[#b4bfd0] font-mono-num tabular-nums">
              {chapters.length} треків
            </span>
          </div>

          <div className="space-y-2">
            {chapters.map((ch, idx) => {
              const isSelected = idx === activeIdx;
              const isCached = Boolean(loadedKeys[`${ch.id}:${voiceName}`]);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => void playChapter(idx, voiceName)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 min-h-[54px] ${
                    isSelected
                      ? 'border-[#b68a42] bg-[#fbf5e8] dark:bg-[#192840]'
                      : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] hover:border-[#d6ad62]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-mono-num font-bold shrink-0 ${
                        isSelected
                          ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                          : 'bg-[#f1eadc] dark:bg-[#1e2f4a] text-[#526075] dark:text-[#b4bfd0]'
                      }`}
                    >
                      {isSelected && isPlaying ? (
                        <Volume2 className="w-4 h-4" />
                      ) : (
                        String(idx + 1).padStart(2, '0')
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
                        {ch.title}
                      </p>
                      <p className="text-[11px] text-[#718096] dark:text-[#b4bfd0]">
                        {isCached ? 'Готово до миттєвого відтворення' : 'Натисніть, щоб прослухати'}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-mono-num tabular-nums text-[#82632c] dark:text-[#d6ad62] font-semibold shrink-0">
                    ~{formatLectureDuration(ch.estimatedSeconds)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Lecture Transcript */}
        <section className="lg:col-span-7 rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 space-y-3 vh-shadow">
          <div className="flex items-center justify-between gap-3 border-b border-[#e9e1d3] dark:border-[#2a3b58] pb-3">
            <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
              <BookOpenText className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
              <span>Текст частини лекції</span>
            </h3>

            <button
              type="button"
              onClick={() => setShowTranscript((prev) => !prev)}
              className="text-xs font-bold text-[#82632c] dark:text-[#d6ad62] hover:underline min-h-[32px]"
            >
              {showTranscript ? 'Згорнути текст' : 'Показати текст'}
            </button>
          </div>

          {showTranscript ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] font-mono-num tabular-nums">
                Частина {activeIdx + 1} · {activeChapter.wordCount} слів · ~{formatLectureDuration(activeChapter.estimatedSeconds)}
              </p>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#243044] dark:text-[#e5dec9] whitespace-pre-line">
                {activeChapter.spokenText}
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
              Текст згорнуто. Можете слухати аудіо або натиснути «Показати текст», щоб стежити очима.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
