import { useEffect, useMemo } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { LessonItem } from '../lib/lessons';
import { buildYoutubeNoCookieEmbedUrl } from '../lib/youtube';

interface VideoModalProps {
  lesson: LessonItem | null;
  onClose: () => void;
  onBuyClick: () => void;
}

export function VideoModal({ lesson, onClose, onBuyClick }: VideoModalProps) {
  useEffect(() => {
    if (!lesson) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [lesson, onClose]);

  const embedUrl = useMemo(
    () =>
      lesson?.youtubeId
        ? buildYoutubeNoCookieEmbedUrl(lesson.youtubeId, { enableJsApi: true })
        : null,
    [lesson?.youtubeId]
  );

  if (!lesson) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-xl border border-[#E0DFDC] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E0DFDC] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#5E5E5E]">
              <span className="font-mono font-medium text-[#057642] tabular-nums">
                Módulo {String(lesson.moduleNumber).padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#057642]">Clase gratis</span>
              {lesson.duration && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{lesson.duration}</span>
                </>
              )}
            </div>
            <h2
              id="video-modal-title"
              className="mt-1 truncate text-lg font-semibold text-[#191919] sm:text-xl"
            >
              {lesson.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar reproductor de video"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          {embedUrl ? (
            <iframe
              className="h-full w-full"
              src={embedUrl}
              title={lesson.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center bg-[#F8F7F4] px-6 text-center text-[#5E5E5E]">
              <p className="text-base font-medium text-[#191919]">
                El video de esta clase se está cargando
              </p>
              <p className="mt-1 max-w-md text-sm">
                Todavía no hay un enlace de YouTube configurado para este módulo.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 border-t border-[#E0DFDC] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-[#5E5E5E] sm:max-w-lg">
            {lesson.description ||
              '¿Te sirvió esta clase? Accedé a los 16 módulos completos (90% práctico) con un solo pago.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onBuyClick();
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
          >
            <span>Desbloquear curso completo</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
