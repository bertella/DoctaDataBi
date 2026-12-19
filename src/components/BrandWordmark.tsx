interface BrandWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandWordmark({
  size = 'md',
  className = '',
}: BrandWordmarkProps) {
  const textSize =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-xl';

  const iconSize =
    size === 'sm'
      ? 'h-5 w-5'
      : size === 'lg'
        ? 'h-7 w-7'
        : 'h-6 w-6';

  return (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className={`${iconSize} shrink-0`}
      >
        <rect x="2" y="15" width="6" height="10" rx="2" fill="#0F172A" />
        <rect x="11" y="9" width="6" height="16" rx="2" fill="#0A66C2" />
        <rect x="20" y="3" width="6" height="22" rx="2" fill="#057642" />
      </svg>
      <span
        className={`font-display ${textSize} font-extrabold leading-none tracking-tight`}
      >
        <span className="text-[#0F172A]">Docta</span>
        <span className="text-[#0A66C2]">Data</span>
        <span className="text-[#057642]">BI</span>
      </span>
    </span>
  );
}
