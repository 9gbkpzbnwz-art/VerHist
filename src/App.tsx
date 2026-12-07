import { useCallback, useState } from 'react';
import { AiTutorDrawer } from './components/AiTutorDrawer';
import { AnalyticsView } from './components/AnalyticsView';
import { CurriculumView } from './components/CurriculumView';
import { LessonDetailView } from './components/LessonDetailView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MnemonicsView } from './components/MnemonicsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { SimulatorHubView } from './components/SimulatorHubView';
import { TopBar, type AppTab } from './components/TopBar';
import { getLessonById } from './data/lessons';
import { useUserProfile } from './hooks/useUserProfile';
import type { AiChatContext } from './types';

const TAB_LABELS: Record<AppTab, string> = {
  curriculum: 'Головна',
  simulator: 'Діагностика й НМТ',
  mnemonics: 'Асоціації',
  analytics: 'Прогрес',
  profile: 'Профіль',
};

export default function App() {
  const {
    profile,
    currentAvatar,
    setName,
    setAvatarId,
    setGoalScore,
    toggleTheme,
    toggleLessonCompleted,
    recordQuizAttempt,
    recordDiagnosticSeenIds,
    toggleMnemonicMastered,
    resetProgress,
  } = useUserProfile();

  const [activeTab, setActiveTab] = useState<AppTab>('curriculum');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiContext, setAiContext] = useState<AiChatContext | undefined>(undefined);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);

  const selectedLesson = selectedLessonId ? getLessonById(selectedLessonId) : undefined;

  const handleSelectTab = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    if (tab !== 'curriculum') {
      setSelectedLessonId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLesson = useCallback((lessonId: string) => {
    setSelectedLessonId(lessonId);
    setActiveTab('curriculum');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenAiChat = useCallback((prompt?: string, context?: AiChatContext) => {
    setAiContext(context);
    if (prompt) {
      setPendingAiPrompt(prompt);
    }
    setAiOpen(true);
  }, []);

  const pageLabel = selectedLesson
    ? selectedLesson.kind === 'topic'
      ? `Тема ${selectedLesson.number}`
      : `Огляд ${selectedLesson.number}`
    : TAB_LABELS[activeTab];

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f1e5] dark:bg-[#0c1422] text-[#243044] dark:text-[#efe7d8]">
      <OfflineIndicator />

      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAiChat={() =>
          handleOpenAiChat(undefined, selectedLesson ? { topicTitle: selectedLesson.title } : undefined)
        }
        currentAvatar={currentAvatar}
        pageLabel={pageLabel}
      />

      <main className="flex-1 max-w-[1180px] w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'curriculum' && selectedLesson ? (
          <LessonDetailView
            lesson={selectedLesson}
            isCompleted={profile.completedLessons.includes(selectedLesson.id)}
            bestScore={profile.lessonScores[selectedLesson.id]}
            onBack={() => setSelectedLessonId(null)}
            onToggleComplete={toggleLessonCompleted}
            onRecordAttempt={recordQuizAttempt}
            onAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
          />
        ) : activeTab === 'curriculum' ? (
          <CurriculumView
            profile={profile}
            onOpenLesson={handleOpenLesson}
            onQuickAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
            onOpenSimulator={() => handleSelectTab('simulator')}
          />
        ) : activeTab === 'simulator' ? (
          <SimulatorHubView
            profile={profile}
            onRecordAttempt={recordQuizAttempt}
            onRecordDiagnosticSeenIds={recordDiagnosticSeenIds}
            onAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
          />
        ) : activeTab === 'mnemonics' ? (
          <MnemonicsView
            masteredIds={profile.masteredMnemonics}
            onToggleMastered={toggleMnemonicMastered}
            onAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsView
            profile={profile}
            onOpenLesson={handleOpenLesson}
            onOpenSimulator={() => handleSelectTab('simulator')}
          />
        ) : (
          <ProfileView
            profile={profile}
            currentAvatar={currentAvatar}
            onSetName={setName}
            onSetAvatarId={setAvatarId}
            onSetGoalScore={setGoalScore}
            onToggleTheme={toggleTheme}
            onResetProgress={resetProgress}
          />
        )}
      </main>

      <footer className="hidden md:block text-center text-xs text-[#718096] dark:text-[#b4bfd0] pb-8 px-4">
        VerHist · Вивчай історію крок за кроком · Навчальні матеріали для підготовки до НМТ
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAiChat={() =>
          handleOpenAiChat(undefined, selectedLesson ? { topicTitle: selectedLesson.title } : undefined)
        }
      />

      <AiTutorDrawer
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        context={aiContext}
        pendingPrompt={pendingAiPrompt}
        onClearPendingPrompt={() => setPendingAiPrompt(null)}
      />
    </div>
  );
}
