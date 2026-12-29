import { ArrowRight } from 'lucide-react';
import { LANDING_CONFIG, formatARS, isPromoActive } from '../../config/landing';

export function AnnouncementBar() {
  if (!isPromoActive(LANDING_CONFIG)) return null;

  const { course } = LANDING_CONFIG;

  return (
    <div
      role="region"
      aria-label="Promoción de lanzamiento"
      className="bg-[#0F172A] text-white"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-4 py-2 text-center text-xs sm:px-6 sm:text-sm lg:px-8">
        <p className="font-medium leading-snug text-slate-100">
          🔥 <span className="font-semibold text-white">Lanzamiento:</span> 50% OFF — Llevate el curso completo por{' '}
          <span className="font-mono font-semibold text-white tabular-nums">
            {formatARS(course.priceARS)} {course.currency}
          </span>
          {course.promo.originalPriceARS && (
            <>
              {' '}
              <span className="text-slate-300">
                (antes{' '}
                <span className="font-mono tabular-nums">
                  {formatARS(course.promo.originalPriceARS)}
                </span>
                )
              </span>
            </>
          )}
        </p>
        <a
          href="#precio"
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#0A66C2] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#004182]"
        >
          <span>Ver oferta</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
