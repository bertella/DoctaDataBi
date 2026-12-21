import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Database,
  Eye,
  FolderOpen,
  KeyRound,
  Lightbulb,
  Link2,
  Lock,
  RotateCcw,
  Table2,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  executeSqlQuery,
  type SqlExecutionResult,
} from '../../lib/sqlSimulator/sqlEngine';
import {
  createDmlSession,
  type DmlSession,
} from '../../lib/sqlSimulator/dmlSession';
import {
  getSqlTokenClass,
  tokenizeSqlForHighlight,
} from '../../lib/sqlSimulator/sqlHighlight';
import {
  TIENDA_SCHEMA,
  type SqlPrimitive,
  type TableName,
} from '../../lib/sqlSimulator/tiendaDataset';
import { type ChallengeValidationResult } from '../../lib/sqlSimulator/challengeValidator';
import type {
  LessonChallenge,
  LessonSection,
} from '../../lib/sqlSimulator/lesson41Content';

export interface SqlWorkbenchLessonConfig {
  lessonHeaderLabel: string;
  moduleSubtitle: string;
  completedTitle: string;
  defaultQuery: string;
  stepShortLabels: string[];
  sections: LessonSection[];
  challenges: LessonChallenge[];
  storageKeyChallenges: string;
  storageKeyCompleted: string;
  allowDml?: boolean;
  nextLesson?: {
    label: string;
    to: string;
  };
}

export interface SqlWorkbenchLessonProps {
  config: SqlWorkbenchLessonConfig;
  onComplete?: () => void;
  isCompleted?: boolean;
  onBack?: () => void;
  backLabel?: string;
}

const REQUIRED_FAILED_ATTEMPTS_FOR_SOLUTION = 2;

type SimulatorTab = 'results' | 'schema' | 'challenges';

interface HelpPanelState {
  conceptual: boolean;
  structure: boolean;
  solution: boolean;
}

const DEFAULT_HELP_STATE: HelpPanelState = {
  conceptual: false,
  structure: false,
  solution: false,
};

function formatCellValue(value: SqlPrimitive): string {
  if (value === null) return 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return String(value);
    return value.toFixed(2);
  }
  return value;
}

function readStoredChallenges(storageKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function readStoredCompleted(storageKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(storageKey) === 'true';
  } catch {
    return false;
  }
}

function HighlightedSql({ sql }: { sql: string }) {
  const tokens = useMemo(() => tokenizeSqlForHighlight(sql), [sql]);
  return (
    <>
      {tokens.map((token, idx) => (
        <span key={idx} className={getSqlTokenClass(token.kind)}>
          {token.value}
        </span>
      ))}
    </>
  );
}

