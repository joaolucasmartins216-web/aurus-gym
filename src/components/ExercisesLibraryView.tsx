import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  BarChart3,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Edit3,
  Layers,
  ListChecks,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wand2,
  X
} from 'lucide-react';
import {
  BodyPartKey,
  CatalogExercise,
  CompletedWorkout,
  ExerciseEquipmentCategory,
  ExerciseItem,
  ExerciseMuscleFilter,
  GoldenAnalysis,
  SetLog,
  UserProfile,
  WorkoutDay
} from '../types';
import { cleanDisplayText } from '../utils/dashboardLogic';
import {
  addOrUpdateExerciseInRoutine,
  buildExerciseCatalog,
  createCustomCatalogExercise,
  EQUIPMENT_FILTER_OPTIONS,
   filterExerciseCatalog,
  findExistingExerciseInRoutine,
  getExercisePersonalHistorySummary,
  MUSCLE_FILTER_OPTIONS
} from '../utils/exerciseCatalog';
import { AiArchitectureView } from './AiArchitectureView';

interface AiMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface ExercisesLibraryViewProps {
  profile: UserProfile;
  goldenAnalysis: GoldenAnalysis;
  dynamicWorkouts: WorkoutDay[];
  customAiWorkouts: WorkoutDay[] | null;
  baseTemplateWorkouts: WorkoutDay[];
  selectedDayId: string;
  onSelectDayId: (id: string) => void;
  currentDayWorkout: WorkoutDay;
  activeSelectedDays: string[];
  onToggleTrainingDay: (dayId: string) => void;
  onReformulate: (options: { scope: 'week' | 'day'; customPrompt?: string }) => void;
  isGeneratingAi: boolean;
  onResetToDefault: () => void;
  onNavigateToArena: (dayId?: string) => void;
  onOpenExerciseEvolution: (exerciseId: string) => void;
  onOpenScanner3D: (partKey?: BodyPartKey) => void;
  workoutHistory: CompletedWorkout[];
  lastExerciseWeights: Record<string, number>;
  customExercises: CatalogExercise[];
  onSaveCustomExercises: (exercises: CatalogExercise[]) => void;
  onUpdateWorkoutsAndSessionSets: (
    updatedWorkouts: WorkoutDay[],
    updatedSessionSets: Record<string, SetLog[]>,
    toastMessage: string,
    toastType?: 'emerald' | 'rose' | 'gold'
  ) => void;
  sessionSets: Record<string, SetLog[]>;
  isSessionActive: boolean;
  activeSessionDayId: string;
  aiCoachMessages: AiMessage[];
  onAskCoach: (question: string) => void;
  isAskingCoach: boolean;
  initialSubView?: 'library' | 'routine' | 'ai' | null;
  onClearInitialSubView?: () => void;
  onApplyPreviewWorkouts?: (proposedWorkouts: WorkoutDay[], scope: 'week' | 'day') => void;
}

type ExercisesSubView = 'library' | 'details' | 'routine' | 'ai';

const REPS_PRESETS = ['6-8', '8-10', '10-12', '12-15'];
const SETS_PRESETS = [2, 3, 4, 5];

