import { LANDING_CONFIG, formatARS } from '../../config/landing';
import { BuyButton } from './BuyButton';

interface FinalCtaProps {
  onBuy: () => void;
}

export function FinalCta({ onBuy }: FinalCtaProps) {
  const { course } = LANDING_CONFIG;

  return (
    <section
      id="cta-final"
      className="scroll-mt-20 rounded-xl bg-[#0F172A] px-6 py-10 text-center text-white sm:px-10 sm:py-12"
    >
      <div className="mx-auto max-w-2xl">
        <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Empezá hoy a resolver consultas SQL con confianza
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
          {course.modulesCount} módulos (90% práctico), acceso de por vida y un solo pago
          en pesos argentinos.
        </p>

        <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5">
          <BuyButton
            onBuy={onBuy}
            location="final_cta"
            label="Quiero empezar ahora"
            variant="inverse"
            className="w-full sm:w-auto"
          />
          <span className="font-mono text-lg font-semibold text-white tabular-nums">
            {formatARS(course.priceARS)} {course.currency}
          </span>
        </div>
      </div>
    </section>
  );
}
