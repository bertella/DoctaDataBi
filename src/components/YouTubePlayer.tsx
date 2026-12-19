import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import {
  buildYoutubeNoCookieEmbedUrl,
  extractYoutubeId,
  getYoutubeErrorMessage,
  loadYouTubeIframeApi,
  type YouTubePlayerInstance,
} from '../lib/youtube';

interface YouTubePlayerProps {
  videoIdOrUrl: string | null;
  title: string;
  isCompleted: boolean;
  onEnded: () => void;
  onManualMarkCompleted: () => void;
}

export function YouTubePlayer({
  videoIdOrUrl,
  title,
  isCompleted,
  onEnded,
  onManualMarkCompleted,
}: YouTubePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const onEndedRef = useRef(onEnded);
  const endedTriggeredRef = useRef(false);

  const [embedError, setEmbedError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  const videoId = useMemo(() => extractYoutubeId(videoIdOrUrl), [videoIdOrUrl]);
  const embedUrl = useMemo(
    () =>
      videoId
        ? buildYoutubeNoCookieEmbedUrl(videoId, { enableJsApi: true })
        : null,
    [videoId]
  );

  // Reset per-video state when switching lessons or retrying
  useEffect(() => {
    endedTriggeredRef.current = false;
    setEmbedError(null);
  }, [videoId, reloadNonce]);

  // Attach YouTube IFrame Player API to the youtube-nocookie iframe to listen for ENDED & onError
  useEffect(() => {
    const iframeEl = iframeRef.current;
    if (!embedUrl || !videoId || !iframeEl) return;

    let cancelled = false;

    const cleanupPlayer = () => {
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore YouTube teardown errors when unmounting quickly
        }
        playerRef.current = null;
      }
    };

    void loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !iframeRef.current) return;

        cleanupPlayer();

        const endedState = YT.PlayerState?.ENDED ?? 0;

        playerRef.current = new YT.Player(iframeRef.current, {
          host: 'https://www.youtube-nocookie.com',
          events: {
            onStateChange: (event) => {
              if (cancelled) return;
              if (event.data === endedState && !endedTriggeredRef.current) {
                endedTriggeredRef.current = true;
                onEndedRef.current();
              }
            },
            onError: (event) => {
              if (cancelled) return;
              setEmbedError(getYoutubeErrorMessage(event.data));
            },
          },
        });
      })
      .catch(() => {
        // If the JS API script is blocked by an extension/network policy,
        // the iframe still plays normally and the manual button remains available.
      });

    return () => {
      cancelled = true;
      cleanupPlayer();
    };
  }, [embedUrl, videoId, reloadNonce]);

  if (!embedUrl || !videoId) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center rounded-xl border border-[#E0DFDC] bg-white px-6 text-center text-[#5E5E5E]">
        <AlertCircle className="h-7 w-7 text-amber-600" />
        <p className="mt-3 text-base font-semibold text-[#191919]">
          Esta clase todavía no tiene un video válido asignado
        </p>
        <p className="mt-1 max-w-md text-sm text-[#5E5E5E]">
          Revisá que la lección tenga un ID o URL de YouTube válido (watch?v=, youtu.be/ o embed/). Mientras tanto podés marcarla manualmente.
        </p>
        {!isCompleted && (
          <button
            type="button"
            onClick={onManualMarkCompleted}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Marcar como vista</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E0DFDC] bg-black shadow-sm">
      <div className="relative aspect-video w-full">
        <iframe
          key={`${videoId}-${reloadNonce}`}
          ref={iframeRef}
          className="h-full w-full"
          src={embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />

        {embedError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/95 px-6 text-center">
            <AlertCircle className="h-8 w-8 text-amber-600" />
            <p className="mt-3 text-base font-semibold text-[#191919]">
              No se pudo reproducir el video integrado
            </p>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#5E5E5E]">
              {embedError} Si ya revisaste la clase, podés marcarla manualmente como vista.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex items-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Reintentar carga</span>
              </button>
              {!isCompleted && (
                <button
                  type="button"
                  onClick={onManualMarkCompleted}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Marcar como vista</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
