import { useId } from 'react';

interface BrandWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandWordmark({
  size = 'md',
  className = '',
}: BrandWordmarkProps) {
  const uid = useId().replace(/:/g, '');
  const p4Id = `ddb-p4-${uid}`;
  const p3Id = `ddb-p3-${uid}`;
  const p2Id = `ddb-p2-${uid}`;
  const p1Id = `ddb-p1-${uid}`;
  const foldId = `ddb-fold-${uid}`;

  const textSize =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
        ? 'text-2xl'
        : 'text-xl';

  const iconSize =
    size === 'sm'
      ? 'h-7 w-7'
      : size === 'lg'
        ? 'h-10 w-10'
        : 'h-8 w-8';

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`${iconSize} shrink-0 drop-shadow-[0_1px_1px_rgba(15,23,42,0.14)]`}
      >
        <defs>
          <linearGradient id={p4Id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="65%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id={p3Id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="55%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
          <linearGradient id={p2Id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FCD34D" />
            <stop offset="50%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={p1Id} x1="0%" y1="20%" x2="100%" y2="90%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="38%" stopColor="#F59E0B" />
            <stop offset="78%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
          <linearGradient id={foldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EA580C" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#B91C1C" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="9" fill="#0E1C2D" />
        <g transform="translate(29.8 29.2)">
          <g transform="rotate(56)">
            <path
              d="M 0,0 L -21.2,0 C -20.2,4.2 -16.8,7.2 -11.4,7.2 L -1.8,7.2 C 1.8,7.2 3.2,4.4 2.4,1.2 C 2.0,0.2 1.2,0 0,0 Z"
              fill={`url(#${p4Id})`}
            />
          </g>
          <g transform="rotate(38)">
            <path
              d="M 0,0 L -21.6,0 C -20.5,4.2 -17.0,7.2 -11.5,7.2 L -1.6,7.2 C 1.8,7.2 3.2,4.4 2.4,1.2 C 2.0,0.2 1.2,0 0,0 Z"
              fill={`url(#${p3Id})`}
            />
          </g>
          <g transform="rotate(19)">
            <path
              d="M 0,0 L -22.2,0 C -21.0,4.2 -17.4,7.2 -11.8,7.2 L -1.4,7.2 C 2.0,7.2 3.2,4.4 2.4,1.2 C 2.0,0.2 1.2,0 0,0 Z"
              fill={`url(#${p2Id})`}
            />
          </g>
          <g transform="rotate(1)">
            <path
              d="M 0,0 L -23.0,0 C -21.6,4.5 -17.8,7.3 -12.0,7.3 L -1.2,7.3 C 2.2,7.3 3.4,4.4 2.6,1.2 C 2.2,0.2 1.2,0 0,0 Z"
              fill={`url(#${p1Id})`}
            />
            <path
              d="M -6.2,7.3 L -1.2,7.3 C 2.2,7.3 3.4,4.4 2.6,1.2 C 2.1,0.4 1.4,0.1 0.4,0 C -1.4,2.8 -3.6,5.4 -6.2,7.3 Z"
              fill={`url(#${foldId})`}
              opacity="0.38"
            />
          </g>
        </g>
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
