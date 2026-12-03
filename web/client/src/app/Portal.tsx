import { useEffect, useState } from "react";
import { CURRENT_TERMS_VERSION, hasAcceptedCurrentTerms } from "@shared/terms";
import { useAuth } from "@/_core/hooks/useAuth";
import { useStudentAppearance } from "@/app/appearance";
import { LandingPage } from "@/features/landing/LandingPage";
import { OnboardingAgreementView } from "@/features/onboarding/OnboardingAgreementView";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { Shell } from "@/app/Shell";
import { pathForView, viewFromPath } from "@/app/nav";
import { STORAGE_KEYS, readStoredString, writeStored } from "@/app/storage";
import { type View, type LearningLayer } from "@/app/types";
import { Mark } from "@/components/Mark";
import { AppearanceContext } from "@/contexts/AppearanceContext";
import { AchievementsView } from "@/features/achievements/AchievementsView";
import { AdminView } from "@/features/admin/AdminView";
import { CalendarView } from "@/features/calendar/CalendarView";
import { ClassroomView } from "@/features/courses/ClassroomView";
import { CourseCatalogView } from "@/features/courses/CourseCatalogView";
import { CourseDetailView } from "@/features/courses/CourseDetailView";
import { CommunityView } from "@/features/community/CommunityView";
import { DashboardView } from "@/features/dashboard/DashboardView";
import { EvolutionView } from "@/features/evolution/EvolutionView";
import { ExamBuilderView } from "@/features/exam-builder/ExamBuilderView";
import { HelpCenterView } from "@/features/help/HelpCenterView";
import { MaterialsView } from "@/features/materials/MaterialsView";
import { MockExamsView } from "@/features/mock-exams/MockExamsView";
import { NotebookView } from "@/features/notebook/NotebookView";
import { NotificationHistoryView } from "@/features/notifications/NotificationHistoryView";
import { ProfileView } from "@/features/profile/ProfileView";
import { AdaptivePlanView } from "@/features/plan/AdaptivePlanView";
import { ProfessorDashboardView } from "@/features/professor/ProfessorDashboardView";
import { QuestionsView } from "@/features/questions/QuestionsView";
import { RandomQuestionsView } from "@/features/random-questions/RandomQuestionsView";
import { SpecificQuestionsView } from "@/features/specific-questions/SpecificQuestionsView";
import { ReviewView } from "@/features/review/ReviewView";
import { RouteView } from "@/features/route/RouteView";
import { StatsView } from "@/features/stats/StatsView";
import { TutorView } from "@/features/tutor/TutorView";