function SqlCodeBlock({
  sql,
  showLineNumbers = true,
  className = '',
}: {
  sql: string;
  showLineNumbers?: boolean;
  className?: string;
}) {
  const lines = useMemo(() => sql.split('\n'), [sql]);
  return (
    <div className={`flex overflow-x-auto bg-white ${className}`}>
      {showLineNumbers && (
        <div
          aria-hidden="true"
          className="select-none border-r border-[#DDE2E8] bg-[#F3F4F6] px-3 py-3 text-right font-mono text-[15px] leading-7 text-[#6B7280] tabular-nums sm:text-[16px]"
        >
          {lines.map((_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>
      )}
      <pre className="m-0 flex-1 overflow-x-auto bg-white px-4 py-3 font-mono text-[15px] leading-7 text-[#111827] sm:text-[16px]">
        <code>
          <HighlightedSql sql={sql} />
        </code>
      </pre>
    </div>
  );
}

export function SqlWorkbenchLesson({
  config,
  onComplete,
  isCompleted,
  onBack,
  backLabel = 'Volver al campus',
}: SqlWorkbenchLessonProps) {
  const TOTAL_STEPS = config.sections.length + 1;
  const CHALLENGES_STEP_INDEX = TOTAL_STEPS - 1;

  const simulatorRef = useRef<HTMLDivElement | null>(null);
  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightPreRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const dmlSessionRef = useRef<DmlSession | null>(
    config.allowDml ? createDmlSession() : null
  );

  const [currentStep, setCurrentStep] = useState<number>(0);
  const [tipExpandedByStep, setTipExpandedByStep] = useState<
    Record<string, boolean>
  >({});

  const [sql, setSql] = useState<string>(config.defaultQuery);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);
  const [activeTab, setActiveTab] = useState<SimulatorTab>('results');
  const [selectedSchemaTable, setSelectedSchemaTable] =
    useState<TableName>('productos');

  const [passedChallengeIds, setPassedChallengeIds] = useState<string[]>(() =>
    readStoredChallenges(config.storageKeyChallenges)
  );
  const [activeChallengeId, setActiveChallengeId] = useState<string>(
    config.challenges[0].id
  );
  const [failedAttempts, setFailedAttempts] = useState<Record<string, number>>(
    {}
  );
  const [helpStateByChallenge, setHelpStateByChallenge] = useState<
    Record<string, HelpPanelState>
  >({});
  const [challengeFeedback, setChallengeFeedback] = useState<
    Record<string, ChallengeValidationResult | undefined>
  >({});

  const [localCompleted, setLocalCompleted] = useState<boolean>(() =>
    readStoredCompleted(config.storageKeyCompleted)
  );
  const lessonDone = isCompleted ?? localCompleted;

  const isChallengesStep = currentStep === CHALLENGES_STEP_INDEX;
  const activeSection = isChallengesStep
    ? null
    : config.sections[currentStep] ?? config.sections[0];

  const activeChallenge = useMemo(
    () =>
      config.challenges.find((c) => c.id === activeChallengeId) ??
      config.challenges[0],
    [config.challenges, activeChallengeId]
  );

  const activeSchema = useMemo(
    () =>
      TIENDA_SCHEMA.find((t) => t.name === selectedSchemaTable) ??
      TIENDA_SCHEMA[0],
    [selectedSchemaTable]
  );

  const lineCount = useMemo(() => Math.max(5, sql.split('\n').length), [sql]);
  const highlightedEditorSql = useMemo(
    () => (sql.endsWith('\n') ? `${sql} ` : sql),
    [sql]
  );
  const stepProgressPct = Math.round(((currentStep + 1) / TOTAL_STEPS) * 100);
  const currentFeedback = challengeFeedback[activeChallenge.id];
  const isCurrentChallengePassed = passedChallengeIds.includes(
    activeChallenge.id
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        config.storageKeyChallenges,
        JSON.stringify(passedChallengeIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [config.storageKeyChallenges, passedChallengeIds]);

  const syncEditorScroll = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    if (highlightPreRef.current) {
      highlightPreRef.current.scrollTop = textarea.scrollTop;
      highlightPreRef.current.scrollLeft = textarea.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = textarea.scrollTop;
    }
  }, []);

  const goToStep = useCallback(
    (stepIndex: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, stepIndex));
      setCurrentStep(clamped);
      leftScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      if (clamped === CHALLENGES_STEP_INDEX) {
        setActiveTab('challenges');
        setSql(config.defaultQuery);
        setResult(null);
        if (config.allowDml) {
          dmlSessionRef.current = createDmlSession();
        }
        setHelpStateByChallenge((prev) => ({
          ...prev,
          [activeChallengeId]: { ...DEFAULT_HELP_STATE },
        }));
      }
    },
    [TOTAL_STEPS, CHALLENGES_STEP_INDEX, config.defaultQuery, config.allowDml, activeChallengeId]
  );

  const validateAgainstChallenge = useCallback(
    (
      rawSql: string,
      execResult: SqlExecutionResult,
      targetChallengeId: string
    ) => {
      const challenge = config.challenges.find(
        (c) => c.id === targetChallengeId
      );
      if (!challenge) return;

      const priorAttempts = failedAttempts[challenge.id] ?? 0;
      const validation = challenge.validate(rawSql, execResult, priorAttempts);
      setChallengeFeedback((prev) => ({
        ...prev,
        [challenge.id]: validation,
      }));

      if (validation.passed) {
        setPassedChallengeIds((prev) =>
          prev.includes(challenge.id) ? prev : [...prev, challenge.id]
        );
      } else {
        setFailedAttempts((prev) => ({
          ...prev,
          [challenge.id]: (prev[challenge.id] ?? 0) + 1,
        }));
      }
    },
    [config.challenges, failedAttempts]
  );

  const runQuery = useCallback(
    (options?: {
      validateActiveChallenge?: boolean;
      targetTab?: SimulatorTab;
    }) => {
      if (config.allowDml && !dmlSessionRef.current) {
        dmlSessionRef.current = createDmlSession();
      }
      const execResult = executeSqlQuery(
        sql,
        config.allowDml ? dmlSessionRef.current ?? undefined : undefined
      );
      setResult(execResult);

      if (options?.targetTab) {
        setActiveTab(options.targetTab);
      } else if (activeTab === 'schema') {
        setActiveTab('results');
      }

      const shouldValidate =
        options?.validateActiveChallenge ??
        (activeTab === 'challenges' || isChallengesStep);

      if (shouldValidate) {
        validateAgainstChallenge(sql, execResult, activeChallengeId);
      }
    },
    [
      sql,
      config.allowDml,
      activeTab,
      isChallengesStep,
      activeChallengeId,
      validateAgainstChallenge,
    ]
  );

  const handleSelectChallenge = useCallback(
    (challengeId: string) => {
      const challenge = config.challenges.find((c) => c.id === challengeId);
      if (!challenge) return;
      setActiveChallengeId(challengeId);
      setActiveTab('challenges');
      // Never inject solved or partial SQL: leave only short guiding comment
      setSql(challenge.starterSql);
      setResult(null);
      if (config.allowDml) {
        dmlSessionRef.current = createDmlSession();
      }
      // All tiered help panels start collapsed when entering a challenge
      setHelpStateByChallenge((prev) => ({
        ...prev,
        [challengeId]: { ...DEFAULT_HELP_STATE },
      }));
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 40);
      if (window.innerWidth < 1024 && simulatorRef.current) {
        simulatorRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }
    },
    [config.challenges, config.allowDml]
  );

  const handleResetEditor = useCallback(() => {
    const emptyStarter =
      activeTab === 'challenges' || isChallengesStep
        ? activeChallenge.starterSql
        : config.defaultQuery;
    setSql(emptyStarter);
    setResult(null);
    if (config.allowDml) {
      dmlSessionRef.current = createDmlSession();
    }
    if (activeTab === 'challenges' || isChallengesStep) {
      setChallengeFeedback((prev) => ({
        ...prev,
        [activeChallenge.id]: undefined,
      }));
    }
    textareaRef.current?.focus();
  }, [activeTab, isChallengesStep, activeChallenge, config.defaultQuery, config.allowDml]);

  const handleEditorKeyDown = useCallback(
    (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        runQuery();
        return;
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        const target = event.currentTarget;
        const start = target.selectionStart;
        const end = target.selectionEnd;
        const nextVal = `${sql.slice(0, start)}  ${sql.slice(end)}`;
        setSql(nextVal);
        window.requestAnimationFrame(() => {
          target.selectionStart = start + 2;
          target.selectionEnd = start + 2;
        });
      }
    },
    [sql, runQuery]
  );

  const handleCompleteLesson = useCallback(() => {
    setLocalCompleted(true);
    try {
      window.localStorage.setItem(config.storageKeyCompleted, 'true');
    } catch {
      // Ignore storage error
    }
    onComplete?.();
  }, [config.storageKeyCompleted, onComplete]);

  const toggleExtraTip = useCallback((key: string) => {
    setTipExpandedByStep((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const toggleHelpTier = useCallback(
    (challengeId: string, tier: keyof HelpPanelState) => {
      setHelpStateByChallenge((prev) => {
        const current = prev[challengeId] ?? DEFAULT_HELP_STATE;
        return {
          ...prev,
          [challengeId]: {
            ...current,
            [tier]: !current[tier],
          },
        };
      });
    },
    []
  );

  function renderTieredHelp(challenge: LessonChallenge) {
    const state = helpStateByChallenge[challenge.id] ?? DEFAULT_HELP_STATE;
    const attempts = failedAttempts[challenge.id] ?? 0;
    const solutionUnlocked = attempts >= REQUIRED_FAILED_ATTEMPTS_FOR_SOLUTION;
    const remainingAttempts = Math.max(
      0,
      REQUIRED_FAILED_ATTEMPTS_FOR_SOLUTION - attempts
    );

    return (
      <div className="space-y-3 border-t border-[#DDE2E8] pt-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={state.conceptual}
            onClick={() => toggleHelpTier(challenge.id, 'conceptual')}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              state.conceptual
                ? 'border-[#D97706] bg-[#FEF3C7] text-[#92400E]'
                : 'border-[#C9CFD6] bg-white text-[#374151] hover:border-[#9CA3AF] hover:bg-[#F3F4F6]'
            }`}
          >
            <Lightbulb className="h-4 w-4 text-[#D97706]" />
            <span>Pista conceptual</span>
          </button>

          <button
            type="button"
            aria-expanded={state.structure}
            onClick={() => toggleHelpTier(challenge.id, 'structure')}
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              state.structure
                ? 'border-[#00758F] bg-[#E6F4F7] text-[#00556A]'
                : 'border-[#C9CFD6] bg-white text-[#374151] hover:border-[#9CA3AF] hover:bg-[#F3F4F6]'
            }`}
          >
            <Code2 className="h-4 w-4 text-[#00758F]" />
            <span>Mostrar estructura</span>
          </button>

          <button
            type="button"
            disabled={!solutionUnlocked}
            aria-expanded={solutionUnlocked ? state.solution : false}
            onClick={() => {
              if (!solutionUnlocked) return;
              toggleHelpTier(challenge.id, 'solution');
            }}
            title={
              solutionUnlocked
                ? 'Ver solución de referencia'
                : `Se desbloquea tras ${REQUIRED_FAILED_ATTEMPTS_FOR_SOLUTION} intentos fallidos`
            }
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              !solutionUnlocked
                ? 'cursor-not-allowed border-[#DCE0E5] bg-[#F3F4F6] text-[#6B7280]'
                : state.solution
                  ? 'border-[#0052CC] bg-[#EBF2FF] text-[#003E99]'
                  : 'border-[#C9CFD6] bg-white text-[#374151] hover:border-[#9CA3AF] hover:bg-[#F3F4F6]'
            }`}
          >
            {solutionUnlocked ? (
              <Eye className="h-4 w-4 text-[#0052CC]" />
            ) : (
              <Lock className="h-4 w-4 text-[#6B7280]" />
            )}
            <span>
              {solutionUnlocked
                ? 'Ver solución'
                : `Ver solución (${Math.min(attempts, REQUIRED_FAILED_ATTEMPTS_FOR_SOLUTION)}/${REQUIRED_FAILED_ATTEMPTS_FOR_SOLUTION})`}
            </span>
          </button>
        </div>

        {!solutionUnlocked && remainingAttempts > 0 && attempts > 0 && (
          <p className="text-sm text-[#4B5563]">
            Te{' '}
            {remainingAttempts === 1
              ? 'falta 1 intento fallido'
              : `faltan ${remainingAttempts} intentos fallidos`}{' '}
            para desbloquear la solución. Seguí probando.
          </p>
        )}

        {state.conceptual && (
          <div className="rounded-md border border-[#EAB308]/60 bg-[#FEFCE8] px-4 py-3 text-[15px] leading-relaxed text-[#713F12]">
            <strong className="font-semibold">Pista conceptual:</strong>{' '}
            {challenge.conceptualHint}
          </div>
        )}

        {state.structure && (
          <div className="overflow-hidden rounded-md border border-[#00758F]/40 bg-white">
            <div className="border-b border-[#00758F]/20 bg-[#EBF5F8] px-4 py-2 text-sm font-medium text-[#00556A]">
              Estructura (completá los espacios ___)
            </div>
            <SqlCodeBlock sql={challenge.structureSkeleton} />
          </div>
        )}

        {solutionUnlocked && state.solution && (
          <div className="overflow-hidden rounded-md border border-[#0052CC]/35 bg-white">
            <div className="border-b border-[#0052CC]/20 bg-[#EDF3FF] px-4 py-2 text-sm font-medium text-[#003E99]">
              Solución de referencia (escribila en el editor para validar)
            </div>
            <div className="select-text">
              <SqlCodeBlock sql={challenge.solutionSql} />
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col bg-[#E8ECF0] text-[#1F2937] lg:h-full lg:overflow-hidden">
      {/* Main 2-panel split workspace (fixed viewport height on desktop) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-[#C9CFD6] lg:grid-cols-[minmax(0,45%)_minmax(0,55%)] lg:divide-x lg:divide-y-0 lg:overflow-hidden">
        {/* LEFT PANEL: Step-by-step interactive guide (Light Workbench surface) */}
        <section
          aria-label="Guía de la lección"
          className="flex min-h-0 flex-col bg-[#F7F8FA] lg:overflow-hidden"
        >
          {/* Stepper Header + Progress Bar + Jump Pills */}
          <div className="shrink-0 border-b border-[#D1D6DC] bg-[#F0F2F5] px-4 py-3.5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3 text-sm">
                {onBack && (
                  <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#C9CFD6] bg-white px-2.5 py-1 text-sm font-medium text-[#374151] transition-colors hover:border-[#00758F] hover:text-[#00618A] whitespace-nowrap"
                    title={backLabel}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Campus</span>
                  </button>
                )}
                <span className="truncate font-semibold text-[#00618A]">
                  {config.lessonHeaderLabel}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2 text-sm">
                <span className="font-mono font-semibold text-[#374151] tabular-nums whitespace-nowrap">
                  Paso {currentStep + 1} de {TOTAL_STEPS}
                </span>
                {lessonDone && (
                  <CheckCircle2
                    className="h-4 w-4 text-[#15803D]"
                    aria-label="Lección completada"
                  />
                )}
              </div>
            </div>

            {/* Slim MySQL-blue progress bar */}
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DCE1E7]">
              <div
                className="h-full rounded-full bg-[#00758F] transition-all duration-200"
                style={{ width: `${stepProgressPct}%` }}
              />
            </div>

            {/* Interactive step switcher buttons */}
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {config.stepShortLabels.map((label, idx) => {
                const isActive = idx === currentStep;
                const isVisited = idx < currentStep;
                const isChallengePill = idx === CHALLENGES_STEP_INDEX;
                const allChallengesDone =
                  passedChallengeIds.length === config.challenges.length;

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => goToStep(idx)}
                    title={`Paso ${idx + 1}: ${label}`}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? isChallengePill
                          ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                          : 'border-[#00758F] bg-[#00758F] text-white'
                        : isChallengePill && allChallengesDone
                          ? 'border-[#15803D]/50 bg-[#ECFDF5] text-[#166534] hover:border-[#15803D]'
                          : isVisited
                            ? 'border-[#C9CFD6] bg-white text-[#1F2937] hover:border-[#00758F]'
                            : 'border-[#D4D9DF] bg-[#F8F9FA] text-[#4B5563] hover:border-[#9CA3AF] hover:bg-white'
                    }`}
                  >
                    <span className="font-mono text-sm tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="hidden 2xl:inline">{label}</span>
                    {isChallengePill && (
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isActive ? 'text-[#14532D]' : 'text-[#15803D]'
                        }`}
                      >
                        {passedChallengeIds.length}/{config.challenges.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Step Body (ONLY ONE SECTION VISIBLE AT A TIME) */}
          <div
            ref={leftScrollRef}
            className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7"
          >
            {activeSection ? (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium text-[#4B5563]">
                    <span className="font-mono font-semibold text-[#00618A] tabular-nums">
                      {activeSection.number}
                    </span>
                    <span aria-hidden="true" className="text-[#9CA3AF]">
                      ·
                    </span>
                    <span>{config.moduleSubtitle}</span>
                  </div>
                  <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-[#111827] sm:text-[28px]">
                    {activeSection.title}
                  </h1>
                  <div className="mt-3 space-y-3 text-[16px] leading-[1.65] text-[#1F2937] sm:text-[17px]">
                    {activeSection.paragraphs.map((paragraph, i) => (
                      <p key={i}>{paragraph}</p>
                    ))}
                  </div>
                </div>

                {/* Optional Reference Table (e.g., Comparison Operators in WHERE) */}
                {activeSection.table && (
                  <div className="overflow-x-auto rounded-md border border-[#C9CFD6] bg-white">
                    <table className="w-full border-collapse text-left text-[15px] sm:text-[16px]">
                      <thead className="bg-[#EAEDF1]">
                        <tr>
                          {activeSection.table.headers.map((header) => (
                            <th
                              key={header}
                              className="border-b border-r border-[#C9CFD6] px-4 py-2.5 font-semibold text-[#111827] last:border-r-0"
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeSection.table.rows.map((row, rowIdx) => (
                          <tr
                            key={rowIdx}
                            className="odd:bg-white even:bg-[#F7F9FB]"
                          >
                            {row.map((cell, cellIdx) => (
                              <td
                                key={cellIdx}
                                className={`border-b border-r border-[#DDE2E8] px-4 py-2.5 last:border-r-0 ${
                                  cellIdx === 0
                                    ? 'font-mono font-semibold text-[#0052CC]'
                                    : 'text-[#1F2937]'
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Collapsible "Ver tip extra" (only optional callout) */}
                {activeSection.callout && (
                  <div className="overflow-hidden rounded-md border border-[#D1D6DC] bg-white">
                    <button
                      type="button"
                      aria-expanded={Boolean(
                        tipExpandedByStep[activeSection.id]
                      )}
                      onClick={() => toggleExtraTip(activeSection.id)}
                      className="flex w-full items-center justify-between gap-2 bg-[#F5F6F8] px-4 py-3 text-left text-[15px] font-semibold text-[#00556A] transition-colors hover:bg-[#EAECEF]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-[#D97706]" />
                        <span>Ver tip extra</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#4B5563] transition-transform duration-200 ${
                          tipExpandedByStep[activeSection.id]
                            ? 'rotate-180 text-[#00618A]'
                            : ''
                        }`}
                      />
                    </button>

                    {tipExpandedByStep[activeSection.id] && (
                      <div className="border-t border-[#D1D6DC] px-4 py-3.5 text-[15px] leading-relaxed text-[#1F2937]">
                        <div
                          className={`rounded-md border px-4 py-3 ${
                            activeSection.callout.tone === 'warning'
                              ? 'border-[#F59E0B]/50 bg-[#FFFBEB] text-[#78350F]'
                              : activeSection.callout.tone === 'emerald'
                                ? 'border-[#16A34A]/40 bg-[#F0FDF4] text-[#14532D]'
                                : 'border-[#00758F]/35 bg-[#F0F9FB] text-[#0C4A6E]'
                          }`}
                        >
                          <p className="font-semibold">
                            {activeSection.callout.title}
                          </p>
                          <p className="mt-1">{activeSection.callout.text}</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Read-only Visual Code Blocks (MySQL Workbench syntax highlighting, no copy/inject) */}
                <div className="space-y-4 pt-1">
                  {activeSection.examples.map((example, exIdx) => (
                    <div
                      key={`${activeSection.id}-${exIdx}`}
                      className="overflow-hidden rounded-md border border-[#C9CFD6] bg-white"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[#D1D6DC] bg-[#ECEFF3] px-4 py-2">
                        <span className="text-[14px] font-semibold text-[#1F2937]">
                          {example.label}
                        </span>
                        <span className="text-xs font-medium text-[#4B5563]">
                          Ejemplo SQL
                        </span>
                      </div>
                      <SqlCodeBlock sql={example.sql} />
                      {example.note && (
                        <p className="border-t border-[#E5E8EC] bg-[#F8F9FB] px-4 py-2.5 text-[14px] leading-relaxed text-[#4B5563]">
                          {example.note}
                        </p>
                      )}
                    </div>
                  ))}
                  <p className="pt-1 text-[14px] text-[#4B5563]">
                    Escribí los ejemplos con tus propias manos en el editor de la
                    derecha para fijar la sintaxis.
                  </p>
                </div>
              </div>
            ) : (
              /* FINAL STEP: Retos prácticos + Active Contextual Challenge Card */
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-medium text-[#4B5563]">
                      <span className="font-mono font-semibold text-[#15803D] tabular-nums">
                        {String(TOTAL_STEPS).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true" className="text-[#9CA3AF]">
                        ·
                      </span>
                      <span>Práctica guiada</span>
                    </div>
                    <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-[#111827] sm:text-[28px]">
                      Retos prácticos
                    </h1>
                    <p className="mt-2 text-[16px] leading-relaxed text-[#374151] sm:text-[17px]">
                      Escribí cada consulta desde cero en el editor derecho y
                      presioná Validar.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#15803D] tabular-nums">
                    <Trophy className="h-4 w-4" />
                    <span>
                      {passedChallengeIds.length}/{config.challenges.length}{' '}
                      completados
                    </span>
                  </div>
                </div>

                {/* Retos Selector List */}
                <div className="space-y-2.5">
                  {config.challenges.map((challenge) => {
                    const passed = passedChallengeIds.includes(challenge.id);
                    const isSelected = activeChallengeId === challenge.id;

                    return (
                      <button
                        key={challenge.id}
                        type="button"
                        onClick={() => handleSelectChallenge(challenge.id)}
                        className={`flex w-full items-center gap-3 rounded-md border px-4 py-3 text-left transition-colors ${
                          isSelected
                            ? passed
                              ? 'border-[#15803D] bg-[#ECFDF5]'
                              : 'border-[#00758F] bg-[#EBF5F8]'
                            : passed
                              ? 'border-[#16A34A]/40 bg-white hover:bg-[#F0FDF4]'
                              : 'border-[#C9CFD6] bg-white hover:border-[#00758F]'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                            passed
                              ? 'border-[#15803D] bg-[#15803D] text-white'
                              : isSelected
                                ? 'border-[#00758F] bg-[#00758F] text-white'
                                : 'border-[#9CA3AF] text-[#374151]'
                          }`}
                        >
                          {passed ? (
                            <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                          ) : (
                            <span className="font-mono text-xs font-bold tabular-nums">
                              {challenge.number}
                            </span>
                          )}
                        </span>
                        <span
                          className={`min-w-0 flex-1 truncate text-[15px] font-semibold sm:text-[16px] ${
                            passed ? 'text-[#14532D]' : 'text-[#111827]'
                          }`}
                        >
                          {challenge.title}
                        </span>
                        <span className="shrink-0 text-sm font-medium text-[#4B5563]">
                          {passed ? 'Aprobado' : isSelected ? 'Activo' : 'Abrir'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Contextual Active Challenge Card with Tiered Help */}
                <div className="space-y-4 rounded-md border border-[#C9CFD6] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#00618A]">
                      Objetivo · Reto {activeChallenge.number}
                    </span>
                    {isCurrentChallengePassed && (
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" />
                        Superado
                      </span>
                    )}
                  </div>
                  <p className="text-[16px] leading-relaxed text-[#1F2937]">
                    {activeChallenge.description}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        runQuery({
                          validateActiveChallenge: true,
                          targetTab: 'challenges',
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-md bg-[#15803D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Validar consulta</span>
                    </button>
                  </div>

                  {renderTieredHelp(activeChallenge)}
                </div>

                {/* Final Completion Card inside last step */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#C9CFD6] bg-white p-5">
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold text-[#111827]">
                      {lessonDone
                        ? config.completedTitle
                        : '¿Listo para terminar la lección?'}
                    </p>
                    <p className="mt-1 text-sm text-[#4B5563]">
                      {lessonDone
                        ? 'Podés volver al campus o seguir practicando en el editor.'
                        : 'Guardá tu progreso antes de pasar al próximo tema.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCompleteLesson}
                      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                        lessonDone
                          ? 'border border-[#15803D] bg-[#ECFDF5] text-[#14532D] hover:bg-[#DCFCE7]'
                          : 'bg-[#00758F] text-white hover:bg-[#005B70]'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {lessonDone
                          ? 'Lección completada'
                          : 'Marcar lección como completada'}
                      </span>
                    </button>
                    {config.nextLesson && (
                      <Link
                        to={config.nextLesson.to}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#00758F] bg-white px-4 py-2 text-sm font-semibold text-[#00618A] transition-colors hover:bg-[#EBF5F8] whitespace-nowrap"
                      >
                        <span>{config.nextLesson.label}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer Navigation: Anterior / Siguiente */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#D1D6DC] bg-[#F0F2F5] px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => goToStep(currentStep - 1)}
              disabled={currentStep === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C2C8D0] bg-white px-4 py-2 text-sm font-semibold text-[#1F2937] transition-colors hover:border-[#00758F] hover:text-[#00618A] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Anterior</span>
            </button>

            <span className="hidden text-sm font-medium text-[#4B5563] sm:inline">
              {config.stepShortLabels[currentStep]}
            </span>

            {currentStep < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={() => goToStep(currentStep + 1)}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#00758F] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#005B70] whitespace-nowrap"
              >
                <span>Siguiente</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCompleteLesson}
                className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  lessonDone
                    ? 'border border-[#15803D] bg-[#ECFDF5] text-[#14532D]'
                    : 'bg-[#15803D] text-white hover:bg-[#166534]'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{lessonDone ? 'Completada' : 'Finalizar'}</span>
              </button>
            )}
          </div>
        </section>

        {/* RIGHT PANEL: Authentic MySQL Workbench Workspace */}
        <section
          ref={simulatorRef}
          aria-label="Simulador SQL interactivo estilo MySQL Workbench"
          className="flex min-h-[600px] flex-col bg-[#F0F2F5] lg:min-h-0 lg:overflow-hidden"
        >
          {/* Workbench Query Tab Bar */}
          <div className="shrink-0 border-b border-[#C9CFD6] bg-[#E3E7EC] px-3 pt-2">
            <div className="flex items-end justify-between gap-2">
              <div className="flex items-end gap-1">
                <div className="inline-flex items-center gap-2 rounded-t-md border border-b-0 border-[#C9CFD6] bg-white px-4 py-2 text-sm font-semibold text-[#111827] whitespace-nowrap">
                  <Database className="h-4 w-4 text-[#00758F]" />
                  <span>Query 1</span>
                  <span className="font-normal text-[#6B7280]">·</span>
                  <span className="font-mono text-sm font-medium text-[#00618A]">
                    tienda_mysql
                  </span>
                </div>
              </div>
              <span className="hidden pb-2 text-xs font-medium text-[#4B5563] sm:inline whitespace-nowrap">
                MySQL Workbench Lab
              </span>
            </div>
          </div>

          {/* Workbench Action Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#D1D6DC] bg-[#F5F6F8] px-3 py-2 sm:px-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => runQuery()}
                title="Ejecutar consulta (Ctrl+Enter / Cmd+Enter)"
                className="inline-flex items-center gap-2 rounded-md border border-[#C9CFD6] bg-white px-3.5 py-2 text-sm font-semibold text-[#111827] transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB] whitespace-nowrap shrink-0"
              >
                <Zap className="h-4 w-4 fill-[#F59E0B] text-[#D97706]" />
                <span>Ejecutar</span>
              </button>

              <button
                type="button"
                onClick={handleResetEditor}
                title="Reiniciar editor al comentario inicial"
                className="inline-flex items-center gap-2 rounded-md border border-[#C9CFD6] bg-white px-3.5 py-2 text-sm font-medium text-[#374151] transition-colors hover:border-[#9CA3AF] hover:bg-[#ECEFF3] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4 text-[#4B5563]" />
                <span>Reiniciar</span>
              </button>

              <span
                aria-hidden="true"
                className="hidden h-5 w-px bg-[#C9CFD6] sm:inline-block"
              />
              <span className="hidden font-mono text-xs text-[#4B5563] sm:inline whitespace-nowrap">
                Ctrl+Enter / Cmd+Enter
              </span>
            </div>

            {result && (
              <span className="font-mono text-xs font-medium text-[#4B5563] tabular-nums whitespace-nowrap">
                {result.executionMs} ms
              </span>
            )}
          </div>

          {/* Crisp White SQL Code Editor with Syntax Highlighting Overlay & Line Numbers */}
          <div className="relative flex h-44 shrink-0 border-b border-[#C9CFD6] bg-white sm:h-48">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-12 shrink-0 overflow-hidden select-none border-r border-[#DDE2E8] bg-[#F3F4F6] py-3.5 pr-3 text-right font-mono text-[15px] leading-7 text-[#6B7280] tabular-nums sm:text-[16px]"
            >
              {Array.from({ length: Math.max(lineCount, 6) }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            <div className="relative min-w-0 flex-1 overflow-hidden bg-white">
              <pre
                ref={highlightPreRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre-wrap break-words px-4 py-3.5 font-mono text-[15px] leading-7 text-[#111827] sm:text-[16px]"
              >
                <HighlightedSql sql={highlightedEditorSql} />
              </pre>
              <textarea
                ref={textareaRef}
                value={sql}
                onChange={(e) => setSql(e.target.value)}
                onScroll={syncEditorScroll}
                onKeyDown={handleEditorKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                aria-label="Editor de consultas SQL"
                placeholder="-- Escribí tu consulta SQL acá"
                className="relative z-10 h-full w-full resize-none overflow-auto bg-transparent px-4 py-3.5 font-mono text-[15px] leading-7 text-transparent caret-[#111827] placeholder:text-[#9CA3AF] selection:bg-[#00758F]/20 selection:text-transparent focus:outline-none sm:text-[16px]"
              />
            </div>
          </div>

          {/* Lower Workbench Tabs: Result Grid | Esquema (tienda_mysql) | Retos (X/3) */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#C9CFD6] bg-[#E8ECF0] px-2 pt-1.5">
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('results')}
                className={`rounded-t-md border border-b-0 px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'results'
                    ? 'border-[#C9CFD6] bg-white text-[#111827]'
                    : 'border-transparent text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                }`}
              >
                Result Grid
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('schema')}
                className={`inline-flex items-center gap-1.5 rounded-t-md border border-b-0 px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'schema'
                    ? 'border-[#C9CFD6] bg-white text-[#111827]'
                    : 'border-transparent text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                }`}
              >
                <Table2 className="h-4 w-4 text-[#00758F]" />
                <span>Esquema (tienda_mysql)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('challenges')}
                className={`rounded-t-md border border-b-0 px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'challenges'
                    ? 'border-[#C9CFD6] bg-white text-[#111827]'
                    : 'border-transparent text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                }`}
              >
                Retos ({passedChallengeIds.length}/{config.challenges.length})
              </button>
            </div>

            {activeTab === 'results' &&
              result &&
              result.ok &&
              result.kind === 'rows' && (
                <span className="hidden pr-3 font-mono text-xs font-medium text-[#4B5563] tabular-nums sm:inline whitespace-nowrap">
                  {result.rows.length}{' '}
                  {result.rows.length === 1 ? 'fila' : 'filas'}
                </span>
              )}
          </div>

          {/* Active Lower Tab Body */}
          <div className="min-h-0 flex-1 overflow-auto bg-white">
            {activeTab === 'results' && (
              <>
                {!result ? (
                  <div className="flex h-full min-h-[220px] flex-col items-center justify-center bg-[#FAFBFC] p-6 text-center">
                    <Zap className="h-8 w-8 text-[#D97706]/70" />
                    <p className="mt-3 text-[16px] font-semibold text-[#1F2937]">
                      Todavía no ejecutaste ninguna consulta
                    </p>
                    <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-[#4B5563]">
                      Escribí tu consulta SQL en el editor y hacé clic en{' '}
                      <strong className="font-semibold text-[#111827]">
                        Ejecutar
                      </strong>{' '}
                      (o presioná <span className="font-mono">Ctrl+Enter</span>)
                      para ver el Result Grid.
                    </p>
                  </div>
                ) : !result.ok ? (
                  <div className="p-5">
                    <div className="flex items-start gap-3 rounded-md border border-[#DC2626]/40 bg-[#FEF2F2] p-4 text-[15px] text-[#7F1D1D]">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
                      <div className="min-w-0 space-y-1">
                        <p className="font-semibold">{result.error}</p>
                        {result.hint && (
                          <p className="text-[14px] text-[#991B1B]">
                            {result.hint}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : result.kind === 'info' ? (
                  <div className="p-5">
                    <div className="flex items-center gap-2.5 rounded-md border border-[#16A34A]/40 bg-[#F0FDF4] p-4 text-[15px] text-[#14532D]">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" />
                      <span className="font-medium">{result.message}</span>
                    </div>
                  </div>
                ) : result.rows.length === 0 ? (
                  <div className="flex h-full min-h-[180px] flex-col items-center justify-center bg-[#FAFBFC] p-6 text-center">
                    <p className="text-[16px] font-semibold text-[#1F2937]">
                      0 filas devueltas
                    </p>
                    <p className="mt-1.5 max-w-md text-[15px] text-[#4B5563]">
                      La consulta es válida, pero ninguna fila cumplió la
                      condición indicada en el WHERE.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-auto">
                    <table className="w-full border-collapse text-left text-[14px] sm:text-[15px]">
                      <thead className="sticky top-0 z-10 bg-[#EAEDF1]">
                        <tr>
                          <th
                            aria-label="Fila"
                            className="w-11 border-b border-r border-[#C9CFD6] bg-[#E3E7EC] px-2.5 py-2.5 text-center font-mono text-xs font-semibold text-[#4B5563]"
                          >
                            #
                          </th>
                          {result.columns.map((col, idx) => (
                            <th
                              key={`${col}-${idx}`}
                              className="whitespace-nowrap border-b border-r border-[#C9CFD6] px-4 py-2.5 font-mono text-[14px] font-semibold text-[#111827] last:border-r-0 sm:text-[15px]"
                            >
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.rows.map((row, rowIdx) => (
                          <tr
                            key={rowIdx}
                            className="odd:bg-white even:bg-[#F7F9FB] hover:bg-[#E6F4F7]"
                          >
                            <td className="border-b border-r border-[#DDE2E8] bg-[#F3F4F6] px-2.5 py-2 text-center font-mono text-xs text-[#6B7280] tabular-nums">
                              {rowIdx + 1}
                            </td>
                            {result.columns.map((col, colIdx) => {
                              const val = row[col];
                              const isNumeric = typeof val === 'number';
                              return (
                                <td
                                  key={`${rowIdx}-${colIdx}`}
                                  className={`whitespace-nowrap border-b border-r border-[#DDE2E8] px-4 py-2 font-mono last:border-r-0 ${
                                    val === null
                                      ? 'italic text-[#6B7280]'
                                      : isNumeric
                                        ? 'text-right text-[#9A3412] tabular-nums'
                                        : 'text-[#111827]'
                                  }`}
                                >
                                  {formatCellValue(val)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {activeTab === 'schema' && (
              <div className="grid min-h-full grid-cols-1 divide-y divide-[#D1D6DC] md:grid-cols-[210px_minmax(0,1fr)] md:divide-x md:divide-y-0">
                {/* Workbench Navigator -> Schemas Tree */}
                <div className="bg-[#F5F6F8] p-3">
                  <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-[#4B5563]">
                    Schemas
                  </p>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 px-1.5 py-1 text-[14px] font-semibold text-[#111827]">
                      <Database className="h-4 w-4 text-[#00758F]" />
                      <span className="font-mono">tienda_mysql</span>
                    </div>
                    <div className="ml-3 space-y-1 border-l border-[#C9CFD6] pl-2.5">
                      <div className="flex items-center gap-1.5 px-1.5 py-1 text-sm font-medium text-[#4B5563]">
                        <FolderOpen className="h-3.5 w-3.5 text-[#D97706]" />
                        <span>Tables</span>
                      </div>
                      {TIENDA_SCHEMA.map((table) => {
                        const selected = selectedSchemaTable === table.name;
                        return (
                          <button
                            key={table.name}
                            type="button"
                            onClick={() => setSelectedSchemaTable(table.name)}
                            className={`flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left font-mono text-[14px] transition-colors ${
                              selected
                                ? 'bg-[#00758F] font-semibold text-white'
                                : 'text-[#1F2937] hover:bg-[#E2E6EB]'
                            }`}
                          >
                            <Table2
                              className={`h-3.5 w-3.5 shrink-0 ${
                                selected ? 'text-white' : 'text-[#00758F]'
                              }`}
                            />
                            <span className="truncate">{table.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Table Columns Grid */}
                <div className="min-w-0 bg-white p-4">
                  <div className="mb-3">
                    <h3 className="font-mono text-[17px] font-bold text-[#111827]">
                      {activeSchema.name}
                    </h3>
                    <p className="mt-1 text-[15px] text-[#4B5563]">
                      {activeSchema.description}
                    </p>
                  </div>

                  <div className="overflow-x-auto border border-[#C9CFD6]">
                    <table className="w-full border-collapse text-left text-[14px] sm:text-[15px]">
                      <thead className="bg-[#EAEDF1]">
                        <tr>
                          <th className="border-b border-r border-[#C9CFD6] px-3.5 py-2.5 font-semibold text-[#111827]">
                            Columna
                          </th>
                          <th className="border-b border-r border-[#C9CFD6] px-3.5 py-2.5 font-semibold text-[#111827]">
                            Tipo
                          </th>
                          <th className="border-b border-[#C9CFD6] px-3.5 py-2.5 font-semibold text-[#111827]">
                            Detalle
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeSchema.columns.map((col) => (
                          <tr
                            key={col.name}
                            className="odd:bg-white even:bg-[#F8FAFC]"
                          >
                            <td className="whitespace-nowrap border-b border-r border-[#DDE2E8] px-3.5 py-2.5 font-mono font-semibold text-[#111827]">
                              <span className="inline-flex items-center gap-2">
                                {col.key === 'PK' && (
                                  <KeyRound
                                    className="h-3.5 w-3.5 shrink-0 text-[#D97706]"
                                    aria-label="Primary Key"
                                  />
                                )}
                                {col.key === 'FK' && (
                                  <Link2
                                    className="h-3.5 w-3.5 shrink-0 text-[#00758F]"
                                    aria-label="Foreign Key"
                                  />
                                )}
                                <span>{col.name}</span>
                                {col.key && (
                                  <span className="font-sans text-xs font-medium text-[#4B5563]">
                                    {col.key}
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="whitespace-nowrap border-b border-r border-[#DDE2E8] px-3.5 py-2.5 font-mono text-[14px] text-[#00618A]">
                              {col.type}
                            </td>
                            <td className="border-b border-[#DDE2E8] px-3.5 py-2.5 text-[#374151]">
                              {col.description}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'challenges' && (
              <div className="space-y-4 bg-[#F7F8FA] p-5">
                {/* Compact Challenge Switcher */}
                <div className="flex flex-wrap gap-2">
                  {config.challenges.map((ch) => {
                    const passed = passedChallengeIds.includes(ch.id);
                    const active = ch.id === activeChallenge.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => handleSelectChallenge(ch.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? passed
                              ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                              : 'border-[#00758F] bg-[#00758F] text-white'
                            : passed
                              ? 'border-[#16A34A]/50 bg-[#ECFDF5] text-[#166534]'
                              : 'border-[#C9CFD6] bg-white text-[#374151] hover:border-[#00758F]'
                        }`}
                      >
                        {passed && <Check className="h-4 w-4" />}
                        <span>Reto {ch.number}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Challenge Validation Card */}
                <div className="space-y-4 rounded-md border border-[#C9CFD6] bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-[18px] font-bold text-[#111827]">
                      {activeChallenge.title}
                    </h3>
                    {isCurrentChallengePassed && (
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" />
                        Superado
                      </span>
                    )}
                  </div>
                  <p className="text-[16px] leading-relaxed text-[#374151]">
                    {activeChallenge.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        runQuery({ validateActiveChallenge: true })
                      }
                      className="inline-flex items-center gap-2 rounded-md bg-[#15803D] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Validar consulta</span>
                    </button>
                  </div>

                  {renderTieredHelp(activeChallenge)}

                  {currentFeedback && (
                    <div
                      role="status"
                      className={`space-y-3 rounded-md border px-4 py-3.5 text-[15px] leading-relaxed ${
                        currentFeedback.passed
                          ? 'border-[#16A34A]/50 bg-[#F0FDF4] text-[#14532D]'
                          : 'border-[#DC2626]/40 bg-[#FEF2F2] text-[#7F1D1D]'
                      }`}
                    >
                      <p className="font-semibold">
                        {currentFeedback.feedback}
                      </p>

                      {currentFeedback.checks.length > 0 && (
                        <ul className="space-y-2 border-t border-current/15 pt-2.5">
                          {currentFeedback.checks.map((check) => (
                            <li
                              key={check.label}
                              className="flex items-center gap-2.5 text-[14px] sm:text-[15px]"
                            >
                              {check.ok ? (
                                <Check
                                  className="h-4 w-4 shrink-0 text-[#15803D]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <X
                                  className="h-4 w-4 shrink-0 text-[#DC2626]"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className={
                                  check.ok
                                    ? 'text-[#14532D]'
                                    : 'text-[#7F1D1D]'
                                }
                              >
                                {check.label}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {!currentFeedback.passed && currentFeedback.hintLevel && (
                        <p className="border-t border-current/15 pt-2.5 text-[14px]">
                          {currentFeedback.hintLevel === 1 &&
                            'Sugerencia: abrí "Pista conceptual" si necesitás orientarte.'}
                          {currentFeedback.hintLevel === 2 &&
                            'Sugerencia: estás muy cerca; probá abrir "Mostrar estructura" para revisar el formato.'}
                          {currentFeedback.hintLevel === 3 &&
                            ((failedAttempts[activeChallenge.id] ?? 0) >=
                            REQUIRED_FAILED_ATTEMPTS_FOR_SOLUTION
                              ? 'Sugerencia: ya podés abrir "Ver solución" si querés comparar tu consulta.'
                              : 'Sugerencia: revisá "Mostrar estructura" y probá una vez más.')}
                        </p>
                      )}

                      {result && result.ok && result.kind === 'rows' && (
                        <button
                          type="button"
                          onClick={() => setActiveTab('results')}
                          className="inline-flex items-center gap-1 font-mono text-[14px] font-semibold underline underline-offset-2 hover:opacity-80"
                        >
                          Ver Result Grid ({result.rows.length} filas) →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Authentic Action Output Bar (only shown when a query has actually been executed) */}
          {result && (
            <div
              className={`flex shrink-0 items-center justify-between gap-3 border-t border-[#C9CFD6] px-4 py-2 text-[13px] sm:text-[14px] ${
                result.ok
                  ? 'bg-[#F0F7F4] text-[#14532D]'
                  : 'bg-[#FEF2F2] text-[#7F1D1D]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                {result.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" />
                )}
                <span className="truncate font-medium">
                  {result.ok
                    ? result.kind === 'rows'
                      ? `${result.rows.length} ${result.rows.length === 1 ? 'fila devuelta' : 'filas devueltas'}${result.message ? ` · ${result.message}` : ''}`
                      : result.message
                    : result.error}
                </span>
              </div>
              <span className="shrink-0 font-mono text-xs tabular-nums opacity-85">
                {result.executionMs} ms
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
