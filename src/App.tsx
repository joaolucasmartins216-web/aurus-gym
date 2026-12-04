import React, { Suspense, lazy, useState, useEffect, useMemo, useRef, useCallback, ChangeEvent } from 'react';
import {
  ActiveWorkoutSession,
  BackupData,
  BiometricMetrics,
  BodyPartKey,
  CompletedWorkout,
  ExerciseItem,
  SetLog,
  UserProfile,
  WorkoutDay
} from './types';
import { calculateGoldenAnalysis } from './utils/goldenMath';
import { ALL_WEEK_DAYS, HYBRID_WORKOUT_TEMPLATE } from './utils/constants';
import { exportFullBackupJSON, repository, validateBackupPayload } from './data';
import {
  buildExerciseCatalog,
  synthesizeCatalogEntryFromWorkoutItem
} from './utils/exerciseCatalog';
import {
  generateAlgorithmicCoachReply,
  generateAlgorithmicExerciseSwap,
  generateAlgorithmicWorkoutPlan
} from './utils/localCoachEngine';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ArenaView } from './components/ArenaView';
import { DailyGuideModal } from './components/DailyGuideModal';
import { BottomNav } from './components/BottomNav';
import { DashboardHomeView } from './components/DashboardHomeView';
import { WorkoutSummaryModal } from './components/WorkoutSummaryModal';
import type { ProfileSubView } from './components/ProfileSettingsView';
import { OnboardingFlowModal } from './components/OnboardingFlowModal';
import {
  AiReformulateProtectionModal,
  BackupImportConfirmModal
} from './components/ResumeSessionModal';
import { isDemoCheckin } from './utils/dashboardLogic';
import {
  applyAiReformulationWithSessionProtection,
  canSwapExerciseInSession,
  computeMainElapsedSec,
  countCompletedSetsInSession,
  createInitialRestTimerState,
  createInitialStopwatchState,
  createSessionId,
  finalizeWorkoutSessionIdempotent,
  startRestTimerState,
  startStopwatchState,
  toggleSetCompletionPure,
  toggleStopwatchState
} from './utils/sessionEngine';
import { RestFinishedBanner, ToastBanner } from './app/AppBanners';
import { useAndroidShell } from './app/useAndroidShell';
import { usePersistedState } from './app/usePersistedState';
import { useScreenWakeLock } from './app/useScreenWakeLock';
import { useToast } from './app/useToast';
import { useWorkoutClock } from './app/useWorkoutClock';
import {
  buildCheckinRecord,
  buildDemoCheckins,
  buildDynamicWorkouts,
  buildFreshSetsForExercise,
  pickInitialDayId,
  resolveActiveDays
} from './app/workoutPlan';

// Telas abertas com menos frequência: carregadas só quando o usuário entra nelas.
const lazyNamed = <T extends Record<string, any>, K extends keyof T>(loader: () => Promise<T>, name: K) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));
const BiometricsWizard = lazyNamed(() => import('./components/BiometricsWizard'), 'BiometricsWizard');
const Scanner3DView = lazyNamed(() => import('./components/Scanner3DView'), 'Scanner3DView');
const ExercisesLibraryView = lazyNamed(() => import('./components/ExercisesLibraryView'), 'ExercisesLibraryView');
const EvolutionView = lazyNamed(() => import('./components/EvolutionView'), 'EvolutionView');
const ProfileSettingsView = lazyNamed(() => import('./components/ProfileSettingsView'), 'ProfileSettingsView');

