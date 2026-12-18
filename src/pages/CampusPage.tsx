import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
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
  type LessonItem,
} from '../lib/lessons';
import { CheckoutModal } from '../components/CheckoutModal';

function getProgressKey(email: string): string {
  return `doctadatabi_completed_lessons_${email.trim().toLowerCase()}`;
}

function readCompletedIds(email: string): string[] {
  try {
    const raw = localStorage.getItem(getProgressKey(email));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function CampusPage() {
  const navigate = useNavigate();

  const [checkingAccess, setCheckingAccess] = useState(true);
  const [userEmail, setUserEmail] = useState<string>('');
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const loadCampusData = useCallback(async (email: string) => {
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
      const lessonsResult = await fetchLessons();
      setLessons(lessonsResult.lessons);
      setLessonsError(lessonsResult.error);
      if (lessonsResult.lessons.length > 0) {
        setActiveLessonId((prev) =>
          prev && lessonsResult.lessons.some((l) => l.id === prev)
            ? prev
            : lessonsResult.lessons[0].id
        );
      }
      setCompletedIds(readCompletedIds(email));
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

      const email = data.session.user.email;
      setUserEmail(email);
      await loadCampusData(email);
    }

    void init();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate, loadCampusData]);

  const activeIndex = useMemo(
    () => lessons.findIndex((l) => l.id === activeLessonId),
    [lessons, activeLessonId]
  );

  const activeLesson = activeIndex >= 0 ? lessons[activeIndex] : null;
  const previousLesson = activeIndex > 0 ? lessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < lessons.length - 1
      ? lessons[activeIndex + 1]
      : null;

  const completedCount = useMemo(
    () => lessons.filter((l) => completedIds.includes(l.id)).length,
    [lessons, completedIds]
  );

  const progressPercent = useMemo(() => {
    if (lessons.length === 0) return 0;
    return Math.round((completedCount / lessons.length) * 100);
  }, [completedCount, lessons.length]);

  function toggleCompleted(lessonId: string) {
    setCompletedIds((prev) => {
      const exists = prev.includes(lessonId);
      const next = exists
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId];
      try {
        localStorage.setItem(getProgressKey(userEmail), JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    navigate('/', { replace: true });
  }

  function selectLesson(id: string) {
    setActiveLessonId(id);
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
                aria-label={sidebarOpen ? 'Cerrar lista de clases' : 'Abrir lista de clases'}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white lg:hidden"
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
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
                onClick={() => void loadCampusData(userEmail)}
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
              onClick={() => void loadCampusData(userEmail)}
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
              className="flex-1 overflow-y-auto divide-y divide-slate-800/60"
            >
              {lessons.map((lesson) => {
                const isActive = lesson.id === activeLesson?.id;
                const isDone = completedIds.includes(lesson.id);

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => selectLesson(lesson.id)}
                    className={`flex w-full items-start gap-3.5 px-5 py-4 text-left transition-colors ${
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
                          {lesson.moduleNumber}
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
                          Módulo {String(lesson.moduleNumber).padStart(2, '0')}
                        </span>
                        {lesson.duration && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{lesson.duration}</span>
                          </>
                        )}
                        {lesson.isFree && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400">Gratis</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Video Stage */}
          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            {activeLesson ? (
              <div className="mx-auto max-w-4xl">
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-black shadow-xl">
                  <div className="relative aspect-video w-full">
                    {activeLesson.youtubeId ? (
                      <iframe
                        key={activeLesson.youtubeId}
                        className="h-full w-full"
                        src={`https://www.youtube.com/embed/${activeLesson.youtubeId}?rel=0&modestbranding=1`}
                        title={activeLesson.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center bg-[#111827] px-6 text-center text-slate-400">
                        <p className="text-base font-medium text-slate-200">
                          Esta clase todavía no tiene video asignado
                        </p>
                        <p className="mt-1 text-sm">
                          Cuando el video esté cargado en YouTube aparecerá automáticamente acá.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono text-indigo-400 tabular-nums">
                        Módulo {String(activeLesson.moduleNumber).padStart(2, '0')}
                      </span>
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
                    onClick={() => toggleCompleted(activeLesson.id)}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                      completedIds.includes(activeLesson.id)
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-indigo-600 text-white hover:bg-indigo-500'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {completedIds.includes(activeLesson.id)
                        ? 'Clase completada'
                        : 'Marcar como completada'}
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
                      <span className="truncate max-w-[220px]">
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
                      <span className="truncate max-w-[220px]">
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
