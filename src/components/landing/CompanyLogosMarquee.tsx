import arcorLogo from '../../assets/logos/arcor.svg';
import itauLogo from '../../assets/logos/itau.svg';
import credicoopLogo from '../../assets/logos/credicoop.svg';
import { LANDING_CONFIG } from '../../config/landing';

/**
 * Banner de empresas mostradas en la landing cuando
 * `LANDING_CONFIG.showCompanyLogos === true`.
 * Para sumar nuevas empresas reales, agregá el archivo SVG en
 * `src/assets/logos/`, importalo arriba y sumalo a `COMPANIES`.
 */
const COMPANIES = [
  { name: 'Arcor', src: arcorLogo, className: 'h-12 w-auto sm:h-14' },
  { name: 'Itaú', src: itauLogo, className: 'h-11 w-auto rounded-md sm:h-12' },
  { name: 'Banco Credicoop', src: credicoopLogo, className: 'h-11 w-auto sm:h-14' },
  { name: 'Arcor', src: arcorLogo, className: 'h-12 w-auto sm:h-14' },
  { name: 'Itaú', src: itauLogo, className: 'h-11 w-auto rounded-md sm:h-12' },
  { name: 'Banco Credicoop', src: credicoopLogo, className: 'h-11 w-auto sm:h-14' },
];

export function CompanyLogosMarquee() {
  if (!LANDING_CONFIG.showCompanyLogos) return null;

  return (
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
                loading="lazy"
                className={`${company.className} shrink-0 select-none object-contain`}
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
                loading="lazy"
                className={`${company.className} shrink-0 select-none object-contain`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
