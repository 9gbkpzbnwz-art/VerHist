import { useCallback, useRef, useState } from 'react';
import { AiTutorDrawer } from './components/AiTutorDrawer';
import { AnalyticsView } from './components/AnalyticsView';
import { AtlasView } from './components/AtlasView';
import { AuthModal } from './components/AuthModal';
import { CareerView } from './components/CareerView';
import { CurriculumView } from './components/CurriculumView';
import { HistoryGamesView } from './components/HistoryGamesView';
import { LessonDetailView, type LessonViewMode } from './components/LessonDetailView';
import { LibraryView } from './components/LibraryView';
import { MnemonicsView } from './components/MnemonicsView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { SimulatorHubView } from './components/SimulatorHubView';
import { SnowfallOverlay, useSnowSettings } from './components/SnowfallOverlay';
import { SupportView } from './components/SupportView';
import { TopBar, type AppTab } from './components/TopBar';
import { getLessonById } from './data/lessons';
import { useScrollReveal } from './hooks/useScrollReveal';
import { useUserProfile } from './hooks/useUserProfile';
import type { AiChatContext } from './types';

export default function App() {
  const {
    profile,
    currentAvatar,
    cloudUser,
    syncStatus,
    authMessage,
    authIsError,
    signIn,
    signUp,
    resetPassword,
    signOut,
    syncNow,
    setName,
    setAvatarId,
    setGoalScore,
    toggleTheme,
    toggleLessonCompleted,
    recordQuizAttempt,
    recordDiagnosticSeenIds,
    toggleMnemonicMastered,
    toggleFavoriteQuote,
    toggleFavoriteUniversity,
    toggleFavoriteLibrary,
    recordAtlasTaskCompleted,
    setLatestMood,
    saveCareerResult,
    recordGameResult,
    resetProgress,
  } = useUserProfile();

  const [activeTab, setActiveTab] = useState<AppTab>('curriculum');
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [lessonInitialMode, setLessonInitialMode] = useState<LessonViewMode>('notes');

  const [aiOpen, setAiOpen] = useState(false);
  const [aiContext, setAiContext] = useState<AiChatContext | undefined>(undefined);
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const {
    settings: snowSettings,
    updateSettings: updateSnowSettings,
    resetSettings: resetSnowSettings,
  } = useSnowSettings();

  const selectedLesson = selectedLessonId ? getLessonById(selectedLessonId) : undefined;

  const handleSelectTab = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    if (tab !== 'curriculum') {
      setSelectedLessonId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLesson = useCallback(
    (lessonId: string, initialMode: LessonViewMode = 'notes') => {
      setLessonInitialMode(initialMode);
      setSelectedLessonId(lessonId);
      setActiveTab('curriculum');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleOpenAiChat = useCallback((prompt?: string, context?: AiChatContext) => {
    setAiContext(context);
    if (prompt) {
      setPendingAiPrompt(prompt);
    }
    setAiOpen(true);
  }, []);

  const viewKey = `${activeTab}:${selectedLessonId ?? ''}`;
  const mainContentRef = useRef<HTMLDivElement | null>(null);
  useScrollReveal(mainContentRef, viewKey);

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f1e5] dark:bg-[#0c1422] text-[#243044] dark:text-[#efe7d8] overflow-x-hidden">
      <SnowfallOverlay settings={snowSettings} theme={profile.theme} />
      <OfflineIndicator />

      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenAiChat={() =>
          handleOpenAiChat(undefined, selectedLesson ? { topicTitle: selectedLesson.title } : undefined)
        }
        onOpenAuth={() => setAuthModalOpen(true)}
        theme={profile.theme}
        onToggleTheme={toggleTheme}
        snowSettings={snowSettings}
        onUpdateSnow={updateSnowSettings}
        onResetSnow={resetSnowSettings}
        isSignedIn={Boolean(cloudUser)}
        currentAvatar={currentAvatar}
      />

      <main className="flex-1 max-w-[1180px] w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 pb-10 sm:pb-12">
        <div ref={mainContentRef} key={viewKey} className="vh-section-enter">
          {activeTab === 'curriculum' && selectedLesson ? (
            <LessonDetailView
              lesson={selectedLesson}
              initialMode={lessonInitialMode}
              autoPlayAudio={lessonInitialMode === 'audio'}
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
              cloudUser={cloudUser}
              syncStatus={syncStatus}
              onOpenAuth={() => setAuthModalOpen(true)}
              onOpenLesson={handleOpenLesson}
              onOpenSimulator={() => handleSelectTab('simulator')}
              onOpenAnalytics={() => handleSelectTab('analytics')}
              onOpenAtlas={() => handleSelectTab('atlas')}
              onOpenLibrary={() => handleSelectTab('library')}
            />
          ) : activeTab === 'atlas' ? (
            <AtlasView
              completedAtlasIds={profile.atlasCompletedIds ?? []}
              atlasQuizBest={profile.atlasQuizBest}
              onCompleteTask={recordAtlasTaskCompleted}
              onRecordAttempt={recordQuizAttempt}
              onAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
            />
          ) : activeTab === 'library' ? (
            <LibraryView
              favoriteIds={profile.favoriteLibraryIds ?? []}
              onToggleFavorite={toggleFavoriteLibrary}
              onOpenLesson={(lessonId) => handleOpenLesson(lessonId, 'notes')}
              onOpenAtlas={() => handleSelectTab('atlas')}
              onAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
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
          ) : activeTab === 'game' ? (
            <HistoryGamesView
              gameStats={profile.gameStats}
              onRecordGameResult={recordGameResult}
              onAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
            />
          ) : activeTab === 'support' ? (
            <SupportView
              favoriteQuoteIds={profile.favoriteQuoteIds}
              latestMoodId={profile.latestMood?.moodId}
              onToggleFavoriteQuote={toggleFavoriteQuote}
              onSelectMood={setLatestMood}
              onOpenMnemonics={() => handleSelectTab('mnemonics')}
              onOpenCurriculum={() => handleSelectTab('curriculum')}
              onAskAi={(prompt, ctx) => handleOpenAiChat(prompt, ctx)}
            />
          ) : activeTab === 'career' ? (
            <CareerView
              profile={profile}
              onSaveCareerResult={saveCareerResult}
              onToggleFavoriteUniversity={toggleFavoriteUniversity}
              onOpenSimulator={() => handleSelectTab('simulator')}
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
              cloudUser={cloudUser}
              syncStatus={syncStatus}
              onOpenAuth={() => setAuthModalOpen(true)}
              onSignOut={signOut}
              onSetName={setName}
              onSetAvatarId={setAvatarId}
              onSetGoalScore={setGoalScore}
              onToggleTheme={toggleTheme}
              onResetProgress={resetProgress}
              onOpenLesson={handleOpenLesson}
              onOpenSimulator={() => handleSelectTab('simulator')}
              onOpenAtlas={() => handleSelectTab('atlas')}
            />
          )}
        </div>
      </main>

      <footer className="hidden md:block text-center text-xs text-[#718096] dark:text-[#b4bfd0] pb-8 px-4">
        VerHist · Вивчай історію крок за кроком · Навчальні матеріали для підготовки до НМТ
      </footer>

      <AiTutorDrawer
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        context={aiContext}
        pendingPrompt={pendingAiPrompt}
        onClearPendingPrompt={() => setPendingAiPrompt(null)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        cloudUser={cloudUser}
        syncStatus={syncStatus}
        authMessage={authMessage}
        authIsError={authIsError}
        onSignIn={signIn}
        onSignUp={signUp}
        onResetPassword={resetPassword}
        onSignOut={signOut}
        onSyncNow={syncNow}
      />
    </div>
  );
}
