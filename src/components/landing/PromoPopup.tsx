import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { LANDING_CONFIG, formatARS, isPromoActive } from '../../config/landing';

const STORAGE_KEY = 'doctadatabi_promo_popup_seen_v1';
const DELAY_MS = 25000;

function hasSeenPopup(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markPopupSeen(): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Ignore storage restrictions
  }
}

interface PromoPopupProps {
  /** Prevent showing the popup while the checkout modal is open. */
  suppressed?: boolean;
}

export function PromoPopup({ suppressed = false }: PromoPopupProps) {
  const [open, setOpen] = useState(false);
  const promoActive = isPromoActive(LANDING_CONFIG);
  const { course } = LANDING_CONFIG;

  useEffect(() => {
    if (!promoActive || suppressed || open || hasSeenPopup()) return;

    let triggered = false;

    const trigger = () => {
      if (triggered || hasSeenPopup()) return;
      triggered = true;
      markPopupSeen();
      setOpen(true);
    };

    const timerId = window.setTimeout(trigger, DELAY_MS);

    const canTrackExitIntent =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;

    const handleMouseLeave = (event: MouseEvent) => {
      if (event.clientY <= 0) {
        trigger();
      }
    };

    if (canTrackExitIntent) {
      document.addEventListener('mouseleave', handleMouseLeave);
    }

    return () => {
      window.clearTimeout(timerId);
      if (canTrackExitIntent) {
        document.removeEventListener('mouseleave', handleMouseLeave);
      }
    };
  }, [promoActive, suppressed, open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-popup-title"
      onClick={() => setOpen(false)}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#E0DFDC] bg-white p-6 text-center shadow-2xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Cerrar oferta"
          className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919]"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>

        <div className="mx-auto inline-flex items-center rounded-full bg-[#057642] px-3 py-1 text-xs font-bold tracking-wide text-white">
          LANZAMIENTO · 50% OFF
        </div>

        <h2
          id="promo-popup-title"
          className="mt-4 text-2xl font-bold tracking-tight text-[#191919]"
        >
          ¿Te vas sin probarlo?
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[#5E5E5E] sm:text-base">
          Aprovechá el <strong className="text-[#191919]">50% OFF de lanzamiento</strong> (
          <strong className="font-mono text-[#191919] tabular-nums">
            {formatARS(course.priceARS)} {course.currency}
          </strong>
          ) o empezá hoy con tu{' '}
          <strong className="text-[#057642]">DEMO GRATIS de 48 hs</strong>
        </p>

        {course.promo.originalPriceARS && (
          <div className="mt-4 flex items-baseline justify-center gap-2.5 rounded-xl border border-[#E0DFDC] bg-[#F8F7F4] px-4 py-3">
            <span className="font-mono text-sm text-[#5E5E5E] line-through tabular-nums">
              {formatARS(course.promo.originalPriceARS)} {course.currency}
            </span>
            <span className="font-mono text-2xl font-bold text-[#191919] tabular-nums">
              {formatARS(course.priceARS)} {course.currency}
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            to="/demo"
            onClick={() => setOpen(false)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
          >
            <span>Solicitar DEMO GRATIS</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>

          <a
            href="#precio"
            onClick={() => setOpen(false)}
            className="inline-flex w-full items-center justify-center rounded-full border border-[#BDBCB8] bg-white px-5 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE]"
          >
            Ver precio con 50% OFF
          </a>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="mt-1 rounded-full px-4 py-1.5 text-xs font-medium text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919]"
          >
            Ahora no
          </button>
        </div>
      </div>
    </div>
  );
}
