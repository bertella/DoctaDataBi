import { createClient } from '@supabase/supabase-js';

const COURSE_SLUG = 'sql-desde-cero';
const DEMO_DURATION_MS = 48 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS_REGEX = /^[+\d\s().-]+$/;
const PASSWORD_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%*';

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

function normalizePhone(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

function isValidPhone(phone: string): boolean {
  if (phone.length < 8 || phone.length > 32) return false;
  if (!PHONE_CHARS_REGEX.test(phone)) return false;
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateTempPassword(length = 16): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let password = '';
  for (let i = 0; i < length; i += 1) {
    password += PASSWORD_ALPHABET[bytes[i] % PASSWORD_ALPHABET.length];
  }
  return password;
}

function getHeaderValue(
  headers: ServerlessRequest['headers'],
  name: string
): string {
  if (!headers) return '';
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      return Array.isArray(value) ? value[0] ?? '' : value ?? '';
    }
  }
  return '';
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function resolveCampusUrl(headers: ServerlessRequest['headers']): string {
  const configuredOrigin =
    getEnv('PUBLIC_APP_URL') || getEnv('APP_URL') || getEnv('SITE_URL');
  if (configuredOrigin && isSafeHttpUrl(configuredOrigin)) {
    return new URL('/campus', configuredOrigin).toString();
  }

  const forwardedHost = getHeaderValue(headers, 'x-forwarded-host');
  const host = (forwardedHost || getHeaderValue(headers, 'host')).split(',')[0].trim();
  const safeHostPattern = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/;
  if (host && safeHostPattern.test(host)) {
    const forwardedProto = getHeaderValue(headers, 'x-forwarded-proto')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = forwardedProto === 'http' ? 'http' : 'https';
    const candidate = `${proto}://${host}/campus`;
    if (isSafeHttpUrl(candidate)) return candidate;
  }

  return 'https://doctadatabi.com/campus';
}

