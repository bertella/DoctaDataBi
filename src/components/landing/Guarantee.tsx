import { useState } from 'react';
import { Play, ShieldCheck } from 'lucide-react';
import {
  LANDING_CONFIG,
  isConfigured,
  isGuaranteeVisible,
  isSampleLessonVisible,
} from '../../config/landing';
import { trackEvent } from '../../lib/analytics';

export function Guarantee() {
  const showGuarantee = isGuaranteeVisible();
  const showSample = isSampleLessonVisible();
  const [videoLoaded, setVideoLoaded] = useState(false);

  if (!showGuarantee && !showSample) return null;

  const { guarantee, sampleLesson } = LANDING_CONFIG;

  function handlePlaySample() {
    trackEvent('sample_lesson_play', { title: sampleLesson.title });
    setVideoLoaded(true);
  }

  return (
    <section
      id="garantia-muestra"
      className="scroll-mt-20 rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-8 lg:p-10"
    >
      <div
        className={`grid gap-8 ${
          showGuarantee && showSample ? 'lg:grid-cols-12 lg:items-center' : ''
        }`}
      >
        {showGuarantee && (
          <div className={showSample ? 'lg:col-span-5' : 'max-w-2xl'}>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-[#057642]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#0F172A]">
              {isConfigured(guarantee.title)
                ? guarantee.title
                : `Garantía de ${guarantee.days} días`}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5E5E5E] sm:text-base">
              {guarantee.description}
            </p>
          </div>
        )}

        {showSample && (
          <div className={showGuarantee ? 'lg:col-span-7' : 'max-w-3xl'}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#0A66C2]">Clase de muestra</p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl">
                  {sampleLesson.title}
                </h2>
              </div>
              {isConfigured(sampleLesson.duration) && (
                <span className="font-mono text-xs text-[#5E5E5E] tabular-nums">
                  {sampleLesson.duration}
                </span>
              )}
            </div>

            {isConfigured(sampleLesson.description) && (
              <p className="mb-4 text-sm leading-relaxed text-[#5E5E5E]">
                {sampleLesson.description}
              </p>
            )}

            <div className="relative aspect-video overflow-hidden rounded-lg border border-[#E0DFDC] bg-[#0F172A]">
              {videoLoaded ? (
                <iframe
                  src={sampleLesson.embedUrl}
                  title={sampleLesson.title}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <button
                  type="button"
                  onClick={handlePlaySample}
                  aria-label={`Reproducir clase de muestra: ${sampleLesson.title}`}
                  className="group relative flex h-full w-full cursor-pointer items-center justify-center"
                >
                  {isConfigured(sampleLesson.thumbnailUrl) && (
                    <img
                      src={sampleLesson.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover opacity-70 transition-opacity group-hover:opacity-85"
                    />
                  )}
                  <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#0A66C2] text-white shadow-lg transition-transform group-hover:scale-105 group-hover:bg-[#004182]">
                    <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