export default function App() {
  // Load persisted incomplete session once on boot
  const [initialPersistedSession] = useState<ActiveWorkoutSession | null>(() => repository.get('activeSession'));

  // Navigation & UI States
  const [activeTab, setActiveTab] = useState<string>(() =>
    initialPersistedSession ? 'executar' : 'inicio'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { notification, showToast } = useToast();
  const [showDailyGuideModal, setShowDailyGuideModal] = useState(false);

  // Profile & Biometrics
  const [profile, setProfile] = usePersistedState('profile');
  const [metrics, setMetrics] = usePersistedState('metrics');
  const [wizardStep, setWizardStep] = useState(1);
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(() => repository.get('onboardingDone'));
  const [isSavingMetrics, setIsSavingMetrics] = useState(false);

  // 3D Scanner Selected Part
  const [selectedPartKey, setSelectedPartKey] = useState<BodyPartKey>('ombros');

  // Workouts & Arena
  const [customAiWorkouts, setCustomAiWorkouts] = usePersistedState('customWorkouts');
  const [selectedDayId, setSelectedDayId] = useState<string>(
    () =>
      initialPersistedSession?.dayId ||
      pickInitialDayId(resolveActiveDays(repository.get('profile').diasSelecionados), Date.now())
  );
  const [activeExerciseIndex, setActiveExerciseIndex] = useState<number>(
    () => initialPersistedSession?.activeExerciseIndex ?? 0
  );
  const [arenaPhase, setArenaPhase] = useState<'mobilidade' | 'hipertrofia' | 'cardio'>(
    () => initialPersistedSession?.arenaPhase ?? 'hipertrofia'
  );

  // Arena session state
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    () => initialPersistedSession?.sessionId ?? null
  );
  const [sessionStartedAtMs, setSessionStartedAtMs] = useState<number | null>(
    () => initialPersistedSession?.startedAtMs ?? null
  );
  const [mobilityChecked, setMobilityChecked] = useState<Record<string, boolean>>(
    () => initialPersistedSession?.mobilityChecked ?? {}
  );
  const [cardioCompleted, setCardioCompleted] = useState<boolean>(
    () => initialPersistedSession?.cardioCompleted ?? false
  );
  const [sessionSets, setSessionSets] = useState<Record<string, SetLog[]>>(
    () => initialPersistedSession?.sessionSets ?? {}
  );
  const [lastExerciseWeights, setLastExerciseWeights] = usePersistedState('lastWeights');
  const [isSavingWorkout, setIsSavingWorkout] = useState(false);
  const [swappingExerciseId, setSwappingExerciseId] = useState<string | null>(null);

  // Resume, Discard & Summary Modals
  const [showResumeBanner, setShowResumeBanner] = useState<boolean>(
    () => !!initialPersistedSession
  );
  const [showDiscardModal, setShowDiscardModal] = useState<boolean>(false);
  const [pendingSwitchDayId, setPendingSwitchDayId] = useState<string | null>(null);
  const [pendingAiReformulation, setPendingAiReformulation] = useState<{
    scope: 'week' | 'day';
    customPrompt?: string;
  } | null>(null);
  const [pendingBackupImport, setPendingBackupImport] = useState<{
    data: Partial<BackupData>;
    hasActiveSessionInBackup: boolean;
  } | null>(null);
  const [completedWorkoutSummary, setCompletedWorkoutSummary] = useState<CompletedWorkout | null>(
    null
  );
  const isFinishingRef = useRef<boolean>(false);


  // AI & Coach
  const [isGeneratingAiWorkout, setIsGeneratingAiWorkout] = useState(false);
  const [isAskingCoach, setIsAskingCoach] = useState(false);
  const [aiCoachMessages, setAiCoachMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Olá! Sou o Arquiteto Biomecânico IA do AURUS GYM. Analisei suas medidas corporais pela Proporção Áurea (Φ = 1.618) e Fórmula de McCallum. Posso recalibrar toda a sua semana de treinos focando nas regiões prioritárias do seu Avatar 3D ou ajustar exercícios para o seu esporte!'
    }
  ]);

  // History, Checkins & Custom Exercises Catalog
  const [checkins, setCheckins] = usePersistedState('checkins');
  const [workoutHistory, setWorkoutHistory] = usePersistedState('workoutHistory');
  const [customExercises, setCustomExercises] = usePersistedState('customExercises');
  const [preferences, setPreferences] = usePersistedState('preferences');
  const [profileSubView, setProfileSubView] = useState<ProfileSubView>('profile_home');
  const [initialEvolutionExerciseId, setInitialEvolutionExerciseId] = useState<string | null>(null);
  const [initialEvolutionSubView, setInitialEvolutionSubView] = useState<
    'overview' | 'exercise' | 'history' | 'measures' | null
  >(null);
  const [initialExercisesSubView, setInitialExercisesSubView] = useState<
    'library' | 'routine' | 'ai' | null
  >(null);
  const [showOnboardingModal, setShowOnboardingModal] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('onboarding') === '1') return true;
    }
    return false;
  });
  const [isSavingCheckin, setIsSavingCheckin] = useState(false);

  // Relógios da sessão (cronômetro e descanso)
  const clock = useWorkoutClock(initialPersistedSession, preferences);
  const {
    stopwatch,
    setStopwatch,
    restTimer,
    setRestTimer,
    setNowMs,
    timerFinishedAlert,
    setTimerFinishedAlert
  } = clock;

  // Pure Golden Ratio calculation
  const goldenAnalysis = useMemo(() => {
    return calculateGoldenAnalysis(metrics);
  }, [metrics]);

  // Active training days
  const activeSelectedDays = useMemo(
    () => resolveActiveDays(profile.diasSelecionados),
    [profile.diasSelecionados]
  );

  // Dynamic Workouts
  const dynamicWorkouts = useMemo(
    () =>
      buildDynamicWorkouts({
        customAiWorkouts,
        goldenAnalysis,
        esporteComplementar: profile.esporteComplementar,
        activeSelectedDays
      }),
    [customAiWorkouts, goldenAnalysis, profile.esporteComplementar, activeSelectedDays]
  );

  const currentDayWorkout = useMemo(() => {
    return dynamicWorkouts.find((d) => d.id === selectedDayId) || dynamicWorkouts[0];
  }, [dynamicWorkouts, selectedDayId]);

  useEffect(() => {
    if (dynamicWorkouts.length > 0 && !dynamicWorkouts.some((d) => d.id === selectedDayId)) {
      setSelectedDayId(dynamicWorkouts[0].id);
    }
  }, [dynamicWorkouts, selectedDayId]);

  // Initialize sets for current day workout (preserving any existing or extra sets)
  useEffect(() => {
    if (!currentDayWorkout) return;
    setSessionSets((prev) => {
      let changed = false;
      const updated = { ...prev };
      currentDayWorkout.exercises.forEach((ex) => {
        if (!updated[ex.id] || updated[ex.id].length === 0) {
          changed = true;
          updated[ex.id] = buildFreshSetsForExercise(ex, lastExerciseWeights);
        }
      });
      return changed ? updated : prev;
    });
  }, [currentDayWorkout, lastExerciseWeights]);

  // Tela acesa durante o treino (se a preferência estiver ligada)
  useScreenWakeLock(
    preferences.keepScreenAwake && stopwatch.status === 'running' && activeTab === 'executar'
  );
  // Compute live display values from timestamps
  const { workoutElapsedSec, timerSeconds } = clock;
  const workoutStopwatchRunning = stopwatch.status === 'running';
  const timerTarget = restTimer.targetSec;
  const timerRunning = restTimer.status === 'running';

  // Build current ActiveWorkoutSession snapshot and auto-save whenever session is running/paused
  const activeSessionSnapshot = useMemo<ActiveWorkoutSession | null>(() => {
    if (stopwatch.status === 'not_started') {
      return null;
    }
    const sid = activeSessionId || `sess_${sessionStartedAtMs || Date.now()}_${selectedDayId}`;
    return {
      sessionId: sid,
      dayId: selectedDayId,
      dayTitle: currentDayWorkout?.title || 'Treino',
      status: stopwatch.status,
      startedAtMs: sessionStartedAtMs || stopwatch.startedAtMs || Date.now(),
      updatedAtMs: Date.now(),
      activeExerciseIndex,
      arenaPhase,
      mobilityChecked,
      cardioCompleted,
      sessionSets,
      customExercisesAdded: [],
      stopwatch,
      restTimer
    };
  }, [
    stopwatch,
    activeSessionId,
    sessionStartedAtMs,
    selectedDayId,
    currentDayWorkout?.title,
    activeExerciseIndex,
    arenaPhase,
    mobilityChecked,
    cardioCompleted,
    sessionSets,
    restTimer
  ]);

  useEffect(() => {
    if (activeSessionSnapshot) {
      repository.set('activeSession', activeSessionSnapshot);
    }
  }, [activeSessionSnapshot]);

  // A restauração do backup nativo do Android acontece em main.tsx (initDataLayer),
  // ANTES desta tela montar — por isso os estados acima já nascem com os dados restaurados.

  // Botão Voltar do Android, salvamento em segundo plano e ressincronia ao voltar
  useAndroidShell({
    backState: {
      activeTab,
      profileSubView,
      isMobileMenuOpen: mobileMenuOpen,
      showGuideModal: showDailyGuideModal,
      showOnboardingModal,
      hasCompletedWorkoutSummary: Boolean(completedWorkoutSummary),
      showDiscardModal,
      hasPendingAiReformulation: Boolean(pendingAiReformulation),
      hasPendingBackupImport: Boolean(pendingBackupImport),
      isRestModalOpen: Boolean(restTimer.isModalOpen && restTimer.status !== 'idle')
    },
    activeSession: activeSessionSnapshot,
    actions: {
      closeRestModal: () => setRestTimer((prev) => ({ ...prev, isModalOpen: false })),
      closeDiscardModal: () => {
        setShowDiscardModal(false);
        setPendingSwitchDayId(null);
      },
      closeAiReformulationModal: () => setPendingAiReformulation(null),
      closeBackupImportModal: () => setPendingBackupImport(null),
      closeWorkoutSummary: () => setCompletedWorkoutSummary(null),
      closeGuideModal: () => setShowDailyGuideModal(false),
      closeOnboardingModal: () => setShowOnboardingModal(false),
      closeMobileMenu: () => setMobileMenuOpen(false),
      resetProfileSubView: () => setProfileSubView('profile_home'),
      navigateHome: () => setActiveTab('inicio'),
      onResume: clock.resyncClocks
    }
  });

  // Explicit helper to ensure session is started when user initiates workout or logs a set
  const ensureSessionStarted = useCallback(
    (dayIdOverride?: string) => {
      const currentNow = Date.now();
      const targetDay = dayIdOverride || selectedDayId;
      setActiveSessionId((prev) => prev || createSessionId(currentNow, targetDay));
      setSessionStartedAtMs((prev) => prev || currentNow);
      setStopwatch((prev) =>
        prev.status === 'not_started' ? startStopwatchState(prev, currentNow) : prev
      );
      setNowMs(currentNow);
    },
    [selectedDayId]
  );

  const handleStartSessionExplicit = useCallback(() => {
    ensureSessionStarted();
    setShowResumeBanner(false);
    showToast('Sessão de treino iniciada! Bom treino!', 'emerald');
  }, [ensureSessionStarted, showToast]);

  const handleStartWorkoutFromDashboard = useCallback(
    (dayId?: string) => {
      const targetDayId = dayId || selectedDayId;
      // If an active session already exists on another day, navigate to Arena and show Resume Banner
      if (stopwatch.status !== 'not_started' && targetDayId !== selectedDayId) {
        setShowResumeBanner(true);
        setActiveTab('executar');
        return;
      }
      if (targetDayId !== selectedDayId) {
        setSelectedDayId(targetDayId);
        setActiveExerciseIndex(0);
      }
      ensureSessionStarted(targetDayId);
      setActiveTab('executar');
    },
    [selectedDayId, stopwatch.status, ensureSessionStarted]
  );

  const handleSelectDayInArena = useCallback(
    (newDayId: string) => {
      if (newDayId === selectedDayId) return;
      const { completedSets } = countCompletedSetsInSession(
        currentDayWorkout?.exercises || [],
        sessionSets
      );
      if (stopwatch.status !== 'not_started' || completedSets > 0) {
        // Protect active session from accidental loss
        setPendingSwitchDayId(newDayId);
        setShowDiscardModal(true);
        return;
      }
      setSelectedDayId(newDayId);
      setActiveExerciseIndex(0);
    },
    [selectedDayId, currentDayWorkout?.exercises, sessionSets, stopwatch.status]
  );

  const handleSelectDayOnDashboard = useCallback(
    (newDayId: string) => {
      if (newDayId === selectedDayId) return;
      if (stopwatch.status !== 'not_started') {
        showToast(
          'Há um treino em andamento na Arena. Continue ou descarte a sessão atual antes de trocar de dia.',
          'gold'
        );
        setShowResumeBanner(true);
        setActiveTab('executar');
        return;
      }
      setSelectedDayId(newDayId);
      setActiveExerciseIndex(0);
    },
    [selectedDayId, stopwatch.status, showToast]
  );

  const handleToggleStopwatch = useCallback(() => {
    const currentNow = Date.now();
    if (stopwatch.status === 'not_started') {
      ensureSessionStarted();
      return;
    }
    setStopwatch((prev) => toggleStopwatchState(prev, currentNow));
    setNowMs(currentNow);
  }, [stopwatch.status, ensureSessionStarted]);

  const handleStartRestTimer = useCallback(
    (seconds: number, meta?: { exercise?: ExerciseItem; completedSetNumber?: number; updatedSets?: SetLog[] }) => {
      const currentNow = Date.now();
      ensureSessionStarted();
      setTimerFinishedAlert(false);

      const ex = meta?.exercise || currentDayWorkout?.exercises[activeExerciseIndex];
      const setsForEx = meta?.updatedSets || (ex ? sessionSets[ex.id] || [] : []);
      const nextPending = setsForEx.find((s) => !s.completed);

      setRestTimer(
        startRestTimerState(seconds, currentNow, {
          exerciseId: ex?.id ?? null,
          exerciseName: ex?.name ?? null,
          completedSetNumber: meta?.completedSetNumber ?? null,
          nextSetNumber: nextPending?.setNumber ?? null,
          nextSetWeight: nextPending?.weight ?? null,
          nextSetReps: nextPending?.reps ?? null,
          openModal: true
        })
      );
      setNowMs(currentNow);
    },
    [ensureSessionStarted, currentDayWorkout, activeExerciseIndex, sessionSets]
  );

  const handleAdjustRestTimer = clock.adjustRestTimer;
  const handleTogglePauseRestTimer = clock.togglePauseRestTimer;
  const handleResetRestTimer = clock.resetRestTimer;

  const handleOpenRestModal = useCallback(() => {
    setRestTimer((prev) => {
      if (prev.status === 'idle') {
        const activeEx = currentDayWorkout?.exercises[activeExerciseIndex];
        return startRestTimerState(activeEx?.rest || 60, Date.now(), {
          exerciseId: activeEx?.id ?? null,
          exerciseName: activeEx?.name ?? null,
          openModal: true
        });
      }
      return { ...prev, isModalOpen: true };
    });
  }, [currentDayWorkout, activeExerciseIndex]);

  const handleMinimizeRestModal = clock.minimizeRestModal;

  const resetActiveSessionState = useCallback(
    (targetDayWorkout?: WorkoutDay, weightsMap: Record<string, number> = lastExerciseWeights) => {
      repository.set('activeSession', null);
      setActiveSessionId(null);
      setSessionStartedAtMs(null);
      setStopwatch(createInitialStopwatchState());
      setRestTimer(createInitialRestTimerState(60));
      setMobilityChecked({});
      setCardioCompleted(false);
      setActiveExerciseIndex(0);
      setArenaPhase('hipertrofia');
      setShowResumeBanner(false);
      setShowDiscardModal(false);
      setTimerFinishedAlert(false);

      if (targetDayWorkout) {
        const freshSets: Record<string, SetLog[]> = {};
        targetDayWorkout.exercises.forEach((ex) => {
          freshSets[ex.id] = buildFreshSetsForExercise(ex, weightsMap);
        });
        setSessionSets(freshSets);
      } else {
        setSessionSets({});
      }
    },
    [lastExerciseWeights]
  );

  const handleConfirmDiscardSession = useCallback(() => {
    const targetDayId = pendingSwitchDayId || selectedDayId;
    setPendingSwitchDayId(null);
    setSelectedDayId(targetDayId);

    const targetDay =
      dynamicWorkouts.find((d) => d.id === targetDayId) || currentDayWorkout;
    resetActiveSessionState(targetDay, lastExerciseWeights);

    showToast('Sessão descartada. Nenhum dado foi salvo no histórico.', 'gold');
  }, [
    pendingSwitchDayId,
    selectedDayId,
    dynamicWorkouts,
    currentDayWorkout,
    lastExerciseWeights,
    resetActiveSessionState,
    showToast
  ]);

  const handleCancelDiscardSession = useCallback(() => {
    setPendingSwitchDayId(null);
    setShowDiscardModal(false);
  }, []);

  const handleMetricChange = (field: keyof BiometricMetrics, value: any) => {
    setMetrics((prev) => ({
      ...prev,
      [field]: value === '' ? '' : parseFloat(value) || 0
    }));
  };

  const handleProfileChange = (field: keyof UserProfile, value: any) => {
    setProfile((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleToggleTrainingDay = (dayId: string) => {
    const currentDays = profile.diasSelecionados || ['seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
    let nextDays: string[];
    if (currentDays.includes(dayId)) {
      if (currentDays.length <= 1) {
        showToast('Mantenha pelo menos 1 dia de treino selecionado na semana!', 'rose');
        return;
      }
      nextDays = currentDays.filter((d) => d !== dayId);
    } else {
      const order = ALL_WEEK_DAYS.map((d) => d.id);
      nextDays = [...currentDays, dayId].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    }
    const updated = {
      ...profile,
      diasSelecionados: nextDays,
      diasSemana: nextDays.length
    };
    setProfile(updated);
  };

  const handleSaveAndFinishWizard = (goToTab = 'scanner') => {
    setIsSavingMetrics(true);
    repository.set('metrics', metrics);
    repository.set('profile', profile);
    repository.set('onboardingDone', true);
    setOnboardingCompleted(true);
    setIsSavingMetrics(false);
    showToast('Diagnóstico Biométrico salvo! Avatar 3D calibrado.', 'emerald');
    setActiveTab(goToTab);
  };

  const handleUpdateSetField = (
    exerciseId: string,
    setIndex: number,
    field: keyof SetLog,
    value: any
  ) => {
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      if (!list[setIndex]) return prev;
      list[setIndex] = {
        ...list[setIndex],
        [field]: value === '' ? '' : Number(value)
      };
      return { ...prev, [exerciseId]: list };
    });
  };

  const handleStepSetWeight = (exerciseId: string, setIndex: number, deltaKg: number) => {
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      if (!list[setIndex]) return prev;
      const currentW = Number(list[setIndex].weight) || 0;
      list[setIndex] = {
        ...list[setIndex],
        weight: Math.max(0, +(currentW + deltaKg).toFixed(1))
      };
      return { ...prev, [exerciseId]: list };
    });
  };

  const handleStepSetReps = (exerciseId: string, setIndex: number, deltaReps: number) => {
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      if (!list[setIndex]) return prev;
      const currentR = Number(list[setIndex].reps) || 0;
      list[setIndex] = {
        ...list[setIndex],
        reps: Math.max(1, currentR + deltaReps)
      };
      return { ...prev, [exerciseId]: list };
    });
  };

  const handleAddExtraSet = (exerciseId: string) => {
    ensureSessionStarted();
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      const lastSet = list[list.length - 1] || { weight: 20, reps: 10, rpe: 8 };
      list.push({
        setNumber: list.length + 1,
        weight: lastSet.weight,
        reps: lastSet.reps,
        rpe: lastSet.rpe,
        completed: false
      });
      return { ...prev, [exerciseId]: list };
    });
    showToast('Série extra adicionada ao exercício!', 'gold');
  };

  const handleToggleSetCompleted = (exercise: ExerciseItem, setIndex: number) => {
    const result = toggleSetCompletionPure(sessionSets, exercise, setIndex);
    if (!result.toggledSet) return;
    ensureSessionStarted();
    setSessionSets(result.updatedSessionSets);
    if (result.shouldStartRest) {
      handleStartRestTimer(result.restDurationSec, {
        exercise,
        completedSetNumber: result.toggledSet.setNumber,
        updatedSets: result.updatedExerciseSets
      });
    }
  };

  const handleAddCustomExercise = (name: string) => {
    ensureSessionStarted();
    const newId = `ex_custom_${Date.now()}`;
    const customEx: ExerciseItem = {
      id: newId,
      name,
      targetGroup: selectedPartKey || 'ombros',
      baseSets: 3,
      reps: '10-12',
      rest: 60,
      cadence: '2-0-1-1',
      defaultWeight: 20,
      tip: 'Exercício adicionado manualmente na sessão da Arena.'
    };

    const currentList = customAiWorkouts ? [...customAiWorkouts] : [...HYBRID_WORKOUT_TEMPLATE];
    const updatedList = currentList.map((d) => {
      if (d.id === selectedDayId) {
        return {
          ...d,
          exercises: [...d.exercises, customEx]
        };
      }
      return d;
    });

    setCustomAiWorkouts(updatedList);
    setCustomExercises((prev) => {
      const synthesized = synthesizeCatalogEntryFromWorkoutItem(customEx, true);
      if (prev.some((item) => item.id === synthesized.id || item.name.toLowerCase() === synthesized.name.toLowerCase())) {
        return prev;
      }
      return [synthesized, ...prev];
    });
    setActiveExerciseIndex(currentDayWorkout.exercises.length);
    showToast('Exercício adicionado à fila de hoje e reconhecido no catálogo!', 'emerald');
  };

  const handleFinishWorkout = () => {
    if (isFinishingRef.current || isSavingWorkout) return;

    const { completedSets } = countCompletedSetsInSession(
      currentDayWorkout.exercises,
      sessionSets
    );

    if (completedSets === 0) {
      showToast('Conclua pelo menos uma série na Arena antes de finalizar!', 'rose');
      return;
    }

    isFinishingRef.current = true;
    setIsSavingWorkout(true);

    try {
      const finishNowMs = Date.now();
      const stableSessionId =
        activeSessionId || createSessionId(sessionStartedAtMs || finishNowMs, currentDayWorkout.id);
      const effectiveDurationSec = Math.max(1, computeMainElapsedSec(stopwatch, finishNowMs));

      const result = finalizeWorkoutSessionIdempotent({
        sessionId: stableSessionId,
        startedAtMs: sessionStartedAtMs || finishNowMs - effectiveDurationSec * 1000,
        durationSec: effectiveDurationSec,
        dayWorkout: currentDayWorkout,
        sessionSets,
        cardioCompleted,
        workoutHistory,
        lastExerciseWeights,
        nowMs: finishNowMs
      });

      // Persist workoutHistory and lastExerciseWeights BEFORE clearing active session
      repository.set('lastWeights', result.updatedLastWeights);
      repository.set('workoutHistory', result.updatedHistory);
      setLastExerciseWeights(result.updatedLastWeights);
      setWorkoutHistory(result.updatedHistory);

      // Clear active session state and reset Arena for next session consistently
      resetActiveSessionState(currentDayWorkout, result.updatedLastWeights);

      // Open the Stitch Workout Summary screen
      setCompletedWorkoutSummary(result.completedWorkout);
      showToast(
        `Treino finalizado com sucesso! Tonelagem total: ${result.completedWorkout.tonnage.toLocaleString('pt-BR')} kg.`,
        'emerald'
      );
    } finally {
      setIsSavingWorkout(false);
      setTimeout(() => {
        isFinishingRef.current = false;
      }, 300);
    }
  };

  const handleUpdateSummaryMeta = useCallback(
    (workoutId: string, rpe: number | undefined, notes: string) => {
      setCompletedWorkoutSummary((prev) =>
        prev && prev.id === workoutId
          ? { ...prev, sessionRpe: rpe, sessionNotes: notes }
          : prev
      );
      setWorkoutHistory((prev) => {
        const updated = prev.map((wk) =>
          wk.id === workoutId ? { ...wk, sessionRpe: rpe, sessionNotes: notes } : wk
        );
        repository.set('workoutHistory', updated);
        return updated;
      });
    },
    []
  );

  // Execute AI Workout Reformulation with explicit resolution
  const executeReformulateWorkout = async (
    options: { scope: 'week' | 'day'; customPrompt?: string },
    resolution: 'preserve_active' | 'replace_active'
  ) => {
    setPendingAiReformulation(null);
    setIsGeneratingAiWorkout(true);
    showToast(
      options.scope === 'day'
        ? `A IA está reformulando o treino de ${currentDayWorkout?.dayName}...`
        : `A IA está montando sua divisão nos ${activeSelectedDays.length} dias selecionados...`,
      'gold'
    );

    try {
      // Motor local (offline). Ponto de extensão futuro: trocar por um serviço remoto.
      const newWorkouts: WorkoutDay[] = generateAlgorithmicWorkoutPlan(
        profile,
        metrics,
        goldenAnalysis,
        activeSelectedDays,
        options.scope,
        currentDayWorkout?.id,
        options.customPrompt
      );

      const applied = applyAiReformulationWithSessionProtection({
        currentCustomWorkouts: customAiWorkouts,
        baseTemplate: HYBRID_WORKOUT_TEMPLATE,
        generatedWorkouts: newWorkouts,
        scope: options.scope,
        currentDayWorkout,
        sessionSets,
        isSessionActive: stopwatch.status !== 'not_started',
        resolution
      });

      setCustomAiWorkouts(applied.updatedCustomWorkouts);

      if (applied.shouldResetActiveSession) {
        const nextCurrentDay =
          applied.updatedCustomWorkouts.find((d) => d.id === currentDayWorkout.id) ||
          applied.updatedCustomWorkouts[0];
        resetActiveSessionState(nextCurrentDay, lastExerciseWeights);
        showToast(
          options.scope === 'day'
            ? `Treino de ${currentDayWorkout?.dayName} reformulado com sucesso!`
            : `Divisão de ${activeSelectedDays.length} dias reformulada com sucesso!`,
          'emerald'
        );
      } else {
        setSessionSets(applied.updatedSessionSets);
        showToast(
          applied.preservedCompletedExercisesCount > 0
            ? `Rotina atualizada! Seus ${applied.preservedCompletedExercisesCount} exercício(s) com séries concluídas hoje foram preservados.`
            : 'Rotina atualizada preservando sua sessão ativa em andamento!',
          'emerald'
        );
      }
    } catch (e) {
      console.error('Error reformulating workout:', e);
      showToast('A IA aplicou a reformulação algorítmica direta.', 'gold');
    } finally {
      setIsGeneratingAiWorkout(false);
    }
  };

  // AI Workout Reformulation entry point (protects active sessions)
  const handleReformulateWorkout = async (options: {
    scope: 'week' | 'day';
    customPrompt?: string;
  }) => {
    const { completedSets } = countCompletedSetsInSession(
      currentDayWorkout?.exercises || [],
      sessionSets
    );
    if (stopwatch.status !== 'not_started' || completedSets > 0) {
      setPendingAiReformulation(options);
      return;
    }
    await executeReformulateWorkout(options, 'replace_active');
  };

  // Swap Single Exercise via AI (blocks swapping exercises that already have completed sets)
  const handleSwapSingleExercise = async (exercise: ExerciseItem, reason: string) => {
    const swapPermission = canSwapExerciseInSession(exercise.id, sessionSets);
    if (!swapPermission.allowed) {
      showToast(
        swapPermission.reason ||
          'Não é possível substituir um exercício que já possui séries concluídas nesta sessão.',
        'rose'
      );
      return;
    }

    setSwappingExerciseId(exercise.id);
    try {
      const newEx: ExerciseItem = generateAlgorithmicExerciseSwap(exercise, reason);

      const baseList = customAiWorkouts ? [...customAiWorkouts] : [...HYBRID_WORKOUT_TEMPLATE];
      const updatedList = baseList.map((day) => {
        if (day.id !== currentDayWorkout.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) => (ex.id === exercise.id ? newEx : ex))
        };
      });

      setCustomAiWorkouts(updatedList);
      setSessionSets((prev) => {
        const next = { ...prev };
        delete next[exercise.id];
        next[newEx.id] = buildFreshSetsForExercise(newEx, lastExerciseWeights);
        return next;
      });
      showToast(`Exercício substituído por: ${newEx.name}`, 'emerald');
    } catch {
      showToast('Não foi possível trocar no momento.', 'rose');
    } finally {
      setSwappingExerciseId(null);
    }
  };

  // Ask AI Coach
  const handleAskCoach = async (question: string) => {
    const userMsg = { role: 'user' as const, text: question };
    setAiCoachMessages((prev) => [...prev, userMsg]);
    setIsAskingCoach(true);

    try {
      const reply = generateAlgorithmicCoachReply(question, profile, metrics, goldenAnalysis);

      setAiCoachMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } catch {
      setAiCoachMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Foque na cadência excêntrica de 3s e mantenha 16 séries semanais nos seus pontos vermelhos!'
        }
      ]);
    } finally {
      setIsAskingCoach(false);
    }
  };

  // Checkins
  const handleAddCheckin = (note: string) => {
    setIsSavingCheckin(true);
    const realCount = checkins.filter((c) => !isDemoCheckin(c)).length;
    const newRecord = buildCheckinRecord({ note, realCount, metrics, goldenAnalysis, nowMs: Date.now() });
    setCheckins((prev) => [newRecord, ...prev]);
    setIsSavingCheckin(false);
    showToast('Check-in biométrico registrado na linha do tempo!', 'emerald');
  };

  const handleDeleteCheckin = (id: string) => {
    setCheckins((prev) => prev.filter((c) => c.id !== id));
    showToast('Check-in removido.', 'gold');
  };

  const handleSeedDemoEvolution = () => {
    const demo = buildDemoCheckins(Date.now(), metrics, goldenAnalysis);
    setCheckins((prev) => [...demo, ...prev.filter((c) => !isDemoCheckin(c))]);
    showToast('Simulação trimestral demonstrativa carregada separadamente!', 'gold');
  };

  const handleClearDemoCheckins = () => {
    setCheckins((prev) => prev.filter((c) => !isDemoCheckin(c)));
    showToast('Registros de simulação removidos.', 'gold');
  };

  // Backup Export & Import
  const applyValidatedBackupData = useCallback(
    (
      data: Partial<BackupData>,
      sessionStrategy: 'preserve_current' | 'replace_with_backup'
    ) => {
      if (data.profile) setProfile(data.profile);
      if (data.metrics) setMetrics(data.metrics);
      if (data.profile || data.metrics) {
        repository.set('onboardingDone', true);
        setOnboardingCompleted(true);
      }
      if (data.lastExerciseWeights) setLastExerciseWeights(data.lastExerciseWeights);
      if (data.checkins) setCheckins(data.checkins);
      if (data.workoutHistory) setWorkoutHistory(data.workoutHistory);
      if (Array.isArray(data.customExercises)) {
        setCustomExercises(data.customExercises);
      }
      if (data.preferences) {
        setPreferences(data.preferences);
      }

      if (sessionStrategy === 'preserve_current') {
        if (data.customAiWorkouts !== undefined) {
          if (data.customAiWorkouts === null) {
            setCustomAiWorkouts(null);
          } else {
            const safeApplied = applyAiReformulationWithSessionProtection({
              currentCustomWorkouts: customAiWorkouts,
              baseTemplate: HYBRID_WORKOUT_TEMPLATE,
              generatedWorkouts: data.customAiWorkouts,
              scope: 'week',
              currentDayWorkout,
              sessionSets,
              isSessionActive: true,
              resolution: 'preserve_active'
            });
            setCustomAiWorkouts(safeApplied.updatedCustomWorkouts);
            setSessionSets(safeApplied.updatedSessionSets);
          }
        }
        showToast(
          'Backup importado com sucesso! Sua sessão ativa atual foi preservada.',
          'emerald'
        );
        return;
      }

      // sessionStrategy === 'replace_with_backup'
      if (data.customAiWorkouts !== undefined) {
        setCustomAiWorkouts(data.customAiWorkouts);
      }

      if (data.activeSession) {
        const restored = data.activeSession;
        repository.set('activeSession', restored);
        setActiveSessionId(restored.sessionId);
        setSessionStartedAtMs(restored.startedAtMs);
        setSelectedDayId(restored.dayId);
        setActiveExerciseIndex(restored.activeExerciseIndex ?? 0);
        setArenaPhase(restored.arenaPhase ?? 'hipertrofia');
        setMobilityChecked(restored.mobilityChecked ?? {});
        setCardioCompleted(restored.cardioCompleted ?? false);
        setSessionSets(restored.sessionSets ?? {});
        setStopwatch(restored.stopwatch);
        setRestTimer(restored.restTimer);
        setShowResumeBanner(true);
        setActiveTab('executar');
        showToast(
          'Backup e rascunho de sessão ativa restaurados com sucesso!',
          'emerald'
        );
      } else {
        resetActiveSessionState(currentDayWorkout, data.lastExerciseWeights || lastExerciseWeights);
        showToast('Backup importado com sucesso! Dados confirmados restaurados.', 'emerald');
      }
    },
    [
      customAiWorkouts,
      currentDayWorkout,
      sessionSets,
      lastExerciseWeights,
      resetActiveSessionState,
      showToast
    ]
  );

  const handleExportBackup = () => {
    exportFullBackupJSON(repository, {
      profile,
      metrics,
      customWorkouts: customAiWorkouts,
      lastWeights: lastExerciseWeights,
      checkins,
      workoutHistory,
      activeSession: activeSessionSnapshot,
      customExercises,
      preferences
    });
    showToast(
      activeSessionSnapshot
        ? 'Backup completo (incluindo sessão ativa em andamento) exportado!'
        : 'Backup completo exportado com sucesso!',
      'emerald'
    );
  };

  const handleImportBackup = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        const validation = validateBackupPayload(parsed);
        if (!validation.valid || !validation.data) {
          showToast(validation.error || 'Arquivo de backup inválido.', 'rose');
          return;
        }

        const { completedSets } = countCompletedSetsInSession(
          currentDayWorkout?.exercises || [],
          sessionSets
        );
        const hasCurrentActiveSession =
          stopwatch.status !== 'not_started' || completedSets > 0;

        if (hasCurrentActiveSession) {
          setPendingBackupImport({
            data: validation.data,
            hasActiveSessionInBackup: validation.hasActiveSessionInBackup
          });
          setShowDailyGuideModal(false);
          return;
        }

        applyValidatedBackupData(validation.data, 'replace_with_backup');
        setShowDailyGuideModal(false);
      } catch (err) {
        console.error('Error importing backup:', err);
        showToast('Arquivo de backup inválido.', 'rose');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const activeSessionStats = useMemo(
    () => countCompletedSetsInSession(currentDayWorkout?.exercises || [], sessionSets),
    [currentDayWorkout?.exercises, sessionSets]
  );

  const catalogCount = useMemo(
    () =>
      buildExerciseCatalog({
        customExercises,
        workouts: dynamicWorkouts,
        workoutHistory
      }).length,
    [customExercises, dynamicWorkouts, workoutHistory]
  );

  const handleApplyPreviewWorkouts = useCallback(
    (proposedWorkouts: WorkoutDay[], scope: 'week' | 'day') => {
      const isSessionCurrentlyActive =
        stopwatch.status !== 'not_started' || activeSessionStats.completedSets > 0;

      const applied = applyAiReformulationWithSessionProtection({
        currentCustomWorkouts: customAiWorkouts,
        baseTemplate: HYBRID_WORKOUT_TEMPLATE,
        generatedWorkouts: proposedWorkouts,
        scope,
        currentDayWorkout,
        sessionSets,
        isSessionActive: isSessionCurrentlyActive,
        resolution: 'preserve_active'
      });

      setCustomAiWorkouts(applied.updatedCustomWorkouts);
      setSessionSets(applied.updatedSessionSets);
      showToast(
        scope === 'day'
          ? 'Ajuste do treino do dia aplicado com sucesso!'
          : 'Ajuste semanal aplicado à sua rotina!',
        'emerald'
      );
    },
    [
      stopwatch.status,
      activeSessionStats.completedSets,
      customAiWorkouts,
      currentDayWorkout,
      sessionSets,
      showToast
    ]
  );

  return (
    <div
      className={`min-h-screen bg-ink text-fg font-sans flex selection:bg-gold/30 selection:text-amber-200 overflow-x-hidden ${
        preferences.enhancedContrast ? 'contrast-125' : ''
      } ${preferences.textScale === 'large' ? 'text-[17px]' : ''} ${
        preferences.reducedMotion ? ' motion-reduce:transition-none' : ''
      }`}
    >
      {/* AVISO FLUTUANTE */}
      <ToastBanner notification={notification} />

      {/* ONBOARDING FLOW MODAL (GRUPO 4) */}
      <OnboardingFlowModal
        isOpen={showOnboardingModal}
        initialProfile={profile}
        initialMetrics={metrics}
        onCompleteOnboarding={(updatedProfile, updatedMetrics, destination = 'inicio') => {
          setProfile(updatedProfile);
          setMetrics(updatedMetrics);
          repository.set('onboardingDone', true);
          setOnboardingCompleted(true);
          setShowOnboardingModal(false);
          setActiveTab(destination);
          showToast('Perfil e rotina configurados com sucesso!', 'emerald');
        }}
        onCloseOrSkip={() => setShowOnboardingModal(false)}
      />

      {/* AVISO DE FIM DE DESCANSO */}
      <RestFinishedBanner visible={timerFinishedAlert} onDismiss={() => setTimerFinishedAlert(false)} />

      {/* SIDEBAR NAVIGATION */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'perfil') setProfileSubView('profile_home');
          setActiveTab(tab);
        }}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        profile={profile}
        goldenAnalysis={goldenAnalysis}
        customAiWorkouts={customAiWorkouts}
        onOpenDailyGuide={() => setShowDailyGuideModal(true)}
        onQuickReformulateWeek={() => handleReformulateWorkout({ scope: 'week' })}
        isGeneratingAi={isGeneratingAiWorkout}
        onOpenWizard={() => {
          setActiveTab('questionario');
          setWizardStep(1);
        }}
      />

      {/* DAILY GUIDE MODAL */}
      <DailyGuideModal
        isOpen={showDailyGuideModal}
        onClose={() => setShowDailyGuideModal(false)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      {/* AI REFORMULATE ACTIVE SESSION PROTECTION MODAL (ETAPA 3.1) */}
      <AiReformulateProtectionModal
        isOpen={pendingAiReformulation !== null}
        scope={pendingAiReformulation?.scope || 'week'}
        completedSets={activeSessionStats.completedSets}
        tonnage={activeSessionStats.tonnage}
        workoutTitle={currentDayWorkout?.title || 'Treino'}
        onPreserveAndApply={() => {
          if (pendingAiReformulation) {
            executeReformulateWorkout(pendingAiReformulation, 'preserve_active');
          }
        }}
        onReplaceAndDiscard={() => {
          if (pendingAiReformulation) {
            executeReformulateWorkout(pendingAiReformulation, 'replace_active');
          }
        }}
        onCancel={() => setPendingAiReformulation(null)}
      />

      {/* BACKUP IMPORT ACTIVE SESSION CONFIRMATION MODAL (ETAPA 3.1) */}
      <BackupImportConfirmModal
        isOpen={pendingBackupImport !== null}
        completedSets={activeSessionStats.completedSets}
        tonnage={activeSessionStats.tonnage}
        hasActiveSessionInBackup={pendingBackupImport?.hasActiveSessionInBackup ?? false}
        onImportPreservingCurrentSession={() => {
          if (pendingBackupImport) {
            applyValidatedBackupData(pendingBackupImport.data, 'preserve_current');
            setPendingBackupImport(null);
          }
        }}
        onImportReplacingCurrentSession={() => {
          if (pendingBackupImport) {
            applyValidatedBackupData(pendingBackupImport.data, 'replace_with_backup');
            setPendingBackupImport(null);
          }
        }}
        onCancel={() => setPendingBackupImport(null)}
      />

      {/* WORKOUT SUMMARY MODAL (ETAPA 3) */}
      {completedWorkoutSummary && (
        <WorkoutSummaryModal
          completedWorkout={completedWorkoutSummary}
          workoutHistory={workoutHistory}
          onUpdateSummaryMeta={handleUpdateSummaryMeta}
          onGoHome={() => {
            setCompletedWorkoutSummary(null);
            setActiveTab('inicio');
          }}
          onGoHistory={() => {
            setCompletedWorkoutSummary(null);
            setInitialEvolutionSubView('history');
            setActiveTab('evolucao');
          }}
        />
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 bg-ink text-fg">
        <Header
          activeTab={activeTab}
          setActiveTab={(tab) => {
            if (tab === 'perfil') setProfileSubView('profile_home');
            setActiveTab(tab);
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenDailyGuide={() => setShowDailyGuideModal(true)}
          userName={profile.nome}
        />

        <main className="flex-1 px-4 sm:px-6 pt-4 pb-28 lg:pb-8 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6">
          <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
          {/* TAB 0: DASHBOARD PRINCIPAL (INÍCIO) */}
          {activeTab === 'inicio' && (
            <DashboardHomeView
              profile={profile}
              metrics={metrics}
              goldenAnalysis={goldenAnalysis}
              onboardingCompleted={onboardingCompleted}
              dynamicWorkouts={dynamicWorkouts}
              currentDayWorkout={currentDayWorkout}
              selectedDayId={selectedDayId}
              onSelectDayId={handleSelectDayOnDashboard}
              workoutHistory={workoutHistory}
              checkins={checkins}
              lastExerciseWeights={lastExerciseWeights}
              onClearDemoCheckins={handleClearDemoCheckins}
              onOpenDailyGuide={() => setShowDailyGuideModal(true)}
              onNavigateTab={(tab) => {
                if (tab === 'ia') {
                  setInitialExercisesSubView(null);
                }
                setActiveTab(tab);
              }}
              onStartWorkoutSession={handleStartWorkoutFromDashboard}
            />
          )}

          {/* TAB PERFIL, CONFIGURAÇÕES E BACKUP (GRUPO 1) */}
          {activeTab === 'perfil' && (
            <ProfileSettingsView
              subView={profileSubView}
              onChangeSubView={setProfileSubView}
              profile={profile}
              metrics={metrics}
              goldenAnalysis={goldenAnalysis}
              onboardingCompleted={onboardingCompleted}
              dynamicWorkouts={dynamicWorkouts}
              workoutHistory={workoutHistory}
              checkins={checkins}
              catalogCount={catalogCount}
              preferences={preferences}
              onUpdatePreferences={(updated) => {
                setPreferences(updated);
                showToast('Preferência atualizada!', 'emerald');
              }}
              onSaveFullProfile={(updatedProfile) => {
                setProfile(updatedProfile);
                repository.set('onboardingDone', true);
                setOnboardingCompleted(true);
                showToast('Perfil e rotina atualizados com sucesso!', 'emerald');
              }}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onClearDemoCheckins={handleClearDemoCheckins}
              onResetWorkoutHistory={() => {
                setWorkoutHistory([]);
                setLastExerciseWeights({});
                showToast('Histórico de treinos redefinido.', 'gold');
              }}
              isSessionActive={
                stopwatch.status !== 'not_started' || activeSessionStats.completedSets > 0
              }
              onNavigateToRoutine={() => {
                setInitialExercisesSubView('routine');
                setActiveTab('ia');
              }}
              onNavigateToCoachIa={() => {
                setInitialExercisesSubView('ai');
                setActiveTab('ia');
              }}
              onNavigateToHistory={() => {
                setInitialEvolutionSubView('history');
                setActiveTab('evolucao');
              }}
              onNavigateToBiometrics={() => {
                setWizardStep(1);
                setActiveTab('questionario');
              }}
              onNavigateToScanner3D={() => {
                setActiveTab('scanner');
              }}
              onOpenOnboardingTour={() => {
                setShowOnboardingModal(true);
              }}
              onShowToast={showToast}
            />
          )}

          {/* TAB 1: QUESTIONNAIRE (MEDIDAS E BIOMETRIA) */}
          {activeTab === 'questionario' && (
            <BiometricsWizard
              wizardStep={wizardStep}
              setWizardStep={setWizardStep}
              profile={profile}
              metrics={metrics}
              goldenAnalysis={goldenAnalysis}
              onProfileChange={handleProfileChange}
              onMetricChange={handleMetricChange}
              onToggleTrainingDay={handleToggleTrainingDay}
              onSaveAndFinish={handleSaveAndFinishWizard}
              onSaveAndGenerateAi={async () => {
                handleSaveAndFinishWizard('scanner');
                handleReformulateWorkout({ scope: 'week' });
              }}
              isSaving={isSavingMetrics}
              isGeneratingAi={isGeneratingAiWorkout}
              onboardingCompleted={onboardingCompleted}
            />
          )}

          {/* TAB 2: 3D SCANNER (GRUPO 3) */}
          {activeTab === 'scanner' && (
            <Scanner3DView
              goldenAnalysis={goldenAnalysis}
              selectedPartKey={selectedPartKey}
              onSelectPart={setSelectedPartKey}
              onOpenWizard={() => {
                setActiveTab('questionario');
                setWizardStep(1);
              }}
              onGenerateAiWorkout={() => handleReformulateWorkout({ scope: 'week' })}
              isGeneratingAi={isGeneratingAiWorkout}
              profile={profile}
              metrics={metrics}
              onboardingCompleted={onboardingCompleted}
              workoutHistory={workoutHistory}
              checkins={checkins}
              onAddCheckin={handleAddCheckin}
              onDeleteCheckin={handleDeleteCheckin}
              onSeedDemoEvolution={handleSeedDemoEvolution}
              onClearDemoCheckins={handleClearDemoCheckins}
            />
          )}

          {/* TAB 3: LIVE ARENA */}
          {activeTab === 'executar' && currentDayWorkout && (
            <ArenaView
              currentDayWorkout={currentDayWorkout}
              dynamicWorkouts={dynamicWorkouts}
              selectedDayId={selectedDayId}
              onSelectDayId={handleSelectDayInArena}
              activeExerciseIndex={activeExerciseIndex}
              setActiveExerciseIndex={setActiveExerciseIndex}
              arenaPhase={arenaPhase}
              setArenaPhase={setArenaPhase}
              mobilityChecked={mobilityChecked}
              onToggleMobility={(id) =>
                setMobilityChecked((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              cardioCompleted={cardioCompleted}
              onToggleCardio={() => setCardioCompleted((prev) => !prev)}
              sessionSets={sessionSets}
              onUpdateSetField={handleUpdateSetField}
              onStepSetWeight={handleStepSetWeight}
              onStepSetReps={handleStepSetReps}
              onAddExtraSet={handleAddExtraSet}
              onToggleSetCompleted={handleToggleSetCompleted}
              onFinishWorkout={handleFinishWorkout}
              isSavingWorkout={isSavingWorkout}
              activeSelectedDays={activeSelectedDays}
              onToggleTrainingDay={handleToggleTrainingDay}
              onReformulate={handleReformulateWorkout}
              isGeneratingAi={isGeneratingAiWorkout}
              swappingExerciseId={swappingExerciseId}
              onSwapSingleExercise={handleSwapSingleExercise}
              onAddCustomExercise={handleAddCustomExercise}
              timerSeconds={timerSeconds}
              timerTarget={timerTarget}
              timerRunning={timerRunning}
              restTimerState={restTimer}
              onStartRestTimer={handleStartRestTimer}
              onAdjustRestTimer={handleAdjustRestTimer}
              onResetRestTimer={handleResetRestTimer}
              onTogglePauseRestTimer={handleTogglePauseRestTimer}
              onOpenRestModal={handleOpenRestModal}
              onMinimizeRestModal={handleMinimizeRestModal}
              workoutElapsedSec={workoutElapsedSec}
              workoutStopwatchRunning={workoutStopwatchRunning}
              onToggleStopwatch={handleToggleStopwatch}
              sessionStatus={stopwatch.status}
              activeSession={activeSessionSnapshot}
              showResumeBanner={showResumeBanner}
              onStartSession={handleStartSessionExplicit}
              onContinueResumedSession={() => {
                ensureSessionStarted();
                setShowResumeBanner(false);
              }}
              showDiscardModal={showDiscardModal}
              onRequestDiscardSession={() => setShowDiscardModal(true)}
              onCancelDiscardSession={handleCancelDiscardSession}
              onConfirmDiscardSession={handleConfirmDiscardSession}
              lastExerciseWeights={lastExerciseWeights}
              workoutHistory={workoutHistory}
            />
          )}

          {/* TAB 4: BIBLIOTECA DE EXERCÍCIOS, ROTINAS & COACH IA (ETAPA 5 + GRUPO 2) */}
          {(activeTab === 'ia' || activeTab === 'exercicios') && (
            <ExercisesLibraryView
              profile={profile}
              goldenAnalysis={goldenAnalysis}
              dynamicWorkouts={dynamicWorkouts}
              customAiWorkouts={customAiWorkouts}
              baseTemplateWorkouts={HYBRID_WORKOUT_TEMPLATE}
              selectedDayId={selectedDayId}
              onSelectDayId={handleSelectDayOnDashboard}
              currentDayWorkout={currentDayWorkout}
              activeSelectedDays={activeSelectedDays}
              onToggleTrainingDay={handleToggleTrainingDay}
              onReformulate={handleReformulateWorkout}
              isGeneratingAi={isGeneratingAiWorkout}
              onResetToDefault={() => {
                if (stopwatch.status !== 'not_started' || activeSessionStats.completedSets > 0) {
                  showToast('Finalize ou descarte o treino em andamento antes de restaurar o template.', 'gold');
                  setActiveTab('executar');
                  return;
                }
                setCustomAiWorkouts(null);
                showToast('Restaurado para o template inicial.', 'gold');
              }}
              onNavigateToArena={(dayId) => {
                if (dayId && dayId !== selectedDayId) {
                  if (stopwatch.status === 'not_started' && activeSessionStats.completedSets === 0) {
                    setSelectedDayId(dayId);
                    setActiveExerciseIndex(0);
                  }
                }
                setActiveTab('executar');
              }}
              onOpenExerciseEvolution={(exerciseId) => {
                setInitialEvolutionExerciseId(exerciseId);
                setActiveTab('evolucao');
              }}
              onOpenScanner3D={(partKey) => {
                if (partKey) setSelectedPartKey(partKey);
                setActiveTab('scanner');
              }}
              workoutHistory={workoutHistory}
              lastExerciseWeights={lastExerciseWeights}
              customExercises={customExercises}
              onSaveCustomExercises={(updatedList) => {
                setCustomExercises(updatedList);
                showToast('Exercício personalizado salvo no catálogo!', 'emerald');
              }}
              onUpdateWorkoutsAndSessionSets={(
                updatedWorkouts,
                updatedSets,
                toastMsg,
                toastType = 'emerald'
              ) => {
                setCustomAiWorkouts(updatedWorkouts);
                setSessionSets(updatedSets);
                showToast(toastMsg, toastType);
              }}
              sessionSets={sessionSets}
              isSessionActive={stopwatch.status !== 'not_started' || activeSessionStats.completedSets > 0}
              activeSessionDayId={selectedDayId}
              aiCoachMessages={aiCoachMessages}
              onAskCoach={handleAskCoach}
              isAskingCoach={isAskingCoach}
              initialSubView={initialExercisesSubView}
              onClearInitialSubView={() => setInitialExercisesSubView(null)}
              onApplyPreviewWorkouts={handleApplyPreviewWorkouts}
            />
          )}

          {/* TAB 5: EVOLUTION & CHECKINS */}
          {activeTab === 'evolucao' && (
            <EvolutionView
              profile={profile}
              metrics={metrics}
              goldenAnalysis={goldenAnalysis}
              checkins={checkins}
              workoutHistory={workoutHistory}
              lastExerciseWeights={lastExerciseWeights}
              dynamicWorkouts={dynamicWorkouts}
              initialExerciseId={initialEvolutionExerciseId}
              onClearInitialExerciseId={() => setInitialEvolutionExerciseId(null)}
              initialSubView={initialEvolutionSubView}
              onClearInitialSubView={() => setInitialEvolutionSubView(null)}
              onAddCheckin={handleAddCheckin}
              onDeleteCheckin={handleDeleteCheckin}
              onSeedDemoEvolution={handleSeedDemoEvolution}
              onClearDemoCheckins={handleClearDemoCheckins}
              isSavingCheckin={isSavingCheckin}
              onNavigateTab={setActiveTab}
            />
          )}
          </Suspense>
        </main>

        {/* FIXED BOTTOM NAVIGATION FOR MOBILE */}
        <BottomNav
          activeTab={activeTab}
          setActiveTab={(tab) => {
            if (tab === 'perfil') setProfileSubView('profile_home');
            setActiveTab(tab);
          }}
          redZonesCount={goldenAnalysis.redZones.length}
        />
      </div>
    </div>
  );
}
