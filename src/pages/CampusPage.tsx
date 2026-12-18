import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  LogOut,
  Menu,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  checkActiveEnrollment,
  fetchLessons,
  fetchUserLessonProgress,
  persistLessonProgress,
  type LessonItem,
} from '../lib/lessons';
import { CheckoutModal } from '../components/CheckoutModal';
import { YouTubePlayer } from '../components/YouTubePlayer';

export function CampusPage() {
  const navigate = useNavigate();

  const [checkingAccess, setCheckingAccess] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const completedIdsRef = useRef<string[]>([]);
  const [savingLessonId, setSavingLessonId] = useState<string | null>(null);
  const [progressNotice, setProgressNotice] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(
    () => new Set()
  );
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    completedIdsRef.current = completedIds;
  }, [completedIds]);

  const loadCampusData = useCallback(async (uid: string, email: string) => {
    setCheckingAccess(true);
    setAccessError(null);
    setLessonsError(null);

    const enrollmentResult = await checkActiveEnrollment(email);
    if (enrollmentResult.error) {
      setAccessError(enrollmentResult.error);
      setIsEnrolled(false);
      setCheckingAccess(false);
      return;
    }

    setIsEnrolled(enrollmentResult.active);

    if (enrollmentResult.active) {
      const [lessonsResult, progressResult] = await Promise.all([
        fetchLessons(),
        fetchUserLessonProgress(uid, email),
      ]);

      setLessons(lessonsResult.lessons);
      setLessonsError(lessonsResult.error);
      setCompletedIds(progressResult.completedIds);

      if (lessonsResult.lessons.length > 0) {
        setActiveLessonId((prev) =>
          prev && lessonsResult.lessons.some((l) => l.id === prev)
            ? prev
            : lessonsResult.lessons[0].id
        );
      }
    }

    setCheckingAccess(false);
  }, []);

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        navigate('/login', { replace: true });
      }
    });

    async function init() {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;

      if (error || !data.session?.user?.email) {
        navigate('/login', { replace: true });
        return;
      }

      const uid = data.session.user.id;
      const email = data.session.user.email;
      setUserId(uid);
      setUserEmail(email);
      await loadCampusData(uid, email);
    }

    void init();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate, loadCampusData]);

  // Group lessons by module_number and explicitly sort each module numerically by lesson_order
  const moduleGroups = useMemo(() => {
    const groupsMap = new Map<number, LessonItem[]>();
    for (const lesson of lessons) {
      const list = groupsMap.get(lesson.moduleNumber) ?? [];
      list.push(lesson);
      groupsMap.set(lesson.moduleNumber, list);
    }

    return Array.from(groupsMap.entries())
      .sort(([modA], [modB]) => Number(modA) - Number(modB))
      .map(([moduleNumber, items]) => {
        const sortedItems = [...items].sort((a, b) => {
          const orderDiff = Number(a.lessonOrder) - Number(b.lessonOrder);
          if (orderDiff !== 0) return orderDiff;
          return a.id.localeCompare(b.id, undefined, { numeric: true });
        });
        const doneCount = sortedItems.filter((l) =>
          completedIds.includes(l.id)
        ).length;
        return {
          moduleNumber,
          lessons: sortedItems,
          total: sortedItems.length,
          done: doneCount,
        };
      });
  }, [lessons, completedIds]);

  const orderedLessons = useMemo(
    () => moduleGroups.flatMap((group) => group.lessons),
    [moduleGroups]
  );

  const activeIndex = useMemo(
    () => orderedLessons.findIndex((l) => l.id === activeLessonId),
    [orderedLessons, activeLessonId]
  );

  const activeLesson = activeIndex >= 0 ? orderedLessons[activeIndex] : null;
  const previousLesson = activeIndex > 0 ? orderedLessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < orderedLessons.length - 1
      ? orderedLessons[activeIndex + 1]
      : null;

  const completedCount = useMemo(
    () => orderedLessons.filter((l) => completedIds.includes(l.id)).length,
    [orderedLessons, completedIds]
  );

  const progressPercent = useMemo(() => {
    if (orderedLessons.length === 0) return 0;
    return Math.round((completedCount / orderedLessons.length) * 100);
  }, [completedCount, orderedLessons.length]);

  const activeModuleStat = activeLesson
    ? moduleGroups.find((g) => g.moduleNumber === activeLesson.moduleNumber) ?? null
    : null;

  // Keep the module containing the active lesson expanded automatically
  useEffect(() => {
    if (!activeLesson) return;
    setExpandedModules((prev) => {
      if (prev.has(activeLesson.moduleNumber)) return prev;
      const next = new Set(prev);
      next.add(activeLesson.moduleNumber);
      return next;
    });
  }, [activeLesson?.moduleNumber]);

  const toggleModuleAccordion = useCallback((moduleNumber: number) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleNumber)) {
        next.delete(moduleNumber);
      } else {
        next.add(moduleNumber);
      }
      return next;
    });
  }, []);

  const setLessonCompleted = useCallback(
    async (
      lessonId: string,
      completed: boolean,
      reason: 'auto' | 'manual'
    ) => {
      const current = completedIdsRef.current;
      const alreadyDone = current.includes(lessonId);
      if (completed && alreadyDone && reason === 'auto') return;

      const nextIds = completed
        ? alreadyDone
          ? current
          : [...current, lessonId]
        : current.filter((id) => id !== lessonId);

      completedIdsRef.current = nextIds;
      setCompletedIds(nextIds);
      setSavingLessonId(lessonId);

      const result = await persistLessonProgress({
        userId,
        email: userEmail,
        lessonId,
        completed,
        nextCompletedIds: nextIds,
      });

      setSavingLessonId(null);

      if (result.error) {
        setProgressNotice({ type: 'warning', text: result.error });
        return;
      }

      if (completed && reason === 'auto') {
        setProgressNotice({
          type: 'success',
          text: 'Clase completada automáticamente al finalizar el video.',
        });
      } else {
        setProgressNotice(null);
      }
    },
    [userId, userEmail]
  );

  const handleVideoEnded = useCallback(
    (lessonId: string) => {
      void setLessonCompleted(lessonId, true, 'auto');
    },
    [setLessonCompleted]
  );

  const handleToggleCompleted = useCallback(
    (lessonId: string) => {
      const isCurrentlyDone = completedIdsRef.current.includes(lessonId);
      void setLessonCompleted(lessonId, !isCurrentlyDone, 'manual');
    },
    [setLessonCompleted]
  );

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    navigate('/', { replace: true });
  }

  function selectLesson(id: string) {
    setActiveLessonId(id);
    setProgressNotice(null);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (checkingAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B1120] text-slate-300">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          <span>Cargando tu campus...</span>
        </div>
      </div>
    );
  }

  const isActiveLessonDone = activeLesson
    ? completedIds.includes(activeLesson.id)
    : false;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1120] text-slate-100">
      {/* Campus Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B1120]/95 backdrop-blur-md">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {isEnrolled && (
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={
                  sidebarOpen ? 'Cerrar lista de clases' : 'Abrir lista de clases'
                }
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white lg:hidden"
              >
                {sidebarOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            )}
            <Link
              to="/"
              className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            >
              DoctaDataBI
            </Link>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {isEnrolled && lessons.length > 0 && (
              <div className="hidden items-center gap-3 text-xs text-slate-400 sm:flex">
                <span className="tabular-nums">
                  {completedCount} de {lessons.length} completadas
                </span>
                <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                  {progressPercent}%
                </span>
              </div>
            )}
            <span className="hidden max-w-[200px] truncate text-xs text-slate-400 md:inline">
              {userEmail}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white disabled:opacity-60 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Non-enrolled or Error state */}
      {!isEnrolled ? (
        <main className="flex flex-1 items-center justify-center px-5 py-14 sm:px-6">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111827] p-7 sm:p-9">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              {accessError ? (
                <AlertCircle className="h-5 w-5" />
              ) : (
                <Clock className="h-5 w-5" />
              )}
            </div>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-white">
              {accessError
                ? 'No pudimos verificar tu acceso'
                : 'Tu compra todavía se está procesando'}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {accessError
                ? accessError
                : `No encontramos una inscripción activa para ${userEmail}. Si ya pagaste en Mercado Pago, aguardá un minuto y volvé a verificar.`}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => void loadCampusData(userId, userEmail)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-5 py-3 text-sm font-medium text-slate-100 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Volver a verificar</span>
              </button>
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
              >
                Comprar acceso ($15.000 ARS)
              </button>
            </div>

            <p className="mt-5 text-xs text-slate-400">
              ¿Compraste con otro correo electrónico? Cerrá sesión e ingresá con el email que usaste en Mercado Pago.
            </p>
          </div>
        </main>
      ) : lessonsError ? (
        <main className="flex flex-1 items-center justify-center px-5 py-14 sm:px-6">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111827] p-7">
            <AlertCircle className="h-6 w-6 text-amber-400" />
            <h1 className="mt-4 text-xl font-bold text-white">
              Error al cargar las clases
            </h1>
            <p className="mt-2 text-sm text-slate-400">{lessonsError}</p>
            <button
              type="button"
              onClick={() => void loadCampusData(userId, userEmail)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reintentar</span>
            </button>
          </div>
        </main>
      ) : (
        /* Enrolled Campus Two-Column Workspace */
        <div className="relative flex flex-1">
          {/* Mobile backdrop */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-30 bg-black/70 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside
            className={`fixed inset-y-0 left-0 z-40 flex w-80 max-w-[85vw] flex-col border-r border-slate-800/80 bg-[#0D1424] transition-transform duration-200 lg:static lg:z-auto lg:w-[340px] lg:translate-x-0 ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="border-b border-slate-800/80 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Módulos del curso
                </h2>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Cerrar menú lateral"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                <span className="tabular-nums">
                  {completedCount} de {lessons.length} clases vistas
                </span>
                <span className="font-mono font-medium text-emerald-400 tabular-nums">
                  {progressPercent}%
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <nav
              aria-label="Lista de módulos"
              className="flex-1 overflow-y-auto"
            >
              {moduleGroups.map((group) => {
                const isExpanded = expandedModules.has(group.moduleNumber);
                const isModuleComplete =
                  group.total > 0 && group.done === group.total;
                const panelId = `campus-module-panel-${group.moduleNumber}`;

                return (
                  <div
                    key={group.moduleNumber}
                    className="border-b border-slate-800/80 last:border-b-0"
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() => toggleModuleAccordion(group.moduleNumber)}
                      className="flex w-full items-center justify-between gap-3 bg-[#111827]/70 px-5 py-3.5 text-left transition-colors hover:bg-[#151f32]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-indigo-400' : ''
                          }`}
                        />
                        <span className="truncate text-sm font-semibold tracking-tight text-slate-100">
                          Módulo {String(group.moduleNumber).padStart(2, '0')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs shrink-0">
                        <span className="text-slate-500 tabular-nums">
                          {group.total} {group.total === 1 ? 'clase' : 'clases'}
                        </span>
                        <span aria-hidden="true" className="text-slate-700">
                          ·
                        </span>
                        <span
                          className={`font-mono font-medium tabular-nums ${
                            isModuleComplete
                              ? 'text-emerald-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {group.done}/{group.total}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div
                        id={panelId}
                        className="divide-y divide-slate-800/50 border-t border-slate-800/50"
                      >
                        {group.lessons.map((lesson) => {
                          const isActive = lesson.id === activeLesson?.id;
                          const isDone = completedIds.includes(lesson.id);

                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() => selectLesson(lesson.id)}
                              className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors ${
                                isActive
                                  ? 'bg-indigo-500/12 text-white'
                                  : 'text-slate-300 hover:bg-slate-800/40'
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                                  isDone
                                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                    : isActive
                                      ? 'border-indigo-400 bg-indigo-500/20 text-indigo-300'
                                      : 'border-slate-700 text-slate-400'
                                }`}
                              >
                                {isDone ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : isActive ? (
                                  <Play className="h-3 w-3 fill-current" />
                                ) : (
                                  <span className="font-mono text-[11px] tabular-nums">
                                    {lesson.lessonOrder}
                                  </span>
                                )}
                              </span>

                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-sm font-medium leading-snug ${
                                    isActive ? 'text-white' : 'text-slate-200'
                                  }`}
                                >
                                  {lesson.title}
                                </p>
                                <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                                  <span className="font-mono tabular-nums">
                                    Clase {lesson.lessonOrder}
                                  </span>
                                  {lesson.duration && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="tabular-nums">
                                        {lesson.duration}
                                      </span>
                                    </>
                                  )}
                                  {lesson.isFree && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-emerald-400">
                                        Gratis
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </aside>

          {/* Main Video Stage */}
          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            {activeLesson ? (
              <div className="mx-auto max-w-4xl">
                <YouTubePlayer
                  videoIdOrUrl={activeLesson.youtubeId}
                  title={activeLesson.title}
                  isCompleted={isActiveLessonDone}
                  onEnded={() => handleVideoEnded(activeLesson.id)}
                  onManualMarkCompleted={() =>
                    void setLessonCompleted(activeLesson.id, true, 'manual')
                  }
                />

                {progressNotice && (
                  <div
                    role="status"
                    className={`mt-4 flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-sm ${
                      progressNotice.type === 'success'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-100'
                    }`}
                  >
                    {progressNotice.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                    )}
                    <span>{progressNotice.text}</span>
                  </div>
                )}

                <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono text-indigo-400 tabular-nums">
                        Módulo {String(activeLesson.moduleNumber).padStart(2, '0')}
                      </span>
                      {activeModuleStat && activeModuleStat.total > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {activeModuleStat.done}/{activeModuleStat.total} vistas en este módulo
                          </span>
                        </>
                      )}
                      {activeLesson.duration && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{activeLesson.duration}</span>
                        </>
                      )}
                      {activeLesson.isFree && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">Abierta</span>
                        </>
                      )}
                    </div>
                    <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                      {activeLesson.title}
                    </h1>
                  </div>

                  <button
                    type="button"
                    disabled={savingLessonId === activeLesson.id}
                    onClick={() => handleToggleCompleted(activeLesson.id)}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-70 whitespace-nowrap ${
                      isActiveLessonDone
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-indigo-600 text-white hover:bg-indigo-500'
                    }`}
                  >
                    {savingLessonId === activeLesson.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    <span>
                      {isActiveLessonDone
                        ? 'Vista · Completada'
                        : 'Marcar como vista'}
                    </span>
                  </button>
                </div>

                {activeLesson.description && (
                  <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300">
                    {activeLesson.description}
                  </p>
                )}

                <div className="mt-8 flex flex-col gap-3 border-t border-slate-800/90 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  {previousLesson ? (
                    <button
                      type="button"
                      onClick={() => selectLesson(previousLesson.id)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#111827] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4 shrink-0" />
                      <span className="max-w-[220px] truncate">
                        Anterior: {previousLesson.title}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}

                  {nextLesson && (
                    <button
                      type="button"
                      onClick={() => selectLesson(nextLesson.id)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-indigo-500/70 hover:bg-indigo-500/10"
                    >
                      <span className="max-w-[220px] truncate">
                        Siguiente: {nextLesson.title}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-xl border border-slate-800 bg-[#111827] text-center">
                <p className="text-sm text-slate-400">
                  Todavía no hay módulos cargados en el campus.
                </p>
              </div>
            )}
          </main>
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        initialEmail={userEmail}
        onClose={() => setCheckoutOpen(false)}
      />
    </div>
  );
}
