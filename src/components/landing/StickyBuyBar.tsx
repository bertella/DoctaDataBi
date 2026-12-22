import { useEffect, useState } from 'react';
import { LANDING_CONFIG, formatARS } from '../../config/landing';
import { BuyButton } from './BuyButton';

interface StickyBuyBarProps {
  onBuy: () => void;
}

export function StickyBuyBar({ onBuy }: StickyBuyBarProps) {
  const [heroPassed, setHeroPassed] = useState(false);
  const [blockedBySection, setBlockedBySection] = useState(false);
  const { course } = LANDING_CONFIG;

  useEffect(() => {
    const heroEl = document.getElementById('hero');
    const pricingEl = document.getElementById('precio');
    const finalEl = document.getElementById('cta-final');

    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const visibleBlockers = new Set<string>();

    const heroObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setHeroPassed(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
      },
      { threshold: 0 }
    );

    const blockerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = entry.target.id;
          if (entry.isIntersecting) visibleBlockers.add(id);
          else visibleBlockers.delete(id);
        });
        setBlockedBySection(visibleBlockers.size > 0);
      },
      { threshold: 0.08 }
    );

    if (heroEl) heroObserver.observe(heroEl);
    if (pricingEl) blockerObserver.observe(pricingEl);
    if (finalEl) blockerObserver.observe(finalEl);

    return () => {
      heroObserver.disconnect();
      blockerObserver.disconnect();
    };
  }, []);

  const visible = heroPassed && !blockedBySection;

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#E0DFDC] bg-white/95 backdrop-blur-sm transition-transform duration-200 md:hidden ${
        visible ? 'translate-y-0' : 'pointer-events-none translate-y-full'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="font-mono text-base font-semibold leading-tight text-[#191919] tabular-nums">
            {formatARS(course.priceARS)} {course.currency}
          </p>
          <p className="text-xs text-[#5E5E5E]">Pago único</p>
        </div>

        <BuyButton
          onBuy={onBuy}
          location="sticky_mobile"
          label="Comprar ahora"
          variant="compact"
          showArrow={false}
          className="shrink-0"
        />
      </div>
    </div>
  );
}
