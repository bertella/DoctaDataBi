import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Infinity as InfinityIcon,
  Menu,
  Star,
  X,
} from 'lucide-react';
import { CheckoutModal } from '../components/CheckoutModal';
import { BrandWordmark } from '../components/BrandWordmark';
import arcorLogo from '../assets/logos/arcor.svg';
import itauLogo from '../assets/logos/itau.svg';
import credicoopLogo from '../assets/logos/credicoop.svg';

const HERO_IMAGE_SRC = '/src/assets/images/hero_sql_workspace_1797614637183.jpg';

const COMPANIES = [
  { name: 'Arcor', src: arcorLogo, className: 'h-12 w-auto sm:h-14' },
  { name: 'Itaú', src: itauLogo, className: 'h-11 w-auto rounded-md sm:h-12' },
  { name: 'Banco Credicoop', src: credicoopLogo, className: 'h-11 w-auto sm:h-14' },
  { name: 'Arcor', src: arcorLogo, className: 'h-12 w-auto sm:h-14' },
  { name: 'Itaú', src: itauLogo, className: 'h-11 w-auto rounded-md sm:h-12' },
  { name: 'Banco Credicoop', src: credicoopLogo, className: 'h-11 w-auto sm:h-14' },
];

interface Testimonial {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  role: string;
  location: string;
  date: string;
  quote: string;
}

const TESTIMONIALS: Testimonial[] = [
  {
    id: 'lucia-martinez',
    name: 'Lucía Martínez',
    initials: 'LM',
    avatarBg: 'bg-[#0A66C2] text-white',
    role: 'Analista de Reporting',
    location: 'Córdoba',
    date: 'Compró el curso hace 3 meses',
    quote:
      'Arranqué sin saber escribir un SELECT y armaba todo en Excel a mano. En dos semanas ya estaba cruzando tablas con INNER JOIN y GROUP BY para el cierre mensual del área. Claro, directo y sin relleno.',
  },
  {
    id: 'martin-ferreira',
    name: 'Martín Ferreira',
    initials: 'MF',
    avatarBg: 'bg-[#057642] text-white',
    role: 'Analista Comercial Jr.',
    location: 'Buenos Aires',
    date: 'Compró el curso hace 5 meses',
    quote:
      'Lo compré para prepararme para una entrevista técnica de BI y me salvó. La parte de subconsultas y agregaciones está explicada con ejemplos reales que después te terminan tomando en el trabajo.',
  },
  {
    id: 'carolina-gomez',
    name: 'Carolina Gómez',
    initials: 'CG',
    avatarBg: 'bg-[#334155] text-white',
    role: 'Especialista en Operaciones',
    location: 'Rosario',
    date: 'Compró el curso hace 2 meses',
    quote:
      'Me encantó poder ir a mi ritmo y marcar cada clase en el campus. Por $15.000 pago único es una inversión mínima para lo rápido que aplicás SQL en la oficina todos los días.',
  },
];

const VALUE_HIGHLIGHTS = [
  {
    number: '01',
    title: 'Ejercicios prácticos en cada módulo',
    description:
      'Practicás escribiendo consultas SQL reales sobre bases de datos organizadas: filtros, cruces con JOIN, agrupaciones, métricas y subconsultas desde la primera clase.',
    accent: 'text-[#0A66C2] bg-[#EAF3FC]',
    icon: Code2,
  },
  {
    number: '02',
    title: 'Proyecto real desde cero para tu portafolio',
    description:
      'Desarrollás un caso de negocio completo de punta a punta —exploración, limpieza de datos y consultas analíticas— listo para mostrar en entrevistas o en tu perfil profesional.',
    accent: 'text-[#057642] bg-emerald-50',
    icon: Briefcase,
  },
  {
    number: '03',
    title: 'Enfoque directo en Business Intelligence',
    description:
      'Sin teoría innecesaria: ves exactamente las técnicas y consultas que usan todos los días los equipos de datos, reporting y análisis comercial.',
    accent: 'text-[#0F172A] bg-slate-100',
    icon: BarChart3,
  },
  {
    number: '04',
    title: 'Acceso de por vida y campus ordenado',
    description:
      'Cursás a tu ritmo con clases en video organizadas por módulo, seguimiento automático de tu avance y sin pagos recurrentes ni vencimientos.',
    accent: 'text-[#0A66C2] bg-[#EAF3FC]',
    icon: InfinityIcon,
    spanFull: false,
  },
  {
    number: '05',
    title: 'Certificado de finalización listo para compartir',
    description:
      'Al completar el 100% de las clases generás tu certificado personalizado con código único en alta resolución, listo para sumar a tu CV o perfil de LinkedIn.',
    accent: 'text-[#057642] bg-emerald-50',
    icon: Award,
    spanFull: true,
  },
];

