import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  Menu,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { fetchLessons, type LessonItem } from '../lib/lessons';
import { CheckoutModal } from '../components/CheckoutModal';
import { VideoModal } from '../components/VideoModal';

const HERO_IMAGE_SRC = '/src/assets/images/hero_sql_workspace_1797614637183.jpg';

type SyllabusFilter = 'all' | 'free' | 'premium';

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentStatus = searchParams.get('pago');

  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(true);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [filter, setFilter] = useState<SyllabusFilter>('all');

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<LessonItem | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const loadSyllabus = useCallback(async () => {
    setLoadingLessons(true);
    setLessonsError(null);
    const result = await fetchLessons();
    setLessons(result.lessons);
    setLessonsError(result.error);
    setLoadingLessons(false);
  }, []);

  useEffect(() => {
    void loadSyllabus();
  }, [loadSyllabus]);

  const filteredLessons = useMemo(() => {
    if (filter === 'free') return lessons.filter((l) => l.isFree);
    if (filter === 'premium') return lessons.filter((l) => !l.isFree);
    return lessons;
  }, [lessons, filter]);

  const freeCount = useMemo(() => lessons.filter((l) => l.isFree).length, [lessons]);
  const premiumCount = useMemo(
    () => lessons.filter((l) => !l.isFree).length,
    [lessons]
  );

  function dismissPaymentBanner() {
    const next = new URLSearchParams(searchParams);
    next.delete('pago');
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      {/* Top Navigation Bar: strict 3-zone layout */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B1120]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            DoctaDataBI
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#temario"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Temario
            </a>
            <a
              href="#como-funciona"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Cómo funciona
            </a>
            <a
              href="#precio"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Precio
            </a>
            <Link
              to="/login"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Ingresar
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 whitespace-nowrap shrink-0"
            >
              Comprar ahora
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-800 bg-[#0B1120] px-5 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-slate-200">
              <a
                href="#temario"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-white"
              >
                Temario
              </a>
              <a
                href="#como-funciona"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-white"
              >
                Cómo funciona
              </a>
              <a
                href="#precio"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-white"
              >
                Precio
              </a>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-white"
              >
                Ya soy alumno / Ingresar
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCheckoutOpen(true);
                }}
                className="mt-2 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
              >
                Comprar ahora
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mercado Pago return status banner */}
      {paymentStatus === 'error' && (
        <div className="border-b border-rose-500/30 bg-rose-950/50">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 text-sm text-rose-100 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <p>
                No se pudo completar el pago en Mercado Pago. No se realizó ningún cargo: podés volver a intentarlo cuando quieras.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissPaymentBanner}
              aria-label="Ocultar aviso"
              className="shrink-0 rounded p-1 text-rose-200 hover:bg-rose-900/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paymentStatus === 'pendiente' && (
        <div className="border-b border-amber-500/30 bg-amber-950/40">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 text-sm text-amber-100 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p>
                Tu pago quedó pendiente de acreditación. Apenas Mercado Pago lo confirme, vas a recibir un email para activar tu acceso al campus.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissPaymentBanner}
              aria-label="Ocultar aviso"
              className="shrink-0 rounded p-1 text-amber-200 hover:bg-amber-900/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paymentStatus === 'ok' && (
        <div className="border-b border-emerald-500/30 bg-emerald-950/40">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3 text-sm text-emerald-100 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <p>
                ¡Pago acreditado! Revisá tu email para activar tu cuenta y acceder a todos los módulos.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/login?pago=ok"
                className="font-semibold text-emerald-300 underline underline-offset-4 hover:text-emerald-200 whitespace-nowrap"
              >
                Ir a ingresar
              </Link>
              <button
                type="button"
                onClick={dismissPaymentBanner}
                aria-label="Ocultar aviso"
                className="shrink-0 rounded p-1 text-emerald-200 hover:bg-emerald-900/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-20 lg:pt-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-emerald-400">
                Curso práctico de bases de datos · 100% online
              </p>
              <h1 className="mt-4 text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-white">
                Aprendé SQL desde cero y dominá bases de datos en 10 módulos
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Desde tus primeras consultas con SELECT hasta JOINs, subconsultas y análisis de datos reales. Probá los primeros 3 módulos gratis antes de decidir.
              </p>

              <div className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
                  $15.000 ARS
                </span>
                <span className="text-sm text-slate-400">
                  Valor único · Acceso de por vida
                </span>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
                >
                  <span>Comprar ahora</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-transparent px-6 py-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap"
                >
                  Ya soy alumno / Ingresar
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] overflow-hidden rounded-xl border border-slate-800 bg-[#111827] sm:min-h-[340px]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE_SRC}
                    alt="Espacio de trabajo con esquema relacional de bases de datos SQL"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#111827] to-[#1E1B4B]" />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/45 to-transparent" />

                <div className="absolute inset-x-4 bottom-4 rounded-lg border border-slate-700/70 bg-[#0B1120]/90 p-4 backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-5">
                  <div className="mb-2.5 flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono text-indigo-300">consulta_ventas.sql</span>
                    <span>PostgreSQL · MySQL · SQL Server</span>
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-200 sm:text-[13px]">
                    <code>
                      <span className="text-indigo-400">SELECT</span> c.provincia,{' '}
                      <span className="text-emerald-400">COUNT</span>(p.id){' '}
                      <span className="text-indigo-400">AS</span> pedidos,{'\n'}
                      {'       '}
                      <span className="text-emerald-400">SUM</span>(p.total){' '}
                      <span className="text-indigo-400">AS</span> facturacion{'\n'}
                      <span className="text-indigo-400">FROM</span> clientes c{'\n'}
                      <span className="text-indigo-400">INNER JOIN</span> pedidos p{' '}
                      <span className="text-indigo-400">ON</span> p.cliente_id = c.id{'\n'}
                      <span className="text-indigo-400">GROUP BY</span> c.provincia{'\n'}
                      <span className="text-indigo-400">ORDER BY</span> facturacion{' '}
                      <span className="text-indigo-400">DESC</span>;
                    </code>
                  </pre>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column key course facts strip below hero split */}
          <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 border-y border-slate-800/90 py-6 md:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">10</p>
              <p className="mt-1 text-sm text-slate-400">Módulos progresivos</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-emerald-400 tabular-nums">3</p>
              <p className="mt-1 text-sm text-slate-400">Primeras clases gratis</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums">$15.000</p>
              <p className="mt-1 text-sm text-slate-400">Pago único en ARS</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white">Sin vencimiento</p>
              <p className="mt-1 text-sm text-slate-400">Acceso de por vida</p>
            </div>
          </div>
        </section>

        {/* Syllabus / Modules Section */}
        <section id="temario" className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Temario del curso
              </h2>
              <p className="mt-2.5 text-base text-slate-400">
                Los módulos 1 al 3 son abiertos y los podés ver ahora mismo sin registrarte. Los módulos 4 al 10 se desbloquean en el campus con tu inscripción.
              </p>
            </div>

            {lessons.length > 0 && (
              <div
                className="inline-flex w-fit items-center gap-1 rounded-lg border border-slate-800 bg-[#111827] p-1"
                role="tablist"
                aria-label="Filtrar módulos"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  onClick={() => setFilter('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === 'all'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Todos ({lessons.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'free'}
                  onClick={() => setFilter('free')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === 'free'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Gratis ({freeCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'premium'}
                  onClick={() => setFilter('premium')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === 'premium'
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Premium ({premiumCount})
                </button>
              </div>
            )}
          </div>

          <div className="mt-10">
            {loadingLessons ? (
              <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex animate-pulse items-center justify-between gap-4 py-5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-5 w-10 rounded bg-slate-800" />
                      <div className="space-y-2">
                        <div className="h-5 w-56 rounded bg-slate-800 sm:w-80" />
                        <div className="h-3.5 w-40 rounded bg-slate-800/70" />
                      </div>
                    </div>
                    <div className="h-9 w-28 rounded-lg bg-slate-800" />
                  </div>
                ))}
              </div>
            ) : lessonsError ? (
              <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-800 bg-[#111827] p-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  <div>
                    <p className="text-sm font-medium text-white">
                      No pudimos traer el temario desde la base de datos
                    </p>
                    <p className="mt-1 text-sm text-slate-400">{lessonsError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void loadSyllabus()}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Reintentar</span>
                </button>
              </div>
            ) : filteredLessons.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#111827] p-8 text-center">
                <p className="text-base font-medium text-slate-200">
                  No hay módulos disponibles para este filtro.
                </p>
                {filter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setFilter('all')}
                    className="mt-3 text-sm font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    Ver todos los módulos
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
                {filteredLessons.map((lesson) => (
                  <article
                    key={lesson.id}
                    className="group flex flex-col gap-4 py-5 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                  >
                    <div className="flex min-w-0 items-start gap-4 sm:gap-5">
                      <span className="mt-0.5 w-8 shrink-0 font-mono text-sm font-semibold text-slate-500 tabular-nums">
                        {String(lesson.moduleNumber).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <h3 className="text-base font-semibold text-white sm:text-lg">
                            {lesson.title}
                          </h3>
                          {lesson.isFree ? (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-400">
                              <Play className="h-3 w-3 fill-current" />
                              Gratis
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-300">
                              <Lock className="h-3 w-3" />
                              Premium
                            </span>
                          )}
                          {lesson.duration && (
                            <span className="text-xs text-slate-400 tabular-nums">
                              {lesson.duration}
                            </span>
                          )}
                        </div>
                        {lesson.description && (
                          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
                            {lesson.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pl-12 sm:pl-0 shrink-0">
                      {lesson.isFree ? (
                        <button
                          type="button"
                          onClick={() => setActiveVideo(lesson)}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300 transition-colors hover:bg-emerald-500/20 hover:text-emerald-200 whitespace-nowrap"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Ver clase gratis</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCheckoutOpen(true)}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-transparent px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-indigo-500/60 hover:text-white whitespace-nowrap"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          <span>Desbloquear</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* How it works */}
        <section
          id="como-funciona"
          className="border-t border-slate-800/80 bg-[#0D1526]/60"
        >
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Cómo accedés al curso
              </h2>
              <p className="mt-2.5 text-base text-slate-400">
                Sin vueltas ni suscripciones mensuales. Todo el proceso toma menos de dos minutos.
              </p>
            </div>

            <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
              <div className="border-t border-slate-800 pt-5">
                <span className="font-mono text-sm font-medium text-emerald-400 tabular-nums">
                  01
                </span>
                <h3 className="mt-2 text-lg font-semibold text-white">
                  Mirá las 3 clases abiertas
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Comprobá la dinámica y el nivel práctico de los módulos 1 al 3 directamente desde el temario, sin dejar tu email.
                </p>
              </div>

              <div className="border-t border-slate-800 pt-5">
                <span className="font-mono text-sm font-medium text-indigo-400 tabular-nums">
                  02
                </span>
                <h3 className="mt-2 text-lg font-semibold text-white">
                  Aboná una vez con Mercado Pago
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Ingresás tu correo electrónico y te redirigimos al checkout seguro para pagar $15.000 ARS con tarjeta, débito o dinero en cuenta.
                </p>
              </div>

              <div className="border-t border-slate-800 pt-5">
                <span className="font-mono text-sm font-medium text-indigo-400 tabular-nums">
                  03
                </span>
                <h3 className="mt-2 text-lg font-semibold text-white">
                  Activá tu cuenta y entrá al campus
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Apenas se acredita el pago te llega un mail para definir tu contraseña. Después ingresás cuando quieras a los 10 módulos.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing / Final CTA Section */}
        <section id="precio" className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-8 rounded-2xl border border-slate-800 bg-[#111827] p-8 sm:p-10 lg:grid-cols-12 lg:p-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-medium text-emerald-400">
                Inscripción abierta · Acceso inmediato
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Un solo pago para tener el curso para siempre
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-400">
                Estudiá a tu ritmo desde cualquier dispositivo y repasá las clases cada vez que lo necesites en tu trabajo o entrevistas técnicas.
              </p>

              <ul className="mt-6 grid gap-3 text-sm text-slate-300 sm:grid-cols-2">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Los 10 módulos completos en video</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Acceso al campus de alumnos</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Seguimiento de clases vistas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Sin cuotas ni renovaciones</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col border-t border-slate-800 pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <p className="text-sm text-slate-400">Valor total del curso</p>
              <p className="mt-1 font-mono text-4xl font-semibold tracking-tight text-white tabular-nums">
                $15.000
                <span className="ml-2 font-sans text-base font-normal text-slate-400">
                  ARS
                </span>
              </p>
              <p className="mt-1.5 text-sm text-slate-400">
                Pago único con Mercado Pago
              </p>

              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
              >
                <span>Comprar ahora</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                to="/login"
                className="mt-3 text-center text-sm font-medium text-slate-400 transition-colors hover:text-white"
              >
                ¿Ya compraste el curso? Ingresar al campus
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <span className="font-display font-semibold text-white">DoctaDataBI</span>
            <span aria-hidden="true">·</span>
            <span>Curso de SQL desde cero</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#temario" className="transition-colors hover:text-white">
              Temario
            </a>
            <a href="#precio" className="transition-colors hover:text-white">
              Precio
            </a>
            <Link to="/login" className="transition-colors hover:text-white">
              Ingresar
            </Link>
            <span className="text-slate-500">
              © {new Date().getFullYear()} DoctaDataBI
            </span>
          </div>
        </div>
      </footer>

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
      <VideoModal
        lesson={activeVideo}
        onClose={() => setActiveVideo(null)}
        onBuyClick={() => setCheckoutOpen(true)}
      />
    </div>
  );
}
