import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { LANDING_CONFIG, isConfigured } from '../../config/landing';

export function Testimonials() {
  const { testimonials } = LANDING_CONFIG;
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>({});

  if (testimonials.length === 0) return null;

  return (
    <section id="testimonios" className="scroll-mt-20">
      <div className="mb-4 px-1">
        <h2 className="text-2xl font-bold tracking-tight text-[#191919] sm:text-3xl">
          Experiencias de alumnos
        </h2>
        <p className="mt-1 text-sm text-[#5E5E5E] sm:text-base">
          Lo que cuentan quienes ya cursaron y aplican SQL en su trabajo diario.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((item) => {
          const hasPhoto = isConfigured(item.photoUrl) && !failedPhotoIds[item.id];
          const hasDate = isConfigured(item.date);
          const hasLinkedIn = isConfigured(item.linkedinUrl);

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-[#E0DFDC] bg-white p-6"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  {hasPhoto ? (
                    <img
                      src={item.photoUrl}
                      alt={`Foto de ${item.name}`}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      width={48}
                      height={48}
                      onError={() =>
                        setFailedPhotoIds((prev) => ({ ...prev, [item.id]: true }))
                      }
                      className="h-12 w-12 shrink-0 rounded-full border border-[#E0DFDC] object-cover object-top"
                    />
                  ) : (
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold ${item.avatarBg}`}
                      aria-hidden="true"
                    >
                      {item.initials}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-[#191919]">
                        {item.name}
                      </h3>
                      {hasLinkedIn && (
                        <a
                          href={item.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ver perfil de LinkedIn de ${item.name}`}
                          className="shrink-0 text-[#0A66C2] transition-colors hover:text-[#004182]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-[#5E5E5E]">
                      {item.role} · {item.location}
                    </p>
                  </div>
                </div>

                {isConfigured(item.outcome) && (
                  <p className="mt-4 text-sm font-bold leading-snug text-[#0F172A]">
                    {item.outcome}
                  </p>
                )}

                <blockquote className="mt-2.5 text-sm leading-relaxed text-[#3D3D3D]">
                  “{item.quote}”
                </blockquote>
              </div>

              {hasDate && (
                <p className="mt-5 border-t border-[#ECEBE7] pt-3 text-xs text-[#5E5E5E]">
                  {item.date}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
