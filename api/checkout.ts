const COURSE_ITEM_ID = 'sql-desde-cero';
const COURSE_TITLE =
  'Curso de SQL desde cero (16 módulos · 90% práctico) — DoctaDataBI';
const COURSE_PRICE_ARS = 14900;
const COURSE_CURRENCY = 'ARS';
const DEFAULT_APP_URL = 'https://doctadatabi.vercel.app';
const MP_PREFERENCES_ENDPOINT = 'https://api.mercadopago.com/checkout/preferences';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface ServerlessRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface MercadoPagoPreferenceResponse {
  id?: string;
  init_point?: string;
  sandbox_init_point?: string;
  message?: string;
  error?: string;
  status?: number;
}

function getEnv(name: string): string {
  const proc = (
    globalThis as {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process;
  return proc?.env?.[name]?.trim() ?? '';
}

function parseRequestBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  if (typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  return {};
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isMercadoPagoCheckoutUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'mercadopago.com' ||
      host.endsWith('.mercadopago.com') ||
      host.endsWith('.mercadopago.com.ar') ||
      host === 'mercadopago.com.ar' ||
      host.endsWith('.mercadolibre.com') ||
      host.endsWith('.mercadolibre.com.ar')
    );
  } catch {
    return false;
  }
}

function resolveAppOrigin(): string {
  const configured = getEnv('MP_APP_URL') || getEnv('PUBLIC_APP_URL');
  if (configured && isSafeHttpsUrl(configured)) {
    return new URL(configured).origin;
  }
  return DEFAULT_APP_URL;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  const accessToken = getEnv('MP_ACCESS_TOKEN');
  if (!accessToken) {
    console.error('[api/checkout] Missing MP_ACCESS_TOKEN environment variable.');
    return res.status(500).json({
      error: 'El servicio de pago no está configurado correctamente en el servidor.',
    });
  }

  const body = parseRequestBody(req.body);
  const rawEmail = typeof body.email === 'string' ? body.email : '';
  const email = rawEmail.trim().toLowerCase();

  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      error: 'Ingresá un correo electrónico válido para continuar al pago.',
    });
  }

  const isSandbox = getEnv('MP_SANDBOX').toLowerCase() === 'true';
  const appOrigin = resolveAppOrigin();
  const notificationUrl = getEnv('MP_NOTIFICATION_URL');

  const preferencePayload: Record<string, unknown> = {
    items: [
      {
        id: COURSE_ITEM_ID,
        title: COURSE_TITLE,
        quantity: 1,
        currency_id: COURSE_CURRENCY,
        unit_price: COURSE_PRICE_ARS,
      },
    ],
    payer: {
      email,
    },
    external_reference: email,
    back_urls: {
      success: `${appOrigin}/?pago=ok`,
      failure: `${appOrigin}/?pago=error`,
      pending: `${appOrigin}/?pago=pendiente`,
    },
    auto_return: 'approved',
    statement_descriptor: 'DOCTADATABI',
  };

  if (notificationUrl && isSafeHttpsUrl(notificationUrl)) {
    preferencePayload.notification_url = notificationUrl;
  }

  try {
    const mpResponse = await fetch(MP_PREFERENCES_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(preferencePayload),
    });

    const data = (await mpResponse
      .json()
      .catch(() => ({}))) as MercadoPagoPreferenceResponse;

    if (!mpResponse.ok) {
      console.error('[api/checkout] Mercado Pago API error:', {
        status: mpResponse.status,
        error: data.error ?? null,
        message: data.message ?? null,
      });
      return res.status(502).json({
        error: 'No pudimos generar el link de pago en Mercado Pago. Intentá nuevamente.',
      });
    }

    const initPoint =
      typeof data.init_point === 'string' && isMercadoPagoCheckoutUrl(data.init_point)
        ? data.init_point
        : undefined;
    const sandboxInitPoint =
      typeof data.sandbox_init_point === 'string' &&
      isMercadoPagoCheckoutUrl(data.sandbox_init_point)
        ? data.sandbox_init_point
        : undefined;

    if (isSandbox) {
      if (!sandboxInitPoint) {
        console.error('[api/checkout] Sandbox mode enabled but missing valid sandbox_init_point.');
        return res.status(502).json({
          error: 'Mercado Pago no devolvió una URL de prueba válida.',
        });
      }
      return res.status(200).json({
        preference_id: data.id,
        sandbox_init_point: sandboxInitPoint,
        mode: 'sandbox',
      });
    }

    if (!initPoint) {
      console.error('[api/checkout] Missing valid init_point from Mercado Pago.');
      return res.status(502).json({
        error: 'Mercado Pago no devolvió una URL de pago válida.',
      });
    }

    return res.status(200).json({
      preference_id: data.id,
      init_point: initPoint,
      mode: 'production',
    });
  } catch {
    console.error('[api/checkout] Network error contacting Mercado Pago.');
    return res.status(502).json({
      error: 'No pudimos conectar con Mercado Pago. Intentá nuevamente en unos segundos.',
    });
  }
}
