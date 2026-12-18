export interface YouTubePlayerEvent {
  data: number;
  target: YouTubePlayerInstance;
}

export interface YouTubePlayerInstance {
  destroy: () => void;
  getPlayerState?: () => number;
}

export interface YouTubePlayerOptions {
  host?: string;
  events?: {
    onReady?: (event: YouTubePlayerEvent) => void;
    onStateChange?: (event: YouTubePlayerEvent) => void;
    onError?: (event: YouTubePlayerEvent) => void;
  };
}

export interface YouTubeNamespace {
  Player: new (
    elementIdOrNode: string | HTMLElement,
    options: YouTubePlayerOptions
  ) => YouTubePlayerInstance;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a clean 11-character YouTube video ID from:
 * - plain ID (e.g. "dQw4w9WgXcQ")
 * - watch URL (https://www.youtube.com/watch?v=...)
 * - short URL (https://youtu.be/...)
 * - embed URL (https://www.youtube.com/embed/... or youtube-nocookie.com/embed/...)
 * - shorts / live URLs
 */
export function extractYoutubeId(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_PATTERN.test(trimmed)) {
    return trimmed;
  }

  // Handle protocol-relative or missing-scheme URLs like "youtu.be/abc..." or "youtube.com/watch?v=..."
  const normalizedUrl = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.startsWith('//')
      ? `https:${trimmed}`
      : /^(?:www\.|m\.)?(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(trimmed)
        ? `https://${trimmed}`
        : null;

  if (normalizedUrl) {
    try {
      const parsed = new URL(normalizedUrl);
      const host = parsed.hostname.toLowerCase().replace(/^(?:www|m)\./, '');

      if (host === 'youtu.be') {
        const candidate = parsed.pathname.split('/').filter(Boolean)[0];
        return candidate && YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
      }

      if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        const vParam = parsed.searchParams.get('v');
        if (vParam && YOUTUBE_ID_PATTERN.test(vParam)) {
          return vParam;
        }

        const segments = parsed.pathname.split('/').filter(Boolean);
        const markerIndex = segments.findIndex(
          (segment) =>
            segment === 'embed' ||
            segment === 'shorts' ||
            segment === 'live' ||
            segment === 'v'
        );
        if (markerIndex !== -1 && segments[markerIndex + 1]) {
          const candidate = segments[markerIndex + 1];
          return YOUTUBE_ID_PATTERN.test(candidate) ? candidate : null;
        }
      }
    } catch {
      return null;
    }
  }

  return null;
}

export interface EmbedUrlOptions {
  enableJsApi?: boolean;
  origin?: string;
}

/**
 * Builds a privacy-enhanced youtube-nocookie embed URL with enablejsapi=1&rel=0.
 */
export function buildYoutubeNoCookieEmbedUrl(
  rawOrId: string | null | undefined,
  options: EmbedUrlOptions = {}
): string | null {
  const videoId = extractYoutubeId(rawOrId);
  if (!videoId) return null;

  const params = new URLSearchParams({
    enablejsapi: options.enableJsApi === false ? '0' : '1',
    rel: '0',
    modestbranding: '1',
  });

  const resolvedOrigin =
    options.origin ??
    (typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : undefined);

  if (resolvedOrigin && resolvedOrigin !== 'null') {
    params.set('origin', resolvedOrigin);
  }

  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function getYoutubeErrorMessage(errorCode: number): string {
  switch (errorCode) {
    case 2:
      return 'El identificador de video de YouTube no es válido.';
    case 5:
      return 'Este video no se puede reproducir en el reproductor integrado.';
    case 100:
      return 'El video fue eliminado o está configurado como privado en YouTube.';
    case 101:
    case 150:
      return 'El propietario deshabilitó la inserción de este video o tiene restricciones de acceso.';
    default:
      return 'No pudimos cargar este video dentro de la página.';
  }
}

let apiLoaderPromise: Promise<YouTubeNamespace> | null = null;

/**
 * Loads the YouTube IFrame Player API once and resolves with window.YT.
 */
export function loadYouTubeIframeApi(): Promise<YouTubeNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube IFrame API requiere navegador.'));
  }

  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }

  if (apiLoaderPromise) {
    return apiLoaderPromise;
  }

  apiLoaderPromise = new Promise<YouTubeNamespace>((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      apiLoaderPromise = null;
      reject(new Error('Tiempo de espera agotado al cargar la API de YouTube.'));
    }, 10000);

    const finishResolve = () => {
      window.clearTimeout(timeoutId);
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        apiLoaderPromise = null;
        reject(new Error('La API de YouTube no se inicializó correctamente.'));
      }
    };

    const existingCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof existingCallback === 'function') {
        existingCallback();
      }
      finishResolve();
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timeoutId);
        apiLoaderPromise = null;
        reject(new Error('No se pudo descargar la API de YouTube.'));
      };
      document.head.appendChild(script);
    } else if (window.YT?.Player) {
      finishResolve();
    }
  });

  return apiLoaderPromise;
}
