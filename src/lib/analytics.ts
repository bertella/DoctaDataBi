/**
 * Capa liviana de analítica para la landing principal de DoctaDataBI.
 *
 * Cómo conectar Google Analytics 4 (GA4) o Meta Pixel / GTM:
 * 1. Pegá tu snippet de GTM / gtag.js en `index.html` dentro de `<head>`:
 *    - GA4: reemplazá `G-XXXXXXXXXX` por tu Measurement ID.
 *    - GTM: reemplazá `GTM-XXXXXXX` por tu Container ID.
 *    - Plausible: agregá el script con `data-domain="tudominio.com"`.
 * 2. Esta función detecta automáticamente `window.dataLayer`, `window.gtag`
 *    y `window.plausible`. Si ninguno está cargado, no genera errores.
 */

export type AnalyticsEventName =
  | 'cta_click'
  | 'checkout_start'
  | 'faq_open'
  | 'module_open'
  | 'login_click'
  | 'sample_lesson_play'
  | 'scroll_depth';

export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

interface AnalyticsWindow extends Window {
  dataLayer?: Array<Record<string, unknown>>;
  gtag?: (command: 'event', eventName: string, params?: AnalyticsParams) => void;
  plausible?: (eventName: string, options?: { props?: AnalyticsParams }) => void;
}

export function trackEvent(name: AnalyticsEventName, params: AnalyticsParams = {}): void {
  if (typeof window === 'undefined') return;

  const w = window as AnalyticsWindow;

  try {
    if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({ event: name, ...params });
    }
    if (typeof w.gtag === 'function') {
      w.gtag('event', name, params);
    }
    if (typeof w.plausible === 'function') {
      w.plausible(name, { props: params });
    }
    if (import.meta.env.DEV) {
      console.debug('[analytics]', name, params);
    }
  } catch {
    // Nunca interrumpir la navegación o la compra por errores de tracking.
  }
}