function FiveStars({ label }: { label?: string }) {
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={label ?? 'Calificación de 5 sobre 5 estrellas'}
    >
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          className="h-4 w-4 fill-amber-500 text-amber-500"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function LandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentStatus = searchParams.get('pago');

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  function dismissPaymentBanner() {
    const next = new URLSearchParams(searchParams);
    next.delete('pago');
    setSearchParams(next, { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#F4F2EE] text-[#191919]">
      {/* Top Navigation Bar: strict 3-zone LinkedIn-style header */}
      <header className="sticky top-0 z-30 border-b border-[#E0DFDC] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-6 lg:px-8">
          <Link to="/" className="whitespace-nowrap shrink-0">
            <BrandWordmark size="md" />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#5E5E5E] md:flex">
            <a
              href="#que-incluye"
              className="transition-colors hover:text-[#191919] whitespace-nowrap shrink-0"
            >
              Qué incluye
            </a>
            <a
              href="#testimonios"
              className="transition-colors hover:text-[#191919] whitespace-nowrap shrink-0"
            >
              Testimonios
            </a>
            <a
              href="#precio"
              className="transition-colors hover:text-[#191919] whitespace-nowrap shrink-0"
            >
              Precio
            </a>
            <Link
              to="/login"
              className="transition-colors hover:text-[#191919] whitespace-nowrap shrink-0"
            >
              Ingresar
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="hidden items-center justify-center rounded-full bg-[#0A66C2] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap shrink-0 sm:inline-flex"
            >
              Comprar ahora
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E0DFDC] bg-white px-5 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-[#3D3D3D]">
              <a
                href="#que-incluye"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-[#0A66C2]"
              >
                Qué incluye
              </a>
              <a
                href="#testimonios"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-[#0A66C2]"
              >
                Testimonios
              </a>
              <a
                href="#precio"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-[#0A66C2]"
              >
                Precio
              </a>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 transition-colors hover:text-[#0A66C2]"
              >
                Ya soy alumno / Ingresar
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCheckoutOpen(true);
                }}
                className="mt-2 w-full rounded-full bg-[#0A66C2] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
              >
                Comprar ahora
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mercado Pago return status banner */}
      {paymentStatus === 'error' && (
        <div className="border-b border-rose-200 bg-rose-50">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 text-sm text-rose-900 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <p>
                No se pudo completar el pago en Mercado Pago. No se realizó ningún cargo: podés volver a intentarlo cuando quieras.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissPaymentBanner}
              aria-label="Ocultar aviso"
              className="shrink-0 rounded-full p-1 text-rose-700 hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paymentStatus === 'pendiente' && (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 text-sm text-amber-900 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p>
                Tu pago quedó pendiente de acreditación. Apenas Mercado Pago lo confirme, vas a recibir un email para activar tu acceso al campus.
              </p>
            </div>
            <button
              type="button"
              onClick={dismissPaymentBanner}
              aria-label="Ocultar aviso"
              className="shrink-0 rounded-full p-1 text-amber-800 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paymentStatus === 'ok' && (
        <div className="border-b border-emerald-200 bg-emerald-50">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3 text-sm text-emerald-900 sm:px-6 lg:px-8">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#057642]" />
              <p>
                ¡Pago acreditado! Revisá tu email para activar tu cuenta y acceder a todos los módulos.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/login?pago=ok"
                className="font-semibold text-[#057642] underline underline-offset-4 hover:text-emerald-950 whitespace-nowrap"
              >
                Ir a ingresar
              </Link>
              <button
                type="button"
                onClick={dismissPaymentBanner}
                aria-label="Ocultar aviso"
                className="shrink-0 rounded-full p-1 text-emerald-800 hover:bg-emerald-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Hero Card (LinkedIn-style crisp white surface over #F4F2EE canvas) */}
        <section className="overflow-hidden rounded-xl border border-[#E0DFDC] bg-white">
          <div className="grid items-stretch gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-[#057642]">
                Curso práctico de bases de datos · 100% online
              </p>
              <h1 className="mt-3 text-[clamp(2rem,3.6vw,3.15rem)] font-bold leading-[1.1] tracking-tight text-[#191919]">
                Aprendé SQL desde cero y dominá bases de datos en 10 módulos
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5E5E5E] sm:text-[17px]">
                Formación enfocada en el trabajo real de datos y Business Intelligence: desde tus primeras consultas con SELECT hasta JOINs, agregaciones y subconsultas.
              </p>

              <div className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-3xl font-semibold tracking-tight text-[#191919] tabular-nums">
                  $15.000 ARS
                </span>
                <span className="text-sm text-[#5E5E5E]">
                  Valor único · Acceso de por vida
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                >
                  <span>Comprar ahora</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-full border border-[#0A66C2] bg-white px-6 py-3 text-sm font-semibold text-[#0A66C2] transition-colors hover:bg-[#EAF3FC] whitespace-nowrap"
                >
                  Ya soy alumno / Ingresar
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-lg border border-[#E0DFDC] bg-[#191919] sm:min-h-[320px]">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE_SRC}
                    alt="Espacio de trabajo profesional de análisis de datos y SQL"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover object-center"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0A66C2] to-[#004182]" />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/40 to-transparent" />

                <div className="absolute inset-x-4 bottom-4 rounded-lg border border-white/15 bg-[#0F172A]/90 p-4 backdrop-blur-md sm:inset-x-5 sm:bottom-5">
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-300">
                    <span className="font-mono font-medium text-sky-300">
                      consulta_ventas.sql
                    </span>
                    <span>PostgreSQL · MySQL · SQL Server</span>
                  </div>
                  <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-100">
                    <code>
                      <span className="text-sky-300">SELECT</span> c.provincia,{' '}
                      <span className="text-emerald-300">COUNT</span>(p.id){' '}
                      <span className="text-sky-300">AS</span> pedidos,{'\n'}
                      {'       '}
                      <span className="text-emerald-300">SUM</span>(p.total){' '}
                      <span className="text-sky-300">AS</span> facturacion{'\n'}
                      <span className="text-sky-300">FROM</span> clientes c{'\n'}
                      <span className="text-sky-300">INNER JOIN</span> pedidos p{' '}
                      <span className="text-sky-300">ON</span> p.cliente_id = c.id{'\n'}
                      <span className="text-sky-300">GROUP BY</span> c.provincia{'\n'}
                      <span className="text-sky-300">ORDER BY</span> facturacion{' '}
                      <span className="text-sky-300">DESC</span>;
                    </code>
                  </pre>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column summary strip */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[#E0DFDC] bg-[#FAF9F7] px-6 py-5 sm:px-8 md:grid-cols-4 lg:px-10">
            <div>
              <p className="font-mono text-xl font-semibold text-[#191919] tabular-nums">
                10
              </p>
              <p className="mt-0.5 text-sm text-[#5E5E5E]">Módulos progresivos</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-[#0A66C2] tabular-nums">
                5.0 ★
              </p>
              <p className="mt-0.5 text-sm text-[#5E5E5E]">Valoración de alumnos</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-[#191919] tabular-nums">
                $15.000
              </p>
              <p className="mt-0.5 text-sm text-[#5E5E5E]">Pago único en ARS</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-[#057642]">
                De por vida
              </p>
              <p className="mt-0.5 text-sm text-[#5E5E5E]">Sin vencimiento</p>
            </div>
          </div>
        </section>

        {/* Scrolling Company Marquee Banner: Arcor, Itaú, Credicoop */}
        <section
          aria-label="Empresas donde trabajan alumnos y profesionales que eligieron DoctaDataBI"
          className="overflow-hidden rounded-xl border border-[#E0DFDC] bg-white py-8"
        >
          <div className="mx-auto max-w-3xl px-6 text-center">
            <h2 className="text-lg font-bold tracking-tight text-[#0F172A] sm:text-2xl">
              Empresas donde trabajan alumnos y profesionales que eligieron{' '}
              <span className="whitespace-nowrap">
                <span className="text-[#0F172A]">Docta</span>
                <span className="text-[#0A66C2]">Data</span>
                <span className="text-[#057642]">BI</span>
              </span>
            </h2>
            <div
              className="mx-auto mt-3 h-1 w-14 rounded-full bg-gradient-to-r from-[#0F172A] via-[#0A66C2] to-[#057642]"
              aria-hidden="true"
            />
          </div>

          <div className="marquee-wrapper relative mt-7 overflow-hidden">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent sm:w-28" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent sm:w-28" />

            <div className="animate-marquee items-center">
              <div className="flex shrink-0 items-center gap-14 pr-14 sm:gap-24 sm:pr-24">
                {COMPANIES.map((company, idx) => (
                  <img
                    key={`a-${company.name}-${idx}`}
                    src={company.src}
                    alt={company.name}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className={`${company.className} shrink-0 select-none object-contain transition-transform duration-200 hover:scale-105`}
                  />
                ))}
              </div>
              <div
                className="flex shrink-0 items-center gap-14 pr-14 sm:gap-24 sm:pr-24"
                aria-hidden="true"
              >
                {COMPANIES.map((company, idx) => (
                  <img
                    key={`b-${company.name}-${idx}`}
                    src={company.src}
                    alt=""
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className={`${company.className} shrink-0 select-none object-contain transition-transform duration-200 hover:scale-105`}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Course Value Points: practical exercises, portfolio project, BI focus */}
        <section
          id="que-incluye"
          className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
        >
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#0A66C2]">
              Aprendizaje aplicado desde el primer día
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Más que videos: experiencia práctica para tu perfil profesional
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5E5E5E] sm:text-base">
              Cada módulo está pensado para que termines sabiendo resolver problemas reales de negocio y con material concreto para mostrar.
            </p>
          </div>

          <div className="mt-8 grid gap-x-8 gap-y-7 border-t border-[#E0DFDC] pt-8 md:grid-cols-2">
            {VALUE_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              const spanClass = 'spanFull' in item && item.spanFull
                ? 'md:col-span-2 md:border-t md:border-[#ECEBE7] md:pt-7'
                : '';
              return (
                <div
                  key={item.number}
                  className={`flex items-start gap-4 ${spanClass}`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${item.accent}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {item.number}. {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Student Experience / 5-Star Reviews Section */}
        <section id="testimonios" className="scroll-mt-20">
          <div className="mb-4 flex flex-col gap-2 px-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#191919]">
                Experiencias de alumnos
              </h2>
              <p className="mt-1 text-sm text-[#5E5E5E]">
                Lo que cuentan quienes ya compraron el curso y aplican SQL en su trabajo diario.
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-[#5E5E5E]">
              <FiveStars label="Promedio de 5 estrellas" />
              <span className="font-semibold text-[#191919] tabular-nums">5.0</span>
              <span aria-hidden="true">·</span>
              <span>Reseñas destacadas</span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-[#E0DFDC] bg-white p-6"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold ${item.avatarBg}`}
                      aria-hidden="true"
                    >
                      {item.initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-[#191919]">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#5E5E5E]">
                        {item.role} · {item.location}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <FiveStars />
                    <span className="text-xs font-medium text-[#5E5E5E] tabular-nums">
                      5/5
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#333333]">
                    “{item.quote}”
                  </p>
                </div>

                <p className="mt-5 border-t border-[#ECEBE7] pt-3 text-xs text-[#5E5E5E]">
                  {item.date}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section
          id="como-funciona"
          className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
        >
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#191919]">
              Cómo accedés al curso
            </h2>
            <p className="mt-1.5 text-sm text-[#5E5E5E] sm:text-base">
              Sin vueltas ni suscripciones mensuales. Todo el proceso toma menos de dos minutos.
            </p>
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-3 md:gap-8">
            <div className="border-t border-[#E0DFDC] pt-4">
              <span className="font-mono text-sm font-semibold text-[#0A66C2] tabular-nums">
                01
              </span>
              <h3 className="mt-2 text-base font-bold text-[#191919]">
                Abonás una vez con Mercado Pago
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
                Ingresás tu correo electrónico y pagás $15.000 ARS con tarjeta, débito o dinero en cuenta de forma segura.
              </p>
            </div>

            <div className="border-t border-[#E0DFDC] pt-4">
              <span className="font-mono text-sm font-semibold text-[#0A66C2] tabular-nums">
                02
              </span>
              <h3 className="mt-2 text-base font-bold text-[#191919]">
                Activás tu cuenta desde tu email
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
                Apenas se acredita el pago recibís una invitación para definir tu contraseña personal e ingresar al campus.
              </p>
            </div>

            <div className="border-t border-[#E0DFDC] pt-4">
              <span className="font-mono text-sm font-semibold text-[#057642] tabular-nums">
                03
              </span>
              <h3 className="mt-2 text-base font-bold text-[#191919]">
                Cursás los 10 módulos a tu ritmo
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#5E5E5E]">
                Las clases quedan guardadas con tu progreso sincronizado para que avances desde cualquier dispositivo cuando quieras.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing / Final CTA Card */}
        <section
          id="precio"
          className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
        >
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-semibold text-[#057642]">
                Inscripción abierta · Acceso inmediato
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#191919] sm:text-3xl">
                Un solo pago para tener el curso para siempre
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5E5E5E] sm:text-base">
                Estudiá a tu ritmo y volvé a repasar cada clase cuando la necesites en tu trabajo o entrevistas técnicas.
              </p>

              <ul className="mt-6 grid gap-3 text-sm text-[#333333] sm:grid-cols-2">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#057642]" />
                  <span>Los 10 módulos completos en video</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#057642]" />
                  <span>Ejercicios prácticos paso a paso</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#057642]" />
                  <span>Proyecto real para tu portafolio</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#057642]" />
                  <span>Certificado de finalización</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#057642]" />
                  <span>Acceso de por vida</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#057642]" />
                  <span>Sin cuotas ni renovaciones</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col border-t border-[#E0DFDC] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <p className="text-sm text-[#5E5E5E]">Valor total del curso</p>
              <p className="mt-1 font-mono text-4xl font-semibold tracking-tight text-[#191919] tabular-nums">
                $15.000
                <span className="ml-2 font-sans text-base font-normal text-[#5E5E5E]">
                  ARS
                </span>
              </p>
              <p className="mt-1 text-sm text-[#5E5E5E]">
                Pago único con Mercado Pago
              </p>

              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
              >
                <span>Comprar ahora</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                to="/login"
                className="mt-3 text-center text-sm font-medium text-[#0A66C2] transition-colors hover:underline"
              >
                ¿Ya compraste el curso? Ingresar al campus
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-8 border-t border-[#E0DFDC] bg-white py-7">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 text-sm text-[#5E5E5E] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandWordmark size="sm" />
            <span aria-hidden="true">·</span>
            <span>Curso de SQL desde cero</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#que-incluye" className="transition-colors hover:text-[#191919]">
              Qué incluye
            </a>
            <a href="#testimonios" className="transition-colors hover:text-[#191919]">
              Testimonios
            </a>
            <a href="#precio" className="transition-colors hover:text-[#191919]">
              Precio
            </a>
            <Link to="/login" className="transition-colors hover:text-[#191919]">
              Ingresar
            </Link>
            <span className="text-[#767676]">
              © {new Date().getFullYear()} DoctaDataBI
            </span>
          </div>
        </div>
      </footer>

      <CheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </div>
  );
}
