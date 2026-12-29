import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import {
  LANDING_CONFIG,
  formatARS,
  isConfigured,
  isGuaranteeVisible,
  isPromoActive,
} from '../../config/landing';
import { trackEvent } from '../../lib/analytics';
import { BuyButton } from './BuyButton';

interface PricingProps {
  onBuy: () => void;
}

export function Pricing({ onBuy }: PricingProps) {
  const { course, guarantee } = LANDING_CONFIG;
  const showInstallments =
    course.installments.enabled && isConfigured(course.installments.text);
  const showGuarantee = isGuaranteeVisible();
  const promoActive = isPromoActive();

  const checklist = [
    `Los ${course.modulesCount} módulos completos en video`,
    'Ejercicios prácticos paso a paso',
    'Proyecto real para tu portafolio',
    isConfigured(course.certificateType)
      ? `Certificado de finalización (${course.certificateType})`
      : 'Certificado de finalización',
    'Acceso de por vida',
    'Sin cuotas ni renovaciones',
  ];

  return (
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
            Estudiá a tu ritmo y volvé a repasar cada clase cuando la necesites en tu
            trabajo o entrevistas técnicas.
          </p>

          <ul className="mt-6 grid gap-3 text-sm text-[#333333] sm:grid-cols-2">
            {checklist.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[#057642]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col border-t border-[#E0DFDC] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <p className="text-sm text-[#5E5E5E]">Valor total del curso</p>

          {promoActive && course.promo.originalPriceARS && (
            <p className="mt-1.5 font-mono text-sm text-[#5E5E5E] line-through tabular-nums">
              {formatARS(course.promo.originalPriceARS)} {course.currency}
            </p>
          )}

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p className="font-mono text-4xl font-semibold tracking-tight text-[#191919] tabular-nums">
              {formatARS(course.priceARS)}
              <span className="ml-2 font-sans text-base font-normal text-[#5E5E5E]">
                {course.currency}
              </span>
            </p>
            {promoActive && isConfigured(course.promo.label) && (
              <span className="inline-flex items-center rounded-full bg-[#057642] px-3 py-1 text-xs font-bold tracking-wide text-white shadow-sm">
                {course.promo.label}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#5E5E5E] sm:text-sm">
            Pago único — Acceso de por vida · Probá antes con la DEMO GRATIS de 48 hs
          </p>

          {showInstallments && (
            <p className="mt-1.5 text-sm font-medium text-[#057642]">
              {course.installments.text}
            </p>
          )}

          <BuyButton
            onBuy={onBuy}
            location="pricing"
            label="Quiero empezar ahora"
            className="mt-6 w-full"
          />

          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-[#5E5E5E]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#057642]" aria-hidden="true" />
            <span>Pago seguro con Mercado Pago · Sin cargos recurrentes</span>
          </p>

          {showGuarantee && (
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs font-medium text-[#057642]">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isConfigured(guarantee.shortLabel)
                  ? guarantee.shortLabel
                  : `Garantía de ${guarantee.days} días`}
              </span>
            </p>
          )}

          <Link
            to="/demo"
            className="mt-4 text-center text-sm font-semibold text-[#057642] transition-colors hover:underline"
          >
            ¿Querés probarlo antes? Solicitá tu DEMO GRATIS de 48 hs
          </Link>

          <Link
            to="/login"
            onClick={() => trackEvent('login_click', { location: 'pricing' })}
            className="mt-2.5 text-center text-sm font-medium text-[#0A66C2] transition-colors hover:text-[#004182] hover:underline"
          >
            ¿Ya compraste el curso? Ingresar al campus
          </Link>
        </div>
      </div>
    </section>
  );
}
