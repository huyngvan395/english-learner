import React, { Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { AppProvider } from './context/AppContext';
import { GamificationProvider } from './context/GamificationContext';
import { RewardToastStack } from './components/GamificationStatusWidgets';
import { QuestsRewardsPage } from './modules/gamification/QuestsRewardsPage';

const Shop3DPage = React.lazy(() => import('./modules/shop/Shop3DPage'));
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { AuthModal } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TextSelectionLookup } from './components/TextSelectionLookup';
import { VocabHub } from './modules/vocab/VocabHub';
import { GrammarHub } from './modules/grammar/GrammarHub';
import { VideoHub } from './modules/video/VideoHub';
import { ToeicExamHub } from './modules/toeic/ToeicExamHub';
import { ReadingHub } from './modules/reading/ReadingHub';
import { ListeningHub } from './modules/listening/ListeningHub';
import { WritingHub } from './modules/writing/WritingHub';
import { IeltsOverviewPage } from './modules/ielts/IeltsOverviewPage';
import { IeltsPracticePage } from './modules/ielts/IeltsPracticePage';
import { IeltsTestsBankPage } from './modules/ielts/IeltsTestsBankPage';
import { IeltsReadingView } from './modules/ielts/IeltsReadingView';
import { IeltsListeningView } from './modules/ielts/IeltsListeningView';
import { IeltsSpeakingView } from './modules/ielts/IeltsSpeakingView';
import { MyVocabView } from './modules/personal/MyVocabView';
import { MyNotesView } from './modules/personal/MyNotesView';
import { AnalyticsView } from './modules/analytics/AnalyticsView';
import { CommunityHub } from './modules/community/CommunityHub';
import { UserProfilePage } from './modules/community/UserProfilePage';
import { StudyGroupsPage } from './modules/community/StudyGroupsPage';
import { StudyGroupDetailPage } from './modules/community/StudyGroupDetailPage';
import { StudyRoomsPage } from './modules/community/StudyRoomsPage';
import { DirectMessagesPage } from './modules/community/DirectMessagesPage';
import { VocabBattlePage } from './modules/community/VocabBattlePage';
import { SettingsPage } from './modules/settings/SettingsPage';
import { InviteLandingPage } from './modules/settings/InviteLandingPage';

/**
 * Safe root redirect: preserves Supabase OAuth callback tokens (#access_token=... or ?code=...)
 * until AuthContext finishes processing the session before navigating to /vocabulary.
 */
const RootRedirect: React.FC = () => {
  const { authLoading } = useAuth();
  const navigate = useNavigate();

  const hasAuthCallback =
    typeof window !== 'undefined' &&
    (window.location.hash.includes('access_token=') ||
      window.location.hash.includes('refresh_token=') ||
      window.location.hash.includes('type=recovery') ||
      window.location.search.includes('code=') ||
      window.location.search.includes('token_hash='));

  const [readyToRedirect, setReadyToRedirect] = useState(!hasAuthCallback);

  useEffect(() => {
    if (!hasAuthCallback) {
      setReadyToRedirect(true);
      return;
    }
    if (!authLoading) {
      const t = window.setTimeout(() => setReadyToRedirect(true), 250);
      return () => window.clearTimeout(t);
    }
    // Hard safety fallback in case auth callback takes longer
    const safety = window.setTimeout(() => setReadyToRedirect(true), 2200);
    return () => window.clearTimeout(safety);
  }, [hasAuthCallback, authLoading]);

  useEffect(() => {
    if (readyToRedirect) {
      navigate('/vocabulary', { replace: true });
    }
  }, [readyToRedirect, navigate]);

  if (!hasAuthCallback) {
    return <Navigate to="/vocabulary" replace />;
  }

  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-slate-300">
      <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
      <p className="text-sm font-semibold">Đang hoàn tất xác thực tài khoản Supabase...</p>
    </div>
  );
};

