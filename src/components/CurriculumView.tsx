import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  ExternalLink,
  Headphones,
  Map as MapIcon,
  Search,
} from 'lucide-react';
import { ALL_LESSONS } from '../data/lessons';
import { ERAS } from '../data/eras';
import { MNEMONICS } from '../data/mnemonics';
import type { CloudSyncStatus } from '../hooks/useUserProfile';
import type { LessonViewMode } from './LessonDetailView';
import { PWAInstallButton } from './PWAInstallButton';
import type { AuthUser, UserProfileState } from '../types';

interface CurriculumViewProps {
  profile: UserProfileState;
  cloudUser: AuthUser | null;
  syncStatus: CloudSyncStatus;
  onOpenAuth: () => void;
  onOpenLesson: (lessonId: string, initialMode?: LessonViewMode) => void;
  onOpenSimulator: () => void;
  onOpenAnalytics: () => void;
  onOpenAtlas: () => void;
  onOpenLibrary: () => void;
}

const VIDEO_COLLECTIONS: Array<{ title: string; era: string; query: string }> = [
  {
    title: 'Русь-Україна',
    era: 'IX–XIII століття',
    query: 'Історія України Київська Русь князі',
  },
  {
    title: 'Козацька доба',
    era: 'XVI–XVIII століття',
    query: 'Гетьманщина козацька держава історія України',
  },
  {
    title: 'Українська революція',
    era: '1917–1921 роки',
    query: 'Українська революція 1917 1921 УНР ЗУНР',
  },
  {
    title: 'Голодомор 1932–1933 рр.',
    era: 'Міжвоєнний період',
    query: 'Голодомор 1932 1933 історія України',
  },
  {
    title: 'Друга світова війна',
    era: '1939–1945 роки',
    query: 'Україна Друга світова війна 1939 1945',
  },
  {
    title: 'Незалежність України',
    era: '1991 – сьогодення',
    query: 'Відновлення незалежності України 1991',
  },
];

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  profile,
  cloudUser,
  syncStatus,
  onOpenAuth,
  onOpenLesson,
  onOpenSimulator,
  onOpenAnalytics,
  onOpenAtlas,
  onOpenLibrary,
}) => {
  const [kindFilter, setKindFilter] = useState<'all' | 'topic' | 'overview'>('all');
  const [eraFilter, setEraFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [videosOpen, setVideosOpen] = useState(false);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_LESSONS.filter((lesson) => {
      if (kindFilter !== 'all' && lesson.kind !== kindFilter) return false;
      if (eraFilter !== 'all' && lesson.eraId !== eraFilter) return false;
      if (!q) return true;
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.summaryLead.toLowerCase().includes(q) ||
        lesson.dates.some(
          (d) => d.date.toLowerCase().includes(q) || d.event.toLowerCase().includes(q),
        ) ||
        lesson.figures.some((f) => f.name.toLowerCase().includes(q)) ||
        lesson.terms.some((t) => t.term.toLowerCase().includes(q))
      );
    });
  }, [kindFilter, eraFilter, searchQuery]);

  const completedCount = profile.completedLessons.length;
  const totalCompletionPct = Math.round((completedCount / ALL_LESSONS.length) * 100);
  const nextDailyLesson =
    ALL_LESSONS.find((l) => !profile.completedLessons.includes(l.id)) ?? ALL_LESSONS[0];
  const nextDailyEra = ERAS.find((e) => e.id === nextDailyLesson.eraId);

  const lastAttempt = profile.attempts[0];
  const lastScoreDisplay = lastAttempt
    ? `${Math.round((lastAttempt.score / lastAttempt.total) * 100)}%`
    : '—';

  return (
    <div className="space-y-8">
      {/* Aristocratic Hero + Author Profile Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Navy Hero */}
        <div className="lg:col-span-7 vh-hero-gradient text-white rounded-[24px] p-6 sm:p-8 relative overflow-hidden flex flex-col justify-between gap-6 vh-shadow">
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute -top-14 right-5 text-[180px] sm:text-[220px] leading-none text-white/[0.04]"
          >
            ✦
          </span>

          <div className="relative z-10 space-y-3.5">
            <p className="font-condensed text-xs font-semibold uppercase tracking-[0.22em] text-[#d6ad62]">
              Хроніка державності · Історія починається сьогодні
            </p>
            <h1 className="leading-[1.08] text-white text-balance max-w-2xl">
              <span className="block font-display text-3xl sm:text-[42px] font-bold tracking-tight">
                Готуйся до НМТ.
              </span>
              <span className="block font-editorial italic font-semibold text-[34px] sm:text-[48px] text-[#e4c783] mt-0.5">
                Вивчай історію України.
              </span>
            </h1>
            <p className="text-sm sm:text-[15px] text-[#d3dbe6] max-w-xl leading-relaxed">
              Усі 32 теми програми, звукові лекції, 6 історичних оглядів та по 24 тести з поясненнями.{' '}
              <span className="font-mono-num text-[#e4c783] font-semibold">10–15</span> хвилин щодня — і ти впевнено складеш НМТ.
            </p>
            <p className="font-editorial italic text-[17px] sm:text-[18px] text-[#e4c783]/95 pt-1 border-t border-white/15 max-w-lg">
              «Хто не знає свого минулого, той не вартий майбутнього» — Максим Рильський
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenLesson(nextDailyLesson.id, 'notes')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#d6ad62] text-[#1b2638] text-sm font-bold hover:brightness-105 transition-all min-h-[44px] whitespace-nowrap shrink-0 shadow-[0_4px_14px_rgba(0,0,0,0.2)]"
            >
              <span>Почати урок дня →</span>
            </button>
            <button
              type="button"
              onClick={onOpenAtlas}
              className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl border border-white/25 bg-white/10 text-white text-sm font-semibold hover:bg-white/15 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
            >
              <MapIcon className="w-4 h-4 text-[#d6ad62] shrink-0" />
              <span>Історія на карті</span>
            </button>
            <button
              type="button"
              onClick={onOpenLibrary}
              className="inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl border border-white/25 bg-white/10 text-white text-sm font-semibold hover:bg-white/15 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
            >
              <BookMarked className="w-4 h-4 text-[#d6ad62] shrink-0" />
              <span>Бібліотека</span>
            </button>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="inline-flex items-center gap-2 px-3.5 py-3 rounded-xl border border-white/25 bg-white/10 text-white text-sm font-semibold hover:bg-white/15 transition-colors min-h-[44px] whitespace-nowrap shrink-0"
            >
              <span>Пробний НМТ</span>
            </button>
          </div>
        </div>

        {/* Right Ivory Profile Card with Author Portrait */}
        <div className="lg:col-span-5 rounded-[24px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 flex flex-col justify-between gap-4 vh-shadow">
          <div className="flex items-start sm:items-center gap-4">
            <img
              src="/author-portrait.jpg"
              alt="Авторка курсу VerHist"
              className="w-[92px] h-[118px] sm:w-[112px] sm:h-[144px] object-cover object-[center_35%] rounded-2xl border-[3px] border-white dark:border-[#2a3b58] shadow-[0_5px_18px_rgba(0,0,0,0.14)] shrink-0"
            />
            <div className="min-w-0 space-y-1.5">
              <span className="font-condensed text-xs font-semibold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62] block">
                Твій історичний простір
              </span>
              <h2 className="font-editorial text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] leading-tight">
                Вітаю у <span className="italic text-[#82632c] dark:text-[#d6ad62]">VerHist</span>!
              </h2>
              <p className="text-[13px] text-[#718096] dark:text-[#b4bfd0] leading-relaxed">
                Навчайся у власному темпі та зберігай свій шлях до бажаного балу НМТ.
              </p>
              {cloudUser ? (
                <p className="text-xs font-semibold text-[#477b62] dark:text-[#6fd1a2] flex items-center gap-1.5 min-w-0 pt-0.5">
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {syncStatus === 'syncing'
                      ? 'Синхронізація...'
                      : cloudUser.displayName || `@${cloudUser.username}`}
                  </span>
                </p>
              ) : (
                <p className="text-xs text-[#718096] dark:text-[#b4bfd0] pt-0.5">
                  Увійди, щоб зберігати прогрес у хмарі.
                </p>
              )}
            </div>
          </div>

          {/* Typographic Knowledge Scale Strip */}
          <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-[#e9e1d3] dark:border-[#2a3b58] text-center">
            <div>
              <p className="font-condensed text-2xl font-bold leading-none text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
                32
              </p>
              <p className="text-[11px] font-medium text-[#718096] dark:text-[#b4bfd0] mt-1">
                теми НМТ
              </p>
            </div>
            <div className="border-x border-[#e9e1d3] dark:border-[#2a3b58]">
              <p className="font-condensed text-2xl font-bold leading-none text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                128
              </p>
              <p className="text-[11px] font-medium text-[#718096] dark:text-[#b4bfd0] mt-1">
                постатей
              </p>
            </div>
            <div>
              <p className="font-condensed text-2xl font-bold leading-none text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
                6
              </p>
              <p className="text-[11px] font-medium text-[#718096] dark:text-[#b4bfd0] mt-1">
                оглядів
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 justify-center px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px] whitespace-nowrap shrink-0"
            >
              <Cloud className="w-4 h-4 shrink-0" />
              <span>{cloudUser ? 'Акаунт' : 'Увійти / Реєстрація'}</span>
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </section>

      {/* Compact Combined Progress & Next Lesson Card */}
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 vh-shadow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e9e1d3] dark:border-[#2a3b58] pb-3.5 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[#526075] dark:text-[#b4bfd0]">
            <span>
              Уроки:{' '}
              <strong className="text-[#101b2d] dark:text-[#fffdf8] font-condensed text-base tracking-wide tabular-nums">
                {completedCount}/{ALL_LESSONS.length}
              </strong>
            </span>
            <span>·</span>
            <span>
              Тестів:{' '}
              <strong className="text-[#101b2d] dark:text-[#fffdf8] font-condensed text-base tracking-wide tabular-nums">
                {profile.attempts.length}
              </strong>
            </span>
            <span>·</span>
            <span>
              Дати:{' '}
              <strong className="text-[#101b2d] dark:text-[#fffdf8] font-condensed text-base tracking-wide tabular-nums">
                {profile.masteredMnemonics.length}/{MNEMONICS.length}
              </strong>
            </span>
            <span>·</span>
            <span>
              Останній тест:{' '}
              <strong className="text-[#82632c] dark:text-[#d6ad62] font-condensed text-base tracking-wide tabular-nums">
                {lastScoreDisplay}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenAnalytics}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#82632c] dark:text-[#d6ad62] hover:underline min-h-[34px]"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Детальний прогрес</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
              <span className="font-condensed uppercase tracking-wider">Наступний крок</span>
              {' · '}
              {nextDailyLesson.kind === 'topic'
                ? `Тема ${nextDailyLesson.number}`
                : `Огляд ${nextDailyLesson.number}`}
              {' · '}
              <span className="font-editorial italic text-sm font-semibold">{nextDailyEra?.shortTitle}</span>
              {' · '}
              <span className="font-mono-num">{nextDailyLesson.timeframe}</span>
            </div>
            <h3 className="font-display text-lg sm:text-[22px] font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
              {nextDailyLesson.title}
            </h3>
            <div className="flex items-center gap-3 pt-1">
              <div className="h-[7px] flex-1 max-w-md rounded-full bg-[#eee8dc] dark:bg-[#1c2c44] overflow-hidden">
                <div
                  className="h-full vh-gold-bar transition-all duration-300"
                  style={{ width: `${Math.max(4, totalCompletionPct)}%` }}
                />
              </div>
              <span className="text-xs font-mono-num tabular-nums text-[#718096] dark:text-[#b4bfd0]">
                {totalCompletionPct}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLesson(nextDailyLesson.id, 'audio')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#192840] text-[#101b2d] dark:text-[#efe7d8] text-sm font-semibold hover:border-[#d6ad62] transition-all min-h-[42px]"
            >
              <Headphones className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
              <span>Аудіо</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenLesson(nextDailyLesson.id, 'notes')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[42px]"
            >
              <span>Читати урок</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Full Library: 32 Topics & 6 Historical Overviews */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-condensed text-xs font-semibold uppercase tracking-[0.22em] text-[#82632c] dark:text-[#d6ad62]">
              Навчальна програма
            </p>
            <h2 className="font-display text-2xl sm:text-[30px] font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Програма НМТ:{' '}
              <span className="font-editorial italic font-semibold text-[#82632c] dark:text-[#d6ad62]">
                32 теми та 6 оглядів
              </span>
            </h2>
          </div>
          <span className="font-editorial italic text-sm sm:text-base text-[#718096] dark:text-[#b4bfd0]">
            Конспект · Аудіолекція · 24 тести
          </span>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#fffdf8] dark:bg-[#131f33] border border-[#e9e1d3] dark:border-[#2a3b58] w-fit max-w-full overflow-x-auto">
            {[
              { id: 'all' as const, label: 'Усі (38)' },
              { id: 'topic' as const, label: '32 теми' },
              { id: 'overview' as const, label: '6 оглядів' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  kindFilter === tab.id
                    ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                    : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук за темою, датою чи діячем..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-sm text-[#243044] dark:text-[#efe7d8] placeholder:text-[#718096] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            />
          </div>
        </div>

        {/* Era Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setEraFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              eraFilter === 'all'
                ? 'border-[#b68a42] bg-[#f3ead7] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
            }`}
          >
            Усі періоди
          </button>
          {ERAS.map((era) => (
            <button
              key={era.id}
              type="button"
              onClick={() => setEraFilter(era.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                eraFilter === era.id
                  ? 'border-[#b68a42] bg-[#f3ead7] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
              }`}
            >
              {era.shortTitle}
            </button>
          ))}
        </div>

        {/* Lessons Grid */}
        {filteredLessons.length === 0 ? (
          <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-10 text-center space-y-2 vh-shadow">
            <p className="text-base font-semibold text-[#101b2d] dark:text-[#fffdf8]">
              За вашим запитом уроків не знайдено
            </p>
            <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
              Спробуйте очистити пошук або обрати інший історичний період.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLessons.map((lesson) => {
              const isCompleted = profile.completedLessons.includes(lesson.id);
              const score = profile.lessonScores[lesson.id];
              const era = ERAS.find((e) => e.id === lesson.eraId);
              return (
                <article
                  key={lesson.id}
                  className={`group vh-card-hover rounded-[18px] border p-5 flex flex-col justify-between gap-4 vh-shadow ${
                    lesson.kind === 'overview'
                      ? 'border-[#d6ad62]/80 bg-[#fbf5e8] dark:bg-[#1b283d] hover:border-[#b68a42]'
                      : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] hover:border-[#d6ad62]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id, 'notes')}
                    className="text-left space-y-2 focus:outline-none"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-baseline gap-2.5 min-w-0">
                        <span className="font-condensed text-[24px] font-bold leading-none text-[#82632c]/85 dark:text-[#d6ad62] tabular-nums shrink-0">
                          {lesson.kind === 'topic'
                            ? String(lesson.number).padStart(2, '0')
                            : `0${lesson.number}`}
                        </span>
                        <span className="text-xs text-[#82632c] dark:text-[#d6ad62] font-semibold truncate">
                          {lesson.kind === 'topic' ? 'Тема' : 'Огляд'}
                          {' · '}
                          <span className="font-mono-num">{lesson.timeframe}</span>
                        </span>
                      </div>
                      {isCompleted && (
                        <CheckCircle2
                          className="w-4 h-4 text-[#477b62] dark:text-[#6fd1a2] shrink-0"
                          aria-label="Вивчено"
                        />
                      )}
                    </div>

                    <h3
                      className={`${
                        lesson.kind === 'overview'
                          ? 'font-editorial text-[22px]'
                          : 'font-display text-[19px]'
                      } font-bold text-[#101b2d] dark:text-[#fffdf8] group-hover:text-[#82632c] dark:group-hover:text-[#d6ad62] transition-colors leading-snug`}
                    >
                      {lesson.title}
                    </h3>

                    <p className="text-[13px] text-[#718096] dark:text-[#b4bfd0] line-clamp-2 leading-relaxed">
                      {lesson.summaryLead}
                    </p>
                  </button>

                  <div className="pt-3 border-t border-[#e9e1d3] dark:border-[#2a3b58] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#718096] dark:text-[#b4bfd0] truncate min-w-0">
                      <span className="font-editorial italic text-[13.5px] font-semibold text-[#526075] dark:text-[#c7d0dd]">
                        {era?.shortTitle}
                      </span>
                      {score ? (
                        <span className="text-[#82632c] dark:text-[#d6ad62] font-mono-num font-semibold tabular-nums">
                          {' '}
                          · {score.best}/{score.total}
                        </span>
                      ) : (
                        ' · 24 питання'
                      )}
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenLesson(lesson.id, 'audio')}
                        title="Слухати звукову лекцію"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#192840] font-semibold text-[#82632c] dark:text-[#d6ad62] hover:border-[#d6ad62] transition-colors whitespace-nowrap min-h-[34px]"
                      >
                        <Headphones className="w-3.5 h-3.5" />
                        <span>Аудіо</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenLesson(lesson.id, 'notes')}
                        className="inline-flex items-center gap-1 font-bold text-[#101b2d] dark:text-[#d6ad62] hover:underline whitespace-nowrap min-h-[34px]"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Відкрити</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Collapsible Video Library section */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 vh-shadow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-condensed text-xs font-semibold uppercase tracking-[0.2em] text-[#82632c] dark:text-[#d6ad62]">
              Додаткові матеріали
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Відеотека за епохами{' '}
              <span className="font-editorial italic font-semibold text-[#82632c] dark:text-[#d6ad62]">
                (6 добірок)
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setVideosOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#192840] text-xs sm:text-sm font-bold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] transition-colors min-h-[40px]"
          >
            <span>{videosOpen ? 'Згорнути відео' : 'Показати добірки'}</span>
            {videosOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {videosOpen && (
          <div className="vh-panel-open grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
            {VIDEO_COLLECTIONS.map((vid) => (
              <div
                key={vid.title}
                className="rounded-[16px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <span className="font-editorial italic text-sm font-semibold text-[#82632c] dark:text-[#d6ad62]">
                    {vid.era}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                    {vid.title}
                  </h3>
                  <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                    Відеоогляди, карти та розбір дат за запитом «{vid.query}».
                  </p>
                </div>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(vid.query)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8b682c] dark:text-[#d6ad62] hover:underline min-h-[34px] w-fit"
                >
                  <span>Дивитись на YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