export function Portal({
  forceLanding = false,
  previewMode = false,
  onPreviewModeChange,
}: {
  forceLanding?: boolean;
  previewMode?: boolean;
  onPreviewModeChange?: (value: boolean) => void;
}) {
  const { user, loading, logout } = useAuth();
  const utils = trpc.useUtils();
  const acceptTermsMutation = trpc.auth.acceptTerms.useMutation();
  const [location, setLocation] = useLocation();
  const {
    preferences: appearance,
    updatePreferences: updateAppearance,
    resetPreferences: resetAppearance,
  } = useStudentAppearance(user?.id);
  const dark = appearance.theme === "dark";
  const toggleTheme = () =>
    updateAppearance({ theme: dark ? "light" : "dark" });

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark-mode", dark);
    document.body.classList.toggle("dark-mode", dark);
  }, [dark]);

  const courseDetailPath = /^\/cursos\/([^/]+)\/?$/.exec(location);
  const classroomPath = /^\/aulas\/([^/]+)\/?$/.exec(location);
  const active: View =
    viewFromPath(location) ??
    (courseDetailPath || classroomPath ? "courses" : "home");
  const courseId = courseDetailPath ? Number(courseDetailPath[1]) : null;
  const moduleId = classroomPath ? Number(classroomPath[1]) : null;
  const [preparedExam, setPreparedExam] = useState<{
    questionIds: number[];
    title: string;
  } | null>(null);
  const handleViewChange = (view: View) => {
    if (view !== "mock") setPreparedExam(null);
    setLocation(pathForView(view));
  };
  const startPreparedExam = (questionIds: number[], title: string) => {
    setPreparedExam({ questionIds, title });
    setLocation(pathForView("mock"));
  };

  useEffect(() => {
    if (loading || forceLanding) return;
    if ((user || previewMode) && location === "/") {
      setLocation(pathForView("home"), { replace: true });
    }
  }, [forceLanding, loading, location, previewMode, setLocation, user]);

  const [selectedLayer, setSelectedLayer] = useState<LearningLayer>(() => {
    const saved = readStoredString(STORAGE_KEYS.layer);
    return saved === "180" || saved === "trivia" || saved === "360"
      ? saved
      : "trivia";
  });
  const termsAccepted = hasAcceptedCurrentTerms(user);
  const layerProgress = trpc.layers.progress.useQuery(undefined, {
    enabled: Boolean(user) && termsAccepted,
  });
  const unlocked = (layerProgress.data?.unlocked || [
    "trivia",
  ]) as LearningLayer[];

  const layer = unlocked.includes(selectedLayer) ? selectedLayer : "trivia";
  useEffect(() => {
    if (layerProgress.isSuccess && selectedLayer !== layer) {
      setSelectedLayer(layer);
      writeStored(STORAGE_KEYS.layer, layer);
    }
  }, [layerProgress.isSuccess, selectedLayer, layer]);

  const setLayer = (next: LearningLayer) => {
    if (!unlocked.includes(next)) return;
    setSelectedLayer(next);
    writeStored(STORAGE_KEYS.layer, next);
  };

  if (loading && !forceLanding && !previewMode) {
    return (
      <div className={`portal-boot-screen ${dark ? "dark-mode" : ""}`}>
        <div className="portal-boot-card">
          <Mark />
          <span>Preparando sua estação Trivia…</span>
        </div>
      </div>
    );
  }

  const isPublicHelp = active === "help" && !forceLanding && !user && !previewMode;
  const showLanding = forceLanding || (!user && !previewMode && !isPublicHelp);
  const appearanceContext = {
    preferences: appearance,
    updatePreferences: updateAppearance,
    resetPreferences: resetAppearance,
  };
  if (isPublicHelp) {
    return (
      <HelpCenterView
        standalone
        dark={dark}
        onBackToLanding={() => setLocation("/")}
      />
    );
  }
  if (showLanding) {
    return (
      <LandingPage
        isAuthenticated={Boolean(user)}
        userName={user?.name || user?.email}
        dark={dark}
        onToggleTheme={toggleTheme}
        onEnterPreview={() => {
          onPreviewModeChange?.(true);
          setLocation(pathForView("home"));
        }}
        onGoToPortal={() => {
          onPreviewModeChange?.(false);
          setLocation(pathForView("home"));
        }}
      />
    );
  }

  if (user && !termsAccepted) {
    return (
      <OnboardingAgreementView
        userName={user.name || user.email}
        dark={dark}
        onAccept={async () => {
          await acceptTermsMutation.mutateAsync({
            version: CURRENT_TERMS_VERSION,
          });
          await utils.auth.me.invalidate();
          toast.success("Acordo aceito. Bem-vindo ao Portal Trivia!");
        }}
        onDecline={async () => {
          await logout();
          onPreviewModeChange?.(false);
          setLocation("/");
          toast.info(
            "Sessão encerrada. É necessário aceitar o Acordo do Usuário para acessar o portal."
          );
        }}
      />
    );
  }

  return (
    <AppearanceContext.Provider value={appearanceContext}>
      <Shell
        active={active}
        onChange={handleViewChange}
        layer={layer}
        onLayerChange={setLayer}
        dark={dark}
        appearance={appearance}
        onToggleTheme={toggleTheme}
        onOpenLanding={() => {
          if (user) {
            setLocation("/apresentacao");
          } else {
            onPreviewModeChange?.(false);
            setLocation("/");
          }
        }}
      >
        {active === "home" && (
          <DashboardView
            onChange={handleViewChange}
            layer={layer}
            onLayerChange={setLayer}
            unlocked={unlocked}
            readiness={
              (layerProgress.data?.readiness || {
                "180": 0,
                trivia: 0,
                "360": 0,
              }) as Record<LearningLayer, number>
            }
          />
        )}
        {active === "route" && (
          <RouteView onChange={handleViewChange} layer={layer} />
        )}
        {active === "courses" && !courseDetailPath && !classroomPath && (
          <CourseCatalogView layer={layer} dark={dark} />
        )}
        {courseId !== null && (
          <CourseDetailView courseId={courseId} dark={dark} />
        )}
        {moduleId !== null && <ClassroomView moduleId={moduleId} dark={dark} />}
        {active === "questions" && (
          <QuestionsView onChange={handleViewChange} layer={layer} />
        )}
        {active === "randomQuestions" && (
          <RandomQuestionsView layer={layer} onChange={handleViewChange} />
        )}
        {active === "specificQuestions" && (
          <SpecificQuestionsView layer={layer} onChange={handleViewChange} />
        )}
        {active === "mock" && (
          <MockExamsView
            layer={layer}
            preparedExam={preparedExam}
            onExamStarted={() => setPreparedExam(null)}
          />
        )}
        {active === "review" && <ReviewView onChange={handleViewChange} />}
        {active === "tutor" && <TutorView onChange={handleViewChange} />}
        {active === "stats" && <StatsView layer={layer} />}
        {active === "evolution" && (
          <EvolutionView
            layer={layer}
            onLayerChange={setLayer}
            unlocked={unlocked}
          />
        )}
        {active === "generator" && (
          <ExamBuilderView onStartExam={startPreparedExam} />
        )}
        {active === "notebook" && <NotebookView onChange={handleViewChange} />}
        {active === "materials" && <MaterialsView layer={layer} />}
        {active === "calendar" && <CalendarView layer={layer} />}
        {active === "notifications" && <NotificationHistoryView />}
        {active === "community" && <CommunityView />}
        {active === "plan" && <AdaptivePlanView layer={layer} />}
        {active === "share" && <AchievementsView />}
        {active === "professor" && (
          <ProfessorDashboardView onChange={handleViewChange} />
        )}
        {active === "admin" && <AdminView />}
        {active === "help" && (
          <HelpCenterView dark={dark} onNavigate={handleViewChange} />
        )}
        {active === "profile" && (
          <ProfileView
            name={
              user?.name?.trim() || user?.email?.split("@")[0] || "Visitante"
            }
            email={user?.email ?? null}
            role={
              user?.role === "admin"
                ? "Administrador"
                : user?.role === "professor"
                  ? "Professor"
                  : user
                    ? "Aluno"
                    : "Modo prévia"
            }
          />
        )}
      </Shell>
    </AppearanceContext.Provider>
  );
}