const AppShell: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const prevSidebarRef = React.useRef<boolean | null>(null);

  // Auto-collapse sidebar inside TOEIC exam runner (/tests/:testId) for distraction-free width
  useEffect(() => {
    const isExamRoute = /^\/tests\/[^/]+/.test(pathname);
    if (isExamRoute) {
      if (prevSidebarRef.current === null) {
        prevSidebarRef.current = sidebarCollapsed;
      }
      setSidebarCollapsed(true);
    } else if (prevSidebarRef.current !== null) {
      setSidebarCollapsed(prevSidebarRef.current);
      prevSidebarRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Always start cleanly at the top when switching routes/decks/topics so sticky Header never clips top banners
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return (
    <div className="min-h-[100dvh] flex bg-[var(--g-main)] text-[var(--ink)] overflow-x-clip">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ${
          sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-60'
        }`}
      >
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 w-full max-w-[1440px] mx-auto min-w-0 px-4 pt-5 pb-10 sm:px-6 lg:px-8">
          <ErrorBoundary resetKey={pathname}>
            <Routes>
              <Route path="/" element={<RootRedirect />} />

              <Route path="/vocabulary" element={<VocabHub />} />
              <Route path="/vocabulary/:deckId" element={<VocabHub />} />
              <Route path="/vocabulary/:deckId/:topicId" element={<VocabHub />} />

              <Route path="/grammar" element={<GrammarHub />} />
              <Route path="/grammar/:topicId" element={<GrammarHub />} />

              <Route path="/videos" element={<VideoHub />} />
              <Route path="/videos/:videoId" element={<VideoHub />} />

              <Route path="/tests" element={<ToeicExamHub />} />
              <Route path="/tests/:testId" element={<ToeicExamHub />} />

              <Route path="/reading" element={<Navigate to="/reading/part-5" replace />} />
              <Route
                path="/reading/:part"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="TOEIC Reading">
                    <ReadingHub />
                  </ErrorBoundary>
                }
              />

              <Route path="/listening" element={<Navigate to="/listening/part-1" replace />} />
              <Route path="/listening/:part" element={<ListeningHub />} />

              {/* IELTS Module Routes — Protected by dedicated ErrorBoundary */}
              <Route
                path="/ielts"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Tổng quan">
                    <IeltsOverviewPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/practice"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Luyện dạng bài">
                    <IeltsPracticePage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/tests"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Kho đề IELTS">
                    <IeltsTestsBankPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/reading"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Reading">
                    <IeltsReadingView />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/reading/:testId"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Reading">
                    <IeltsReadingView />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/listening"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Listening">
                    <IeltsListeningView />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/listening/:testId"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Listening">
                    <IeltsListeningView />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/speaking"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Speaking">
                    <IeltsSpeakingView />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/speaking/:testId"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Speaking">
                    <IeltsSpeakingView />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/ielts/writing/:testId"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="IELTS Writing">
                    <WritingHub forcedMode="ielts" />
                  </ErrorBoundary>
                }
              />

              <Route path="/writing" element={<Navigate to="/writing/translation" replace />} />
              <Route path="/writing/:mode" element={<WritingHub />} />

              <Route
                path="/community"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Cộng đồng học tập">
                    <CommunityHub />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/community/groups"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Nhóm học">
                    <StudyGroupsPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/community/groups/:slug"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Chi tiết nhóm học">
                    <StudyGroupDetailPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/community/rooms"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Phòng tự học & Luyện nói">
                    <StudyRoomsPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/community/battle"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Đấu trường Từ vựng 1vs1">
                    <VocabBattlePage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/vocab-battle"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Đấu trường Từ vựng 1vs1">
                    <VocabBattlePage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/settings"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Cài đặt">
                    <SettingsPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/quests"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Nhiệm vụ & Phần thưởng">
                    <QuestsRewardsPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/inventory"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Túi vật phẩm">
                    <QuestsRewardsPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/shop"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Cửa hàng & Phòng 3D">
                    <Suspense
                      fallback={
                        <div className="flex min-h-[40dvh] items-center justify-center gap-2 text-xs text-[var(--ink-muted)]">
                          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                          <span>Đang tải Cửa hàng 3D...</span>
                        </div>
                      }
                    >
                      <Shop3DPage />
                    </Suspense>
                  </ErrorBoundary>
                }
              />
              <Route
                path="/invite/:handle"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Lời mời kết bạn">
                    <InviteLandingPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/messages"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Tin nhắn trực tiếp">
                    <DirectMessagesPage />
                  </ErrorBoundary>
                }
              />
              <Route
                path="/profile/:userId"
                element={
                  <ErrorBoundary resetKey={pathname} sectionName="Hồ sơ người học">
                    <UserProfilePage />
                  </ErrorBoundary>
                }
              />

              <Route path="/my-vocabulary" element={<MyVocabView />} />
              <Route path="/notes" element={<MyNotesView />} />
              <Route path="/stats" element={<AnalyticsView />} />

              <Route path="*" element={<Navigate to="/vocabulary" replace />} />
            </Routes>
          </ErrorBoundary>
        </main>
      </div>
      <AuthModal />
      <TextSelectionLookup />
      <RewardToastStack />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SettingsProvider>
            <AppProvider>
              <GamificationProvider>
                <AppShell />
              </GamificationProvider>
            </AppProvider>
          </SettingsProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

export default App;