function isDuplicateUserError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('already been registered') ||
    lower.includes('already registered') ||
    lower.includes('already exists') ||
    lower.includes('duplicate')
  );
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método no permitido.' });
  }

  const supabaseUrl = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  const resendApiKey = getEnv('RESEND_API_KEY');
  const resendFromEmail =
    getEnv('RESEND_FROM_EMAIL') || 'DoctaDataBI <onboarding@resend.dev>';

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey) {
    console.error('[api/demo] Missing required server environment variables.', {
      hasSupabaseUrl: Boolean(supabaseUrl),
      hasServiceRoleKey: Boolean(serviceRoleKey),
      hasResendApiKey: Boolean(resendApiKey),
    });
    return res.status(500).json({
      error:
        'El servicio de alta demo no está configurado correctamente en el servidor.',
    });
  }

  if (!isSafeHttpUrl(supabaseUrl)) {
    console.error('[api/demo] Invalid SUPABASE_URL format.');
    return res.status(500).json({
      error:
        'La URL de Supabase configurada en el servidor no es válida.',
    });
  }

  const body = parseRequestBody(req.body);
  const rawEmail = typeof body.email === 'string' ? body.email : '';
  const rawPhone = typeof body.phone === 'string' ? body.phone : '';

  const email = rawEmail.trim().toLowerCase();
  const phone = normalizePhone(rawPhone);

  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      error: 'Ingresá un correo electrónico válido para activar tu demo.',
    });
  }

  if (!phone || !isValidPhone(phone)) {
    return res.status(400).json({
      error:
        'Ingresá un número de teléfono o WhatsApp válido (entre 8 y 15 dígitos).',
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // 1) Reject emails that already have or had access to this course/demo.
  // Columns verified against public.enrollments: id, user_id, email, phone, course_slug, status, expires_at.
  const { data: existingRows, error: lookupError } = await supabaseAdmin
    .from('enrollments')
    .select('id')
    .ilike('email', escapeLikePattern(email))
    .eq('course_slug', COURSE_SLUG)
    .limit(1);

  if (lookupError) {
    console.error('[api/demo] Enrollment lookup failed:', {
      code: lookupError.code || null,
      message: lookupError.message || null,
      details: lookupError.details || null,
      hint: lookupError.hint || null,
    });
    return res.status(500).json({
      error: 'No pudimos verificar tu solicitud. Intentá nuevamente en unos minutos.',
    });
  }

  if (Array.isArray(existingRows) && existingRows.length > 0) {
    return res.status(409).json({
      error: 'Este correo ya tiene o tuvo acceso al curso/demo',
    });
  }

  // 2) Create Supabase Auth user with temporary password and confirmed email.
  const tempPassword = generateTempPassword(16);
  const { data: createdAuth, error: createUserError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
    });

  if (createUserError || !createdAuth?.user?.id) {
    const message = createUserError?.message ?? '';
    if (isDuplicateUserError(message)) {
      return res.status(409).json({
        error: 'Este correo ya tiene o tuvo acceso al curso/demo',
      });
    }
    console.error('[api/demo] Auth user creation failed:', {
      status: createUserError?.status ?? null,
      code: createUserError?.code ?? null,
      message: createUserError?.message ?? null,
    });
    return res.status(500).json({
      error: 'No pudimos crear tu usuario de acceso demo. Intentá nuevamente.',
    });
  }

  const userId = createdAuth.user.id;
  const expiresAt = new Date(Date.now() + DEMO_DURATION_MS).toISOString();

  // 3) Insert 48-hour active demo enrollment.
  const { data: insertedEnrollment, error: insertError } = await supabaseAdmin
    .from('enrollments')
    .insert({
      user_id: userId,
      email,
      phone,
      course_slug: COURSE_SLUG,
      status: 'active',
      expires_at: expiresAt,
    })
    .select('id')
    .single();

  if (insertError) {
    console.error('[api/demo] Enrollment insert failed:', {
      code: insertError.code || null,
      message: insertError.message || null,
      details: insertError.details || null,
      hint: insertError.hint || null,
    });
    await supabaseAdmin.auth.admin.deleteUser(userId);
    if (insertError.code === '23505') {
      return res.status(409).json({
        error: 'Este correo ya tiene o tuvo acceso al curso/demo',
      });
    }
    return res.status(500).json({
      error: 'No pudimos activar tu acceso demo en la base de datos.',
    });
  }

  // 4) Send access credentials email via Resend.
  const campusUrl = resolveCampusUrl(req.headers);
  const safeCampusUrl = escapeHtml(campusUrl);
  const safeEmail = escapeHtml(email);
  const safePassword = escapeHtml(tempPassword);

  const emailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; background-color: #F4F2EE; padding: 32px 16px; color: #191919;">
      <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border: 1px solid #E0DFDC; border-radius: 12px; padding: 32px;">
        <p style="margin: 0 0 8px; font-size: 12px; font-weight: 600; color: #057642;">
          DoctaDataBI · Acceso demo por 48 horas
        </p>
        <h1 style="margin: 0 0 16px; font-size: 24px; line-height: 1.25; color: #191919;">
          ¡Tu demo del campus ya está activa!
        </h1>
        <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.5; color: #4B4B4B;">
          Durante las próximas <strong>48 horas</strong> tenés acceso a los Módulos 01, 02, 03, Consultas Simples con simulador SQL y las guías iniciales.
        </p>
        <div style="background-color: #F8F7F4; border: 1px solid #E0DFDC; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="margin: 0 0 8px; font-size: 14px; color: #191919;">
            <strong>Email:</strong> ${safeEmail}
          </p>
          <p style="margin: 0; font-size: 14px; color: #191919;">
            <strong>Contraseña temporal:</strong> <code style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #EAF3FC; color: #004182; padding: 2px 6px; border-radius: 4px;">${safePassword}</code>
          </p>
        </div>
        <a href="${safeCampusUrl}" style="display: inline-block; background-color: #0A66C2; color: #ffffff; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 24px; border-radius: 9999px;">
          Ingresar al campus
        </a>
        <p style="margin: 24px 0 0; font-size: 12px; line-height: 1.5; color: #5E5E5E;">
          Si el botón no funciona, copiá y pegá este enlace en tu navegador:<br />
          ${safeCampusUrl}
        </p>
      </div>
    </div>
  `.trim();

  const emailText = [
    '¡Tu demo de DoctaDataBI por 48 horas ya está activa!',
    '',
    `Email: ${email}`,
    `Contraseña temporal: ${tempPassword}`,
    `Link al campus: ${campusUrl}`,
    '',
    'Durante las próximas 48 horas podés recorrer los Módulos 01, 02, 03, Consultas Simples y las guías iniciales.',
  ].join('\n');

  try {
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFromEmail,
        to: [email],
        subject: 'Tu acceso demo por 48 horas a DoctaDataBI',
        html: emailHtml,
        text: emailText,
      }),
    });

    if (!resendResponse.ok) {
      console.error('[api/demo] Resend API returned status:', resendResponse.status);
      if (insertedEnrollment?.id) {
        await supabaseAdmin
          .from('enrollments')
          .delete()
          .eq('id', insertedEnrollment.id);
      }
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return res.status(500).json({
        error:
          'No pudimos enviar el correo con tus datos de acceso. Intentá nuevamente en unos minutos.',
      });
    }
  } catch {
    console.error('[api/demo] Resend request failed.');
    if (insertedEnrollment?.id) {
      await supabaseAdmin
        .from('enrollments')
        .delete()
        .eq('id', insertedEnrollment.id);
    }
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return res.status(500).json({
      error:
        'No pudimos enviar el correo con tus datos de acceso. Intentá nuevamente en unos minutos.',
    });
  }

  return res.status(200).json({
    ok: true,
    message: 'Revisá tu correo, te enviamos tu acceso por 48 horas',
  });
}
