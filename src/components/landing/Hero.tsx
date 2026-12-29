import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import heroSqlImg from '../../assets/images/hero-sql-workspace.jpg';
import {
  LANDING_CONFIG,
  formatARS,
  isConfigured,
  isGuaranteeVisible,
  isPromoActive,
} from '../../config/landing';
import { trackEvent } from '../../lib/analytics';
import { BuyButton } from './BuyButton';
import { StatsBar } from './StatsBar';

interface HeroProps {
  onBuy: () => void;
}

export function Hero({ onBuy }: HeroProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const { course, guarantee } = LANDING_CONFIG;
  const showEngine = isConfigured(course.engine);
  const showInstallments =
    course.installments.enabled && isConfigured(course.installments.text);
  const showGuarantee = isGuaranteeVisible();
  const promoActive = isPromoActive();

  return (
    <section
      id="hero"
      className="overflow-hidden rounded-xl border border-[#E0DFDC] bg-white"
    >
      <div className="grid items-stretch gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-sm font-semibold text-[#057642]">
            Curso de SQL · 90% práctico · 100% online
          </p>
          <h1 className="mt-3 text-[clamp(2rem,3.6vw,3.15rem)] font-bold leading-[1.08] tracking-tight text-[#191919]">
            Aprendé SQL para analizar datos reales y dejá de depender de Excel
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5E5E5E] sm:text-[17px]">
            Empezás desde cero y avanzás paso a paso por {course.modulesCount} módulos en
            un curso 90% práctico hasta dominar SELECT, JOINs, agrupaciones y subconsultas
            aplicadas al trabajo real de datos y BI.
          </p>

          <div className="mt-6">
            {promoActive && course.promo.originalPriceARS && (
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm text-[#5E5E5E] line-through tabular-nums">
                  {formatARS(course.promo.originalPriceARS)} {course.currency}
                </span>
                {isConfigured(course.promo.label) && (
                  <span className="inline-flex items-center rounded-full bg-[#057642] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white">
                    {course.promo.label}
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-3xl font-semibold tracking-tight text-[#191919] tabular-nums">
                {formatARS(course.priceARS)} {course.currency}
              </span>
              <span className="text-sm text-[#5E5E5E]">
                Pago único · Acceso de por vida
              </span>
            </div>
            {showInstallments && (
              <p className="mt-1 text-sm font-medium text-[#057642]">
                {course.installments.text}
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-col items-start gap-3">
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <BuyButton
                onBuy={onBuy}
                location="hero"
                label="Quiero empezar ahora"
                className="w-full sm:w-auto"
              />
              <Link
                to="/demo"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#0A66C2] bg-white px-5 py-3.5 text-sm font-semibold text-[#0A66C2] transition-colors hover:bg-[#EAF3FC] sm:w-auto whitespace-nowrap"
              >
                <span>Solicitar DEMO GRATIS</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="text-xs leading-relaxed text-[#5E5E5E]">
              Pagás con Mercado Pago · Activás tu cuenta por email al acreditarse · Sin
              renovaciones
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Link
              to="/login"
              onClick={() => trackEvent('login_click', { location: 'hero' })}
              className="font-medium text-[#0A66C2] underline-offset-4 transition-colors hover:text-[#004182] hover:underline"
            >
              Ya soy alumno / Ingresar
            </Link>
            {showGuarantee && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#057642]">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                {isConfigured(guarantee.shortLabel)
                  ? guarantee.shortLabel
                  : `Garantía de ${guarantee.days} días`}
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[260px] overflow-hidden rounded-lg border border-[#E0DFDC] bg-[#0F172A] sm:min-h-[340px]">
            {!heroImgFailed ? (
              <img
                src={heroSqlImg}
                alt="Escritorio oscuro con laptop y diagrama entidad-relación SQL proyectado sobre la superficie de vidrio"
                width={1200}
                height={670}
                fetchPriority="high"
                decoding="async"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#0A66C2] to-[#004182]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/35 to-transparent" />

            <div className="absolute inset-x-4 bottom-4 rounded-lg border border-white/15 bg-[#0F172A]/92 p-4 backdrop-blur-md sm:inset-x-5 sm:bottom-5">
              <div className="mb-2 flex items-center justify-between gap-3 text-xs text-slate-300">
                <span className="font-mono font-medium text-sky-300">
                  consulta_ventas.sql
                </span>
                {showEngine && <span className="shrink-0">{course.engine}</span>}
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

      <StatsBar />
    </section>
  );
}
