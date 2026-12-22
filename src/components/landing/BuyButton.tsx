import { ArrowRight } from 'lucide-react';
import { trackEvent } from '../../lib/analytics';

interface BuyButtonProps {
  onBuy: () => void;
  location: string;
  label?: string;
  variant?: 'primary' | 'inverse' | 'compact';
  showArrow?: boolean;
  className?: string;
}

export function BuyButton({
  onBuy,
  location,
  label = 'Quiero empezar ahora',
  variant = 'primary',
  showArrow = true,
  className = '',
}: BuyButtonProps) {
  const variantClasses =
    variant === 'inverse'
      ? 'bg-white px-7 py-3.5 text-sm font-semibold text-[#0F172A] hover:bg-[#EAF3FC] hover:text-[#004182]'
      : variant === 'compact'
        ? 'bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#004182]'
        : 'bg-[#0A66C2] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#004182]';

  function handleClick() {
    trackEvent('cta_click', { location, label });
    trackEvent('checkout_start', { location });
    onBuy();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full whitespace-nowrap transition-colors ${variantClasses} ${className}`}
    >
      <span>{label}</span>
      {showArrow && <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </button>
  );
}