export function ExercisesLibraryView({
  profile,
  goldenAnalysis,
  dynamicWorkouts,
  customAiWorkouts,
  baseTemplateWorkouts,
  selectedDayId,
  onSelectDayId,
  currentDayWorkout,
  activeSelectedDays,
  onToggleTrainingDay,
  onReformulate,
  isGeneratingAi,
  onResetToDefault,
  onNavigateToArena,
  onOpenExerciseEvolution,
  onOpenScanner3D,
  workoutHistory,
  lastExerciseWeights,
  customExercises,
  onSaveCustomExercises,
  onUpdateWorkoutsAndSessionSets,
  sessionSets,
  isSessionActive,
  activeSessionDayId,
  aiCoachMessages,
  onAskCoach,
  isAskingCoach,
  initialSubView,
  onClearInitialSubView,
  onApplyPreviewWorkouts
}: ExercisesLibraryViewProps) {
  const [subView, setSubView] = useState<ExercisesSubView>(
    () => initialSubView || 'library'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<ExerciseMuscleFilter>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<ExerciseEquipmentCategory | 'all'>('all');
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);

  // Estado de Edição da Rotina (Editar Rotina — Grupo 2)
  const [isEditingRoutine, setIsEditingRoutine] = useState(false);
  const [editingDayTitle, setEditingDayTitle] = useState('');
  const [editingDaySubtitle, setEditingDaySubtitle] = useState('');

  useEffect(() => {
    if (initialSubView) {
      setSubView(initialSubView);
      onClearInitialSubView?.();
    }
  }, [initialSubView, onClearInitialSubView]);

  // Estado do Bottom Sheet "Adicionar ao treino"
  const [addSheetExercise, setAddSheetExercise] = useState<CatalogExercise | null>(null);
  const [targetRoutineDayId, setTargetRoutineDayId] = useState<string>(
    () => currentDayWorkout?.id || dynamicWorkouts[0]?.id || 'seg'
  );
  const [plannedSets, setPlannedSets] = useState<number>(4);
  const [plannedReps, setPlannedReps] = useState<string>('8-10');
  const [routinePosition, setRoutinePosition] = useState<'start' | 'end'>('end');
  const [sheetFeedback, setSheetFeedback] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);

  // Estado do Modal "Criar exercício personalizado"
  const [showCreateCustomModal, setShowCreateCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customMuscle, setCustomMuscle] = useState<Exclude<ExerciseMuscleFilter, 'all'>>('peito');
  const [customEquipment, setCustomEquipment] = useState<ExerciseEquipmentCategory>('halteres');
  const [customCategory, setCustomCategory] =
    useState<CatalogExercise['categoryLabel']>('Composto');
  const [customDescription, setCustomDescription] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [subView, selectedExerciseId]);

  // Catálogo unificado (base + personalizados + rotinas + histórico)
  const fullCatalog = useMemo(
    () =>
      buildExerciseCatalog({
        customExercises,
        workouts: dynamicWorkouts,
        workoutHistory
      }),
    [customExercises, dynamicWorkouts, workoutHistory]
  );

  // Catálogo filtrado por pesquisa + grupo muscular + equipamento
  const filteredCatalog = useMemo(
    () =>
      filterExerciseCatalog(fullCatalog, {
        query: searchQuery,
        muscleFilter,
        equipmentFilter
      }),
    [fullCatalog, searchQuery, muscleFilter, equipmentFilter]
  );

  // Mapa rápido de histórico real por exercício para os cartões
  const historyByExerciseId = useMemo(() => {
    const map = new Map<
      string,
      ReturnType<typeof getExercisePersonalHistorySummary>
    >();
    for (const ex of fullCatalog) {
      map.set(
        ex.id,
        getExercisePersonalHistorySummary(
          ex,
          workoutHistory,
          lastExerciseWeights,
          dynamicWorkouts
        )
      );
    }
    return map;
  }, [fullCatalog, workoutHistory, lastExerciseWeights, dynamicWorkouts]);

  const selectedExercise = useMemo(() => {
    if (!selectedExerciseId) return null;
    return fullCatalog.find((ex) => ex.id === selectedExerciseId) || null;
  }, [fullCatalog, selectedExerciseId]);

  const selectedExerciseHistory = useMemo(() => {
    if (!selectedExercise) return null;
    return (
      historyByExerciseId.get(selectedExercise.id) ||
      getExercisePersonalHistorySummary(
        selectedExercise,
        workoutHistory,
        lastExerciseWeights,
        dynamicWorkouts
      )
    );
  }, [selectedExercise, historyByExerciseId, workoutHistory, lastExerciseWeights, dynamicWorkouts]);

  const handleOpenExerciseDetails = (exercise: CatalogExercise) => {
    setSelectedExerciseId(exercise.id);
    setSubView('details');
  };

  const handleOpenAddSheet = (exercise: CatalogExercise, defaultDayId?: string) => {
    const initialDayId = defaultDayId || currentDayWorkout?.id || dynamicWorkouts[0]?.id || 'seg';
    const targetDay = dynamicWorkouts.find((d) => d.id === initialDayId) || dynamicWorkouts[0];
    const existingInDay = findExistingExerciseInRoutine(targetDay, exercise);

    setAddSheetExercise(exercise);
    setTargetRoutineDayId(initialDayId);
    setPlannedSets(existingInDay?.baseSets || exercise.defaultSets || 4);
    setPlannedReps(existingInDay?.reps || exercise.defaultReps || '8-10');
    setRoutinePosition('end');
    setSheetFeedback(null);
  };

  const handleSelectTargetRoutineInSheet = (dayId: string) => {
    setTargetRoutineDayId(dayId);
    setSheetFeedback(null);
    if (!addSheetExercise) return;
    const targetDay = dynamicWorkouts.find((d) => d.id === dayId);
    const existingInDay = findExistingExerciseInRoutine(targetDay, addSheetExercise);
    if (existingInDay) {
      setPlannedSets(existingInDay.baseSets || addSheetExercise.defaultSets || 4);
      setPlannedReps(existingInDay.reps || addSheetExercise.defaultReps || '8-10');
    }
  };

  const handleConfirmAddToRoutine = () => {
    if (!addSheetExercise) return;

    const targetDay = dynamicWorkouts.find((d) => d.id === targetRoutineDayId);
    const alreadyExists = !!findExistingExerciseInRoutine(targetDay, addSheetExercise);
    const isTargetDaySessionActive =
      isSessionActive && activeSessionDayId === targetRoutineDayId;

    const result = addOrUpdateExerciseInRoutine({
      currentCustomWorkouts: customAiWorkouts,
      baseTemplate: baseTemplateWorkouts,
      targetDayId: targetRoutineDayId,
      catalogExercise: addSheetExercise,
      plannedSets,
      plannedReps,
      plannedRestSec: addSheetExercise.defaultRestSec,
      position: routinePosition,
      allowUpdateExisting: alreadyExists,
      sessionSets,
      isSessionActiveOnTargetDay: isTargetDaySessionActive,
      lastExerciseWeights
    });

    if (result.status === 'error') {
      setSheetFeedback({
        type: 'error',
        text: result.message
      });
      return;
    }

    onUpdateWorkoutsAndSessionSets(
      result.updatedWorkouts,
      result.updatedSessionSets,
      result.message,
      'emerald'
    );

    setSheetFeedback({
      type: 'success',
      text: result.message
    });

    setTimeout(() => {
      setAddSheetExercise(null);
      setSheetFeedback(null);
    }, 550);
  };

  const handleRemoveExerciseFromRoutine = (dayId: string, exerciseItem: ExerciseItem) => {
    const isTargetDayActive = isSessionActive && activeSessionDayId === dayId;
    const existingLogs = sessionSets[exerciseItem.id] || [];
    const hasCompletedSets = existingLogs.some((s) => s.completed);

    if (isTargetDayActive && hasCompletedSets) {
      onUpdateWorkoutsAndSessionSets(
        customAiWorkouts || baseTemplateWorkouts,
        sessionSets,
        `Não é possível remover "${cleanDisplayText(exerciseItem.name)}" pois já existem séries concluídas na sessão ativa.`,
        'rose'
      );
      return;
    }

    const sourceList = (
      customAiWorkouts && customAiWorkouts.length > 0
        ? customAiWorkouts
        : baseTemplateWorkouts
    ).map((day) => ({
      ...day,
      exercises: [...(day.exercises || [])]
    }));

    const targetDay = sourceList.find((d) => d.id === dayId);
    if (!targetDay) return;

    if (targetDay.exercises.length <= 1) {
      onUpdateWorkoutsAndSessionSets(
        sourceList,
        sessionSets,
        'Mantenha pelo menos 1 exercício na rotina deste dia.',
        'gold'
      );
      return;
    }

    targetDay.exercises = targetDay.exercises.filter((ex) => ex.id !== exerciseItem.id);
    const nextSessionSets = { ...sessionSets };
    if (!hasCompletedSets) {
      delete nextSessionSets[exerciseItem.id];
    }

    onUpdateWorkoutsAndSessionSets(
      sourceList,
      nextSessionSets,
      `${cleanDisplayText(exerciseItem.name)} removido de ${cleanDisplayText(targetDay.title)}.`,
      'gold'
    );
  };

  const handleCreateCustomExerciseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);

    const creation = createCustomCatalogExercise({
      name: customName,
      muscleFilter: customMuscle,
      equipmentCategory: customEquipment,
      categoryLabel: customCategory,
      shortDescription: customDescription,
      existingCatalog: fullCatalog
    });

    if (!creation.ok || !creation.exercise) {
      setCustomError(creation.error || 'Não foi possível cadastrar o exercício.');
      return;
    }

    const updatedCustomList = [creation.exercise, ...customExercises];
    onSaveCustomExercises(updatedCustomList);

    setCustomName('');
    setCustomDescription('');
    setShowCreateCustomModal(false);
    setSelectedExerciseId(creation.exercise.id);
    setSubView('details');
  };

  const handleResetAllFilters = () => {
    setSearchQuery('');
    setMuscleFilter('all');
    setEquipmentFilter('all');
  };

  const renderTopSubNav = () => (
    <div
      role="navigation"
      aria-label="Subnavegação de Exercícios"
      className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-surface border border-white/[0.06]"
    >
      <button
        type="button"
        onClick={() => setSubView('library')}
        aria-pressed={subView === 'library' || subView === 'details'}
        className={`h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
          subView === 'library' || subView === 'details'
            ? 'bg-gold text-ink shadow-sm'
            : 'text-muted hover:text-fg'
        }`}
      >
        <Dumbbell className="w-3.5 h-3.5" />
        <span>Catálogo</span>
      </button>

      <button
        type="button"
        onClick={() => setSubView('routine')}
        aria-pressed={subView === 'routine'}
        className={`h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
          subView === 'routine'
            ? 'bg-gold text-ink shadow-sm'
            : 'text-muted hover:text-fg'
        }`}
      >
        <ListChecks className="w-3.5 h-3.5" />
        <span>Minha rotina</span>
      </button>

      <button
        type="button"
        onClick={() => setSubView('ai')}
        aria-pressed={subView === 'ai'}
        className={`h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
          subView === 'ai'
            ? 'bg-gold text-ink shadow-sm'
            : 'text-muted hover:text-fg'
        }`}
      >
        <Wand2 className="w-3.5 h-3.5" />
        <span>Ajustar com IA</span>
      </button>
    </div>
  );

  // ============================================================================
  // SUBVIEW: DETALHES DO EXERCÍCIO (12._exerc_cios_detalhes_supino_reto)
  // ============================================================================
  const renderExerciseDetailsView = () => {
    if (!selectedExercise) {
      return (
        <div className="bg-surface border border-white/[0.06] rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm text-muted">Exercício não encontrado no catálogo.</p>
          <button
            type="button"
            onClick={() => setSubView('library')}
            className="px-4 py-2 rounded-xl bg-gold text-ink text-xs font-bold"
          >
            Voltar para Exercícios
          </button>
        </div>
      );
    }

    const hist = selectedExerciseHistory;
    const hasRealHistory = !!hist?.hasHistory;

    return (
      <div className="max-w-lg mx-auto space-y-5 pb-20">
        {/* Barra superior de retorno */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => setSubView('library')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-gold" />
            <span>Exercícios</span>
          </button>

          <div className="flex items-center gap-2">
            {selectedExercise.isCustom && (
              <span className="px-2.5 py-1 rounded-full bg-gold/15 text-gold text-[11px] font-bold uppercase tracking-wider">
                Personalizado
              </span>
            )}
            <button
              type="button"
              onClick={() => setSubView('routine')}
              className="px-3 py-1.5 rounded-xl bg-raised hover:bg-[#232730] text-xs font-semibold text-fg transition-colors cursor-pointer"
            >
              Minha rotina
            </button>
          </div>
        </div>

        {/* Cabeçalho do Exercício */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-raised text-gold text-[11px] font-bold uppercase tracking-wider">
              {selectedExercise.biomechanicalSubtitle}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
              <span className="w-1.5 h-1.5 rounded-full bg-gold" />
              Nível {selectedExercise.difficultyLabel}
            </span>
          </div>

          <h1 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-fg leading-tight">
            {selectedExercise.name}
          </h1>

          {/* Chips de Equipamento, Músculo Principal e Auxiliares */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="px-2.5 py-1 rounded-lg bg-raised text-fg text-xs font-semibold inline-flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-gold" />
              {selectedExercise.equipmentLabel}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-raised text-fg text-xs font-semibold inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-gold" />
              {selectedExercise.primaryMuscleLabel}
            </span>
            {selectedExercise.auxiliaryMuscles.length > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-surface border border-white/[0.06] text-muted text-xs font-medium">
                {selectedExercise.auxiliaryMuscles.join(' · ')}
              </span>
            )}
          </div>
        </section>

        {/* Cartão de Demonstração Biomecânica (Estática e Confiável) */}
        <section className="rounded-2xl bg-surface border border-white/[0.06] overflow-hidden shadow-xl">
          <div className="relative w-full min-h-[220px] bg-surface-2 flex flex-col justify-between overflow-hidden p-3.5 gap-3">
            {/* Grade Técnica SVG */}
            <svg
              className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <pattern
                  id="aurus-tech-grid"
                  width="24"
                  height="24"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke="#F3EEE4"
                    strokeWidth="0.5"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#aurus-tech-grid)" />
            </svg>

            {/* Topo: Badges Técnicos Superiores */}
            <div className="relative z-10 flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink/90 border border-white/[0.07] backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-gold" />
                <span className="font-mono text-[11px] font-medium text-fg">
                  {selectedExercise.angleCue}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink/90 border border-white/[0.07] backdrop-blur-md">
                <CheckCircle2 className="w-3.5 h-3.5 text-ok" />
                <span className="font-mono text-[11px] font-medium text-muted">
                  {selectedExercise.postureCue}
                </span>
              </div>
            </div>

            {/* Centro: Diagrama Vetorial Biomecânico */}
            <div className="relative z-10 flex flex-col items-center justify-center py-1">
              <div className="w-20 h-20 rounded-2xl bg-raised/90 border border-gold/30 flex items-center justify-center shadow-[0_0_40px_rgba(201, 169, 97,0.12)]">
                <BiomechanicalVectorGraphic muscleFilter={selectedExercise.muscleFilter} />
              </div>
            </div>

            {/* Base: Cadência + Atalho para o Scanner 3D Corporal existente */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-gold">
                Cadência: {selectedExercise.defaultCadence} · {selectedExercise.defaultRestSec}s
              </span>
              <button
                type="button"
                onClick={() => onOpenScanner3D(selectedExercise.targetGroup)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-raised/95 hover:bg-raised-2 border border-white/[0.08] text-xs font-semibold text-fg shadow-lg transition-colors cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-gold" />
                <span>Scanner 3D Corporal</span>
              </button>
            </div>
          </div>

          {/* Rodapé da Demonstração */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#161920] border-t border-white/[0.05]">
            <div className="flex items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-gold" />
                Motor Primário
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#343844]" />
                Sinergistas
              </span>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold">
              {selectedExercise.kinematicChainLabel}
            </span>
          </div>
        </section>

        {/* Cartão de Histórico Pessoal / Recorde Real */}
        <section className="rounded-2xl bg-surface border border-white/[0.06] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-raised flex items-center justify-center text-gold shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted">
                  Histórico Pessoal
                </span>
                <span className="block text-xs text-fg font-semibold truncate">
                  {hasRealHistory ? 'Sua melhor marca registrada' : 'Status de registros'}
                </span>
              </div>
            </div>

            {hasRealHistory && hist?.resolvedHistoryExerciseId && (
              <button
                type="button"
                onClick={() => onOpenExerciseEvolution(hist.resolvedHistoryExerciseId!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold/15 hover:bg-gold/25 text-gold text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Ver evolução</span>
              </button>
            )}
          </div>

          {hasRealHistory && hist ? (
            <>
              <div className="flex items-baseline justify-between pt-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-bold text-gold tracking-tight">
                    {hist.bestWeightKg}
                  </span>
                  <span className="text-base font-bold text-muted">kg</span>
                  {hist.bestReps !== null && (
                    <span className="text-xs text-muted ml-1">
                      para {hist.bestReps} reps
                    </span>
                  )}
                </div>

                <div className="text-right">
                  {hist.progressionDeltaKg !== null && hist.progressionDeltaKg !== 0 ? (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-mono font-semibold ${
                        hist.progressionDeltaKg > 0 ? 'text-ok' : 'text-muted'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      {hist.progressionDeltaKg > 0
                        ? `+${hist.progressionDeltaKg} kg`
                        : `${hist.progressionDeltaKg} kg`}
                    </span>
                  ) : (
                    <span className="text-xs font-mono text-muted">
                      {hist.sessionsCount}{' '}
                      {hist.sessionsCount === 1 ? 'sessão' : 'sessões'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-raised text-xs">
                <div className="flex items-center gap-2 text-muted">
                  <Clock className="w-4 h-4 text-gold" />
                  <span>
                    Último registro:{' '}
                    <strong className="text-fg">
                      {hist.lastDateLabel || 'Carga salva'}
                    </strong>
                  </span>
                </div>
                <span className="font-mono font-semibold text-fg">
                  {hist.lastWeightKg} kg
                  {hist.lastReps !== null ? ` × ${hist.lastReps} reps` : ''}
                </span>
              </div>
            </>
          ) : (
            <div className="p-3.5 rounded-xl bg-raised/70 border border-white/[0.04] flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-fg">
                  Você ainda não registrou este exercício.
                </p>
                <p className="text-xs text-muted">
                  Adicione-o a uma rotina e conclua séries na Arena para acompanhar sua evolução.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Descrição do Movimento */}
        <section className="rounded-2xl bg-surface border border-white/[0.06] p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-gold" />
            <h2 className="text-base font-bold text-fg">
              Descrição do movimento
            </h2>
          </div>
          <p className="text-sm text-muted leading-relaxed">
            {selectedExercise.shortDescription}
          </p>
        </section>

        {/* Orientações de Execução */}
        <section className="rounded-2xl bg-surface border border-white/[0.06] p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-gold" />
              <h2 className="text-base font-bold text-fg">
                Orientações de execução
              </h2>
            </div>
            <span className="text-xs font-semibold text-muted">
              {selectedExercise.executionSteps.length} passos chave
            </span>
          </div>

          <div className="space-y-2.5">
            {selectedExercise.executionSteps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-raised/80 border border-white/[0.04]"
              >
                <div className="w-7 h-7 rounded-lg bg-surface border border-gold/30 flex items-center justify-center shrink-0 font-mono text-xs font-bold text-gold">
                  {idx + 1}
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-fg">{step.title}</h3>
                  <p className="text-xs text-muted leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cuidados Importantes */}
        <section className="rounded-2xl bg-surface border border-white/[0.06] p-4 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-fg">
                Cuidados importantes
              </h2>
              <span className="text-xs text-muted">
                Preservação articular e segurança biomecânica
              </span>
            </div>
          </div>

          <div className="space-y-2 p-3.5 rounded-xl bg-raised/70">
            {selectedExercise.safetyNotes.map((note, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-muted">
                <AlertTriangle className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                <span className="leading-relaxed">{note}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Barra de Ação Inferior */}
        <div className="sticky bottom-20 z-30 bg-ink/90 backdrop-blur-xl p-3 rounded-2xl border border-white/[0.08] shadow-2xl flex items-center gap-2.5">
          {hasRealHistory && hist?.resolvedHistoryExerciseId && (
            <button
              type="button"
              onClick={() => onOpenExerciseEvolution(hist.resolvedHistoryExerciseId!)}
              className="h-12 px-4 rounded-xl bg-raised hover:bg-raised-2 text-fg text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <BarChart3 className="w-4 h-4 text-gold" />
              <span>Ver evolução</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleOpenAddSheet(selectedExercise)}
            className="flex-1 h-12 rounded-xl bg-gold hover:bg-gold-bright text-ink font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Adicionar ao treino</span>
          </button>
        </div>
      </div>
    );
  };

  const handleMoveExerciseOrder = (
    dayId: string,
    index: number,
    direction: 'up' | 'down'
  ) => {
    const sourceList = (
      customAiWorkouts && customAiWorkouts.length > 0
        ? customAiWorkouts
        : baseTemplateWorkouts
    ).map((day) => ({
      ...day,
      exercises: [...(day.exercises || [])]
    }));

    const targetDay = sourceList.find((d) => d.id === dayId);
    if (!targetDay) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= targetDay.exercises.length) return;

    const swapped = [...targetDay.exercises];
    const [moved] = swapped.splice(index, 1);
    swapped.splice(targetIndex, 0, moved);
    targetDay.exercises = swapped;

    onUpdateWorkoutsAndSessionSets(
      sourceList,
      sessionSets,
      `Ordem de "${cleanDisplayText(moved.name)}" atualizada na rotina.`,
      'emerald'
    );
  };

  const handleSaveDayHeaderEdit = (dayId: string) => {
    const trimmedTitle = editingDayTitle.trim();
    if (!trimmedTitle) return;

    const sourceList = (
      customAiWorkouts && customAiWorkouts.length > 0
        ? customAiWorkouts
        : baseTemplateWorkouts
    ).map((day) =>
      day.id === dayId
        ? {
            ...day,
            title: trimmedTitle,
            subtitle: editingDaySubtitle.trim() || day.subtitle
          }
        : { ...day, exercises: [...(day.exercises || [])] }
    );

    onUpdateWorkoutsAndSessionSets(
      sourceList,
      sessionSets,
      'Título e foco da rotina atualizados!',
      'emerald'
    );
    setIsEditingRoutine(false);
  };

  // ============================================================================
  // SUBVIEW: MINHA ROTINA & EDITAR ROTINA (Grupo 2)
  // ============================================================================
  const renderMyRoutineView = () => {
    const activeDay =
      dynamicWorkouts.find((d) => d.id === selectedDayId) || dynamicWorkouts[0];

    const startEditingCurrentDay = () => {
      if (!activeDay) return;
      setEditingDayTitle(cleanDisplayText(activeDay.title));
      setEditingDaySubtitle(cleanDisplayText(activeDay.subtitle));
      setIsEditingRoutine(true);
    };

    return (
      <div className="max-w-lg mx-auto space-y-5 pb-20">
        {renderTopSubNav()}

        <div className="flex items-center justify-between pt-1 gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
              PROGRAMAÇÃO SEMANAL
            </span>
            <h1 className="text-2xl font-extrabold text-fg tracking-tight">
              {isEditingRoutine ? 'Editar rotina' : 'Minha rotina'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isEditingRoutine) {
                  setIsEditingRoutine(false);
                } else {
                  startEditingCurrentDay();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isEditingRoutine
                  ? 'bg-gold text-ink border-gold'
                  : 'bg-raised hover:bg-raised-2 border-white/[0.08] text-fg'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingRoutine ? 'Concluir' : 'Editar rotina'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('ai')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-raised hover:bg-raised-2 border border-gold/30 text-xs font-bold text-gold transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Ajustar IA</span>
            </button>
          </div>
        </div>

        {/* Seletor Horizontal de Dias da Rotina */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {dynamicWorkouts.map((day) => {
            const isSelected = day.id === activeDay?.id;
            const isRunningDay = isSessionActive && activeSessionDayId === day.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => {
                  onSelectDayId(day.id);
                  if (isEditingRoutine) {
                    setEditingDayTitle(cleanDisplayText(day.title));
                    setEditingDaySubtitle(cleanDisplayText(day.subtitle));
                  }
                }}
                className={`shrink-0 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gold text-ink border-gold font-bold shadow-sm'
                    : 'bg-surface border-white/[0.06] text-muted hover:text-fg'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold uppercase">{day.shortDay}</span>
                  {isRunningDay && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSelected ? 'bg-ink' : 'bg-ok'
                      }`}
                    />
                  )}
                </div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    isSelected ? 'text-ink/80 font-semibold' : 'text-muted'
                  }`}
                >
                  {day.exercises.length} exerc.
                </div>
              </button>
            );
          })}
        </div>

        {/* Detalhes da Rotina Selecionada */}
        {activeDay && (
          <section className="rounded-2xl bg-surface border border-white/[0.06] p-4 space-y-4">
            {isEditingRoutine ? (
              <div className="p-3.5 rounded-xl bg-raised border border-gold/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gold">
                    Editar Identificação • {activeDay.dayName}
                  </span>
                </div>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editingDayTitle}
                    onChange={(e) => setEditingDayTitle(e.target.value)}
                    placeholder="Nome da divisão (ex.: Treino A • Peito e Tríceps)"
                    className="w-full h-10 rounded-xl bg-surface border border-white/[0.08] px-3 text-xs font-bold text-fg focus:border-gold focus:outline-none"
                  />
                  <input
                    type="text"
                    value={editingDaySubtitle}
                    onChange={(e) => setEditingDaySubtitle(e.target.value)}
                    placeholder="Foco biomecânico da sessão"
                    className="w-full h-10 rounded-xl bg-surface border border-white/[0.08] px-3 text-xs text-muted focus:border-gold focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveDayHeaderEdit(activeDay.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-gold text-ink text-xs font-bold cursor-pointer"
                  >
                    Salvar título
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-3.5">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gold">
                      {activeDay.dayName}
                    </span>
                    {isSessionActive && activeSessionDayId === activeDay.id && (
                      <span className="px-2 py-0.5 rounded-full bg-ok/15 text-ok text-[10px] font-bold uppercase">
                        Sessão Ativa
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-extrabold text-fg leading-snug">
                    {cleanDisplayText(activeDay.title)}
                  </h2>
                  <p className="text-xs text-muted">
                    {cleanDisplayText(activeDay.subtitle)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateToArena(activeDay.id)}
                  className="px-3.5 py-2 rounded-xl bg-gold text-ink font-bold text-xs shrink-0 hover:bg-gold-bright transition-colors cursor-pointer"
                >
                  Ir para Arena
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              {activeDay.exercises.map((ex, idx) => {
                const catalogMatch = fullCatalog.find((c) => c.id === ex.id);
                return (
                  <div
                    key={ex.id}
                    className="p-3.5 rounded-xl bg-raised border border-white/[0.05] flex items-center justify-between gap-2.5"
                  >
                    <div
                      onClick={() => {
                        if (catalogMatch) handleOpenExerciseDetails(catalogMatch);
                      }}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-gold">
                          #{idx + 1}
                        </span>
                        <h3 className="text-sm font-bold text-fg truncate">
                          {cleanDisplayText(ex.name)}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted">
                        <span className="font-mono text-fg font-semibold">
                          {ex.totalSets || ex.baseSets} séries × {ex.reps}
                        </span>
                        <span>·</span>
                        <span>Descanso: {ex.rest}s</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Botões de Reordenação (Subir / Descer) */}
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveExerciseOrder(activeDay.id, idx, 'up')}
                        aria-label={`Mover ${cleanDisplayText(ex.name)} para cima`}
                        title="Subir posição"
                        className="p-1.5 rounded-lg bg-surface hover:bg-raised-2 disabled:opacity-30 text-muted hover:text-fg transition-colors cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeDay.exercises.length - 1}
                        onClick={() =>
                          handleMoveExerciseOrder(activeDay.id, idx, 'down')
                        }
                        aria-label={`Mover ${cleanDisplayText(ex.name)} para baixo`}
                        title="Descer posição"
                        className="p-1.5 rounded-lg bg-surface hover:bg-raised-2 disabled:opacity-30 text-muted hover:text-fg transition-colors cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>

                      {catalogMatch && (
                        <button
                          type="button"
                          onClick={() => handleOpenAddSheet(catalogMatch, activeDay.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-surface hover:bg-raised-2 text-[11px] font-semibold text-gold transition-colors cursor-pointer"
                        >
                          Editar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveExerciseFromRoutine(activeDay.id, ex)}
                        aria-label={`Remover ${cleanDisplayText(ex.name)}`}
                        className="p-1.5 rounded-lg bg-surface hover:bg-rose-950/60 text-muted hover:text-rose-300 transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSubView('library')}
              className="w-full h-11 rounded-xl bg-raised hover:bg-raised-2 border border-gold/30 text-xs font-bold text-gold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar exercício do catálogo</span>
            </button>
          </section>
        )}
      </div>
    );
  };

  // ============================================================================
  // SUBVIEW: AJUSTAR COM IA (Preservação integral do Coach IA e Reformulação)
  // ============================================================================
  const renderAiCoachView = () => (
    <div className="space-y-5">
      <div className="max-w-lg mx-auto">{renderTopSubNav()}</div>
      <AiArchitectureView
        profile={profile}
        goldenAnalysis={goldenAnalysis}
        dynamicWorkouts={dynamicWorkouts}
        selectedDayId={selectedDayId}
        onSelectDayId={onSelectDayId}
        currentDayWorkout={currentDayWorkout}
        activeSelectedDays={activeSelectedDays}
        onToggleTrainingDay={onToggleTrainingDay}
        onReformulate={onReformulate}
        isGeneratingAi={isGeneratingAi}
        customAiWorkouts={customAiWorkouts}
        onResetToDefault={onResetToDefault}
        onNavigateToArena={() => onNavigateToArena(selectedDayId)}
        aiCoachMessages={aiCoachMessages}
        onAskCoach={onAskCoach}
        isAskingCoach={isAskingCoach}
        workoutHistory={workoutHistory}
        onApplyPreviewWorkouts={onApplyPreviewWorkouts}
      />
    </div>
  );

  // ============================================================================
  // SUBVIEW PRINCIPAL: BIBLIOTECA DE EXERCÍCIOS (11._exerc_cios_biblioteca)
  // ============================================================================
  const renderLibraryView = () => (
    <div className="max-w-lg mx-auto space-y-5">
      {renderTopSubNav()}

      {/* Cabeçalho Principal */}
      <section className="pt-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
              CATÁLOGO ATIVO
            </span>
            <h1 className="text-2xl font-extrabold text-fg tracking-tight">
              Exercícios
            </h1>
          </div>

          <div className="inline-flex items-center gap-1.5 bg-raised border border-white/[0.06] px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-gold" />
            <span className="font-mono text-xs font-bold text-fg">
              {fullCatalog.length} exercícios
            </span>
          </div>
        </div>

        <p className="text-xs sm:text-[13px] text-muted">
          Explore variações biomecânicas, consulte orientações e monte suas rotinas de força.
        </p>
      </section>

      {/* Campo de Pesquisa em Tempo Real */}
      <section className="relative">
        <Search className="w-5 h-5 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por nome, músculo ou equipamento..."
          aria-label="Buscar exercícios"
          className={`w-full h-12 bg-raised border border-white/[0.07] focus:border-gold rounded-xl pl-10 ${
            searchQuery.trim().length > 0 ? 'pr-11' : 'pr-3.5'
          } text-[13px] text-fg placeholder:text-muted focus:outline-none transition-colors`}
        />
        {searchQuery.trim().length > 0 && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Limpar busca"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface text-muted hover:text-fg flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </section>

      {/* Filtros Horizontais: Grupo Muscular */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Músculo Alvo
          </span>
          <span className="text-[11px] font-semibold text-gold">
            Deslize para ver todos
          </span>
        </div>

        <div
          role="group"
          aria-label="Filtrar por grupo muscular"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
        >
          {MUSCLE_FILTER_OPTIONS.map((item) => {
            const isSelected = muscleFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setMuscleFilter(item.id)}
                className={`shrink-0 px-4 h-9 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gold text-ink shadow-sm'
                    : 'bg-raised text-muted hover:text-fg'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Filtros Horizontais: Equipamento */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
            Aparelho & Carga
          </span>
          <span className="font-mono text-xs font-semibold text-muted">
            {filteredCatalog.length}{' '}
            {filteredCatalog.length === 1 ? 'listado' : 'listados'}
          </span>
        </div>

        <div
          role="group"
          aria-label="Filtrar por equipamento"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
        >
          {EQUIPMENT_FILTER_OPTIONS.map((item) => {
            const isSelected = equipmentFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setEquipmentFilter(item.id)}
                className={`shrink-0 px-3.5 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gold text-ink shadow-sm'
                    : 'bg-raised border border-transparent text-muted hover:text-fg'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Cartão de Destaque Biomecânico e Atalhos de Rotina */}
      <section className="bg-raised border border-white/[0.06] rounded-2xl p-4 shadow-md flex items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold/15">
            <Sparkles className="w-3.5 h-3.5 text-gold" />
            <span className="text-[11px] font-bold text-gold uppercase tracking-wider">
              Rotina Atual: {currentDayWorkout?.shortDay || 'SEG'}
            </span>
          </div>
          <h2 className="text-base font-bold text-fg truncate pt-0.5">
            {cleanDisplayText(currentDayWorkout?.title || 'Treino Principal')}
          </h2>
          <p className="text-xs text-muted">
            {currentDayWorkout?.exercises.length || 0} exercícios planejados para este dia.
          </p>
        </div>

        <div className="flex flex-col gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSubView('routine')}
            className="px-3 py-1.5 rounded-xl bg-surface hover:bg-raised-2 border border-white/[0.08] text-xs font-bold text-fg transition-colors cursor-pointer"
          >
            Ver rotina
          </button>
          <button
            type="button"
            onClick={() => setSubView('ai')}
            className="px-3 py-1.5 rounded-xl bg-gold/15 hover:bg-gold/25 text-xs font-bold text-gold transition-colors cursor-pointer"
          >
            Coach IA
          </button>
        </div>
      </section>

      {/* Lista de Cartões de Exercícios ou Estado Vazio */}
      {fullCatalog.length === 0 ? (
        <section className="bg-surface border border-white/[0.06] rounded-2xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-raised mx-auto flex items-center justify-center text-gold">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-fg">
              Não existem exercícios cadastrados
            </h2>
            <p className="text-xs text-muted max-w-xs mx-auto">
              Cadastre um exercício personalizado abaixo para iniciar seu catálogo.
            </p>
          </div>
        </section>
      ) : filteredCatalog.length === 0 ? (
        <section className="bg-surface border border-white/[0.06] rounded-2xl p-8 text-center space-y-3.5">
          <div className="w-16 h-16 rounded-full bg-raised mx-auto flex items-center justify-center text-gold">
            <Search className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-fg">
              Nenhum exercício encontrado
            </h2>
            <p className="text-xs sm:text-sm text-muted max-w-xs mx-auto">
              Tente outro nome ou ajuste os filtros.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAllFilters}
            className="h-10 px-5 rounded-xl bg-gold text-ink text-xs font-bold shadow-sm hover:bg-gold-bright transition-colors cursor-pointer"
          >
            Limpar filtros
          </button>
        </section>
      ) : (
        <section aria-label="Lista de exercícios" className="space-y-3">
          {filteredCatalog.map((exercise) => {
            const hist = historyByExerciseId.get(exercise.id);
            const hasPR = hist?.hasHistory && hist.bestWeightKg !== null;

            return (
              <article
                key={exercise.id}
                onClick={() => handleOpenExerciseDetails(exercise)}
                className="bg-surface hover:bg-[#171A21] border border-white/[0.06] rounded-2xl p-3.5 shadow-sm transition-all active:scale-[0.99] cursor-pointer flex items-center justify-between gap-2.5 group"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-raised border border-white/[0.05] shrink-0 flex items-center justify-center text-gold">
                    <BiomechanicalVectorGraphic
                      muscleFilter={exercise.muscleFilter}
                      compact
                    />
                  </div>

                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-gold/12 text-gold">
                        {exercise.categoryLabel}
                      </span>
                      {exercise.isCustom && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-raised text-muted">
                          Personalizado
                        </span>
                      )}
                      {hasPR && (
                        <span className="font-mono text-[11px] font-semibold text-ok">
                          PR: {hist!.bestWeightKg} kg
                        </span>
                      )}
                    </div>

                    <h3 className="text-[15px] font-bold text-fg leading-snug line-clamp-2 mt-1">
                      {exercise.name}
                    </h3>

                    <p className="text-xs text-muted truncate mt-0.5">
                      {exercise.primaryMuscleLabel} · {exercise.equipmentLabel}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenAddSheet(exercise);
                    }}
                    aria-label={`Adicionar ${exercise.name} ao treino`}
                    className="w-8 h-8 rounded-full bg-raised hover:bg-gold text-gold hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  <div className="w-8 h-8 rounded-full bg-raised flex items-center justify-center text-muted group-hover:text-gold transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Barra Flutuante para Criar Exercício Personalizado */}
      <div className="pt-2">
        <div className="bg-raised/95 border border-white/[0.08] rounded-2xl p-3.5 shadow-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gold/15 flex items-center justify-center text-gold shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-bold text-fg">
                Personalizar Catálogo
              </span>
              <span className="block text-xs text-muted truncate">
                Cadastre um exercício personalizado permanente
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCustomError(null);
              setShowCreateCustomModal(true);
            }}
            className="h-10 px-4 rounded-xl bg-gold hover:bg-gold-bright text-ink text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-transform active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Novo</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {subView === 'library' && renderLibraryView()}
      {subView === 'details' && renderExerciseDetailsView()}
      {subView === 'routine' && renderMyRoutineView()}
      {subView === 'ai' && renderAiCoachView()}

      {/* ==================================================================== */}
      {/* BOTTOM SHEET: ADICIONAR AO TREINO (13._exerc_cios_adicionar_rotina)  */}
      {/* ==================================================================== */}
      {addSheetExercise && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adicionar ao treino"
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm"
        >
          <div
            onClick={() => setAddSheetExercise(null)}
            className="flex-1 w-full cursor-pointer"
          />

          <div className="w-full max-w-lg mx-auto bg-surface border-t border-white/[0.08] rounded-t-3xl shadow-2xl max-h-[86vh] overflow-y-auto pb-safe flex flex-col">
            {/* Drag Handle */}
            <div className="w-full pt-3 pb-1 flex items-center justify-center">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Header */}
            <div className="px-4 pt-2 pb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-1">
                  <ListChecks className="w-4 h-4 text-gold" />
                  <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
                    ROTINAS & CICLOS
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-fg tracking-tight">
                  Adicionar ao treino
                </h2>
                <p className="text-xs text-muted mt-0.5 leading-snug">
                  <strong className="text-fg">{addSheetExercise.name}</strong> ·
                  Selecione para qual rotina deseja enviar este exercício
                </p>
              </div>

              <button
                type="button"
                onClick={() => setAddSheetExercise(null)}
                aria-label="Fechar janela de rotina"
                className="w-9 h-9 rounded-full bg-raised text-muted hover:text-fg flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lista de Rotinas Disponíveis */}
            <div className="px-4 py-1.5 space-y-2 max-h-[34vh] overflow-y-auto">
              {dynamicWorkouts.map((day) => {
                const isSelected = day.id === targetRoutineDayId;
                const existingInRoutine = findExistingExerciseInRoutine(
                  day,
                  addSheetExercise
                );
                const isCurrentActiveSessionDay =
                  isSessionActive && activeSessionDayId === day.id;

                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => handleSelectTargetRoutineInSheet(day.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-raised border-gold shadow-md'
                        : 'bg-raised/60 border-white/[0.05] hover:bg-raised'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-sm font-bold ${
                            isSelected ? 'text-gold' : 'text-fg'
                          }`}
                        >
                          {cleanDisplayText(day.title)}
                        </span>
                        {day.id === currentDayWorkout?.id && (
                          <span className="px-2 py-0.5 rounded-full bg-gold/15 text-gold text-[10px] font-bold uppercase">
                            Ativo
                          </span>
                        )}
                        {existingInRoutine && (
                          <span className="px-2 py-0.5 rounded-full bg-ok/15 text-ok text-[10px] font-bold uppercase">
                            Já na rotina
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-muted" />
                          {day.dayName}
                        </span>
                        <span>•</span>
                        <span>{day.exercises.length} exercícios atuais</span>
                      </div>

                      {isSelected && (
                        <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink text-[11px] font-medium text-muted">
                          <Clock className="w-3.5 h-3.5 text-gold" />
                          <span>
                            Previsão: {plannedSets} séries de trabalho ({plannedReps} reps)
                          </span>
                        </div>
                      )}

                      {isSelected && isCurrentActiveSessionDay && (
                        <div className="mt-1.5 text-[11px] text-ok flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Sessão em andamento protegida: suas séries já concluídas serão preservadas.
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-1 border ${
                        isSelected
                          ? 'bg-gold border-gold text-ink'
                          : 'bg-surface border-white/15'
                      }`}
                    >
                      {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-ink" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Configuração Inicial de Séries, Repetições e Posição */}
            <div className="px-4 pt-2 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-raised border border-white/[0.05] space-y-1.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                    Séries Planejadas
                  </span>
                  <div className="flex items-center gap-1">
                    {SETS_PRESETS.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPlannedSets(num)}
                        className={`flex-1 h-8 rounded-lg font-mono text-xs font-bold transition-colors cursor-pointer ${
                          plannedSets === num
                            ? 'bg-gold text-ink'
                            : 'bg-surface text-muted hover:text-fg'
                        }`}
                      >
                        {num}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-raised border border-white/[0.05] space-y-1.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                    Faixa de Reps
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {REPS_PRESETS.map((rep) => (
                      <button
                        key={rep}
                        type="button"
                        onClick={() => setPlannedReps(rep)}
                        className={`h-8 rounded-lg font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                          plannedReps === rep
                            ? 'bg-gold text-ink'
                            : 'bg-surface text-muted hover:text-fg'
                        }`}
                      >
                        {rep}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Posição na Rotina */}
              <div className="p-3 rounded-xl bg-raised border border-white/[0.05] flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-muted">
                    Ordem de Execução
                  </span>
                  <span className="text-xs font-semibold text-fg">
                    Posição na rotina
                  </span>
                </div>

                <div className="flex items-center p-1 rounded-lg bg-ink gap-1">
                  <button
                    type="button"
                    onClick={() => setRoutinePosition('start')}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      routinePosition === 'start'
                        ? 'bg-raised text-gold'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    Início (1º)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoutinePosition('end')}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      routinePosition === 'end'
                        ? 'bg-raised text-gold'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    Final
                  </button>
                </div>
              </div>

              {/* Feedback de Status */}
              {sheetFeedback ? (
                <div
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                    sheetFeedback.type === 'success'
                      ? 'bg-ok/15 text-ok'
                      : sheetFeedback.type === 'error'
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-gold/15 text-gold'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{sheetFeedback.text}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-gold/10 text-gold text-xs font-medium">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    {findExistingExerciseInRoutine(
                      dynamicWorkouts.find((d) => d.id === targetRoutineDayId),
                      addSheetExercise
                    )
                      ? 'Este exercício já está na rotina selecionada. Confirmar atualizará suas séries e repetições.'
                      : 'Exercício configurado e pronto para a rotina selecionada.'}
                  </span>
                </div>
              )}
            </div>

            {/* Botões de Ação */}
            <div className="px-4 pt-3 pb-6 space-y-2">
              <button
                type="button"
                onClick={handleConfirmAddToRoutine}
                className="w-full h-12 rounded-xl bg-gold hover:bg-gold-bright text-ink font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>
                  {findExistingExerciseInRoutine(
                    dynamicWorkouts.find((d) => d.id === targetRoutineDayId),
                    addSheetExercise
                  )
                    ? 'Atualizar exercício na rotina'
                    : 'Salvar exercício na rotina'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAddSheetExercise(null);
                  setSubView('routine');
                }}
                className="w-full h-11 rounded-xl bg-raised hover:bg-raised-2 text-fg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ListChecks className="w-4 h-4 text-gold" />
                <span>Gerenciar Minha Rotina</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: CADASTRAR EXERCÍCIO PERSONALIZADO NO CATÁLOGO                 */}
      {/* ==================================================================== */}
      {showCreateCustomModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Novo exercício personalizado"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onSubmit={handleCreateCustomExerciseSubmit}
            className="w-full max-w-md bg-surface border border-white/[0.08] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl pb-safe"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
                  CATÁLOGO PERMANENTE
                </span>
                <h2 className="text-lg font-extrabold text-fg">
                  Novo Exercício Personalizado
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateCustomModal(false)}
                className="w-9 h-9 rounded-full bg-raised text-muted hover:text-fg flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-muted mb-1">
                  Nome do exercício
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Ex: Supino Articulado Declinado"
                  className="w-full h-11 rounded-xl bg-raised border border-white/[0.08] px-3.5 text-sm text-fg focus:outline-none focus:border-gold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-muted mb-1">
                    Grupo muscular
                  </label>
                  <select
                    value={customMuscle}
                    onChange={(e) =>
                      setCustomMuscle(
                        e.target.value as Exclude<ExerciseMuscleFilter, 'all'>
                      )
                    }
                    className="w-full h-11 rounded-xl bg-raised border border-white/[0.08] px-3 text-xs font-semibold text-fg focus:outline-none focus:border-gold"
                  >
                    {MUSCLE_FILTER_OPTIONS.filter((m) => m.id !== 'all').map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-muted mb-1">
                    Equipamento
                  </label>
                  <select
                    value={customEquipment}
                    onChange={(e) =>
                      setCustomEquipment(e.target.value as ExerciseEquipmentCategory)
                    }
                    className="w-full h-11 rounded-xl bg-raised border border-white/[0.08] px-3 text-xs font-semibold text-fg focus:outline-none focus:border-gold"
                  >
                    {EQUIPMENT_FILTER_OPTIONS.filter((eq) => eq.id !== 'all').map(
                      (eq) => (
                        <option key={eq.id} value={eq.id}>
                          {eq.label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted mb-1">
                  Categoria biomecânica
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Composto', 'Isolamento'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCustomCategory(cat)}
                      className={`h-9 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        customCategory === cat
                          ? 'bg-gold text-ink'
                          : 'bg-raised text-muted'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted mb-1">
                  Observação de execução (opcional)
                </label>
                <textarea
                  rows={2}
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="Ex: Pegada neutra com pausa de 1s no pico da contração."
                  className="w-full rounded-xl bg-raised border border-white/[0.08] p-3 text-xs text-fg focus:outline-none focus:border-gold"
                />
              </div>

              {customError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
                  {customError}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreateCustomModal(false)}
                className="flex-1 h-11 rounded-xl bg-raised text-xs font-bold text-muted hover:text-fg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 h-11 rounded-xl bg-gold text-ink text-xs font-bold hover:bg-gold-bright cursor-pointer"
              >
                Salvar no Catálogo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/**
 * Ilustração vetorial anatômica/biomecânica limpa, rápida e sem imagens externas quebradas.
 */
function BiomechanicalVectorGraphic({
  muscleFilter,
  compact = false
}: {
  muscleFilter: Exclude<ExerciseMuscleFilter, 'all'>;
  compact?: boolean;
}) {
  const sizeClass = compact ? 'w-7 h-7' : 'w-12 h-12';

  switch (muscleFilter) {
    case 'peito':
      return (
        <svg
          className={`${sizeClass} text-gold`}
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 24H42" />
          <path d="M11 17V31" />
          <path d="M37 17V31" />
          <path d="M16 20C19 16 29 16 32 20" strokeOpacity="0.65" />
          <circle cx="24" cy="24" r="3" fill="currentColor" />
        </svg>
      );
    case 'costas':
      return (
        <svg
          className={`${sizeClass} text-gold`}
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 12H38" />
          <path d="M24 12V36" />
          <path d="M14 18L24 28L34 18" />
          <path d="M18 36H30" strokeOpacity="0.65" />
        </svg>
      );
    case 'pernas':
    case 'panturrilha':
      return (
        <svg
          className={`${sizeClass} text-gold`}
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="24" cy="10" r="3.5" />
          <path d="M14 16H34" />
          <path d="M20 16L16 28L18 40" />
          <path d="M28 16L32 28L30 40" />
        </svg>
      );
    case 'ombros':
      return (
        <svg
          className={`${sizeClass} text-gold`}
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="24" cy="12" r="3.5" />
          <path d="M10 26L18 18H30L38 26" />
          <path d="M24 18V36" />
        </svg>
      );
    case 'bracos':
      return (
        <svg
          className={`${sizeClass} text-gold`}
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 30C14 22 20 18 26 22L32 14" />
          <path d="M14 30H28C32 30 34 27 34 24" />
          <circle cx="33" cy="13" r="3" fill="currentColor" />
        </svg>
      );
    case 'abdomen':
    case 'pescoco':
    default:
      return (
        <svg
          className={`${sizeClass} text-gold`}
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="15" y="10" width="18" height="28" rx="5" />
          <path d="M24 12V36" />
          <path d="M17 19H31" />
          <path d="M17 27H31" />
        </svg>
      );
  }
}
