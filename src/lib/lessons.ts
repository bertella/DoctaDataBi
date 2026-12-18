import { supabase } from './supabase';

export interface LessonItem {
  id: string;
  moduleNumber: number;
  title: string;
  description: string;
  youtubeId: string | null;
  duration: string | null;
  isFree: boolean;
}

type RawLessonRow = Record<string, unknown>;

function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function toStringValue(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

export function extractYoutubeId(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Accept plain 11-character YouTube IDs or common YouTube URL formats
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0];
      return candidate && /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const vParam = parsed.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const segments = parsed.pathname.split('/').filter(Boolean);
      const embedIdx = segments.findIndex((s) => s === 'embed' || s === 'shorts');
      if (embedIdx !== -1 && segments[embedIdx + 1]) {
        const candidate = segments[embedIdx + 1];
        return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return /^[a-zA-Z0-9_-]{6,20}$/.test(trimmed) ? trimmed : null;
}

function normalizeLesson(row: RawLessonRow, fallbackIndex: number): LessonItem {
  const orderValue =
    toNumber(row.module_number) ??
    toNumber(row.order_index) ??
    toNumber(row.position) ??
    toNumber(row.sort_order) ??
    fallbackIndex + 1;

  const rawId = row.id ?? row.slug ?? `${orderValue}`;
  const title =
    toStringValue(row.title) ??
    toStringValue(row.name) ??
    `Módulo ${orderValue}`;
  const description =
    toStringValue(row.description) ??
    toStringValue(row.summary) ??
    toStringValue(row.content) ??
    '';

  const rawYoutube =
    toStringValue(row.youtube_id) ??
    toStringValue(row.video_id) ??
    toStringValue(row.youtube_url) ??
    toStringValue(row.video_url);

  const duration =
    toStringValue(row.duration) ??
    (toNumber(row.duration_minutes) !== null
      ? `${toNumber(row.duration_minutes)} min`
      : null);

  const explicitFree =
    typeof row.is_free === 'boolean'
      ? row.is_free
      : typeof row.free === 'boolean'
        ? row.free
        : null;

  return {
    id: String(rawId),
    moduleNumber: orderValue,
    title,
    description,
    youtubeId: extractYoutubeId(rawYoutube),
    duration,
    isFree: explicitFree !== null ? explicitFree : orderValue <= 3,
  };
}

export async function fetchLessons(): Promise<{
  lessons: LessonItem[];
  error: string | null;
}> {
  const { data, error } = await supabase.from('lessons').select('*');

  if (error) {
    return {
      lessons: [],
      error:
        'No pudimos cargar el temario en este momento. Intentá nuevamente en unos segundos.',
    };
  }

  const rows = (Array.isArray(data) ? data : []) as RawLessonRow[];
  const normalized = rows
    .map((row, idx) => normalizeLesson(row, idx))
    .sort((a, b) => a.moduleNumber - b.moduleNumber);

  return { lessons: normalized, error: null };
}

export async function checkActiveEnrollment(email: string): Promise<{
  active: boolean;
  error: string | null;
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    return { active: false, error: 'No se encontró el email de la sesión.' };
  }

  const { data, error } = await supabase
    .from('enrollments')
    .select('id, email, status')
    .ilike('email', cleanEmail)
    .eq('status', 'active')
    .limit(1);

  if (error) {
    return {
      active: false,
      error: 'No pudimos verificar tu inscripción. Probá nuevamente en unos instantes.',
    };
  }

  return { active: Array.isArray(data) && data.length > 0, error: null };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email o contraseña incorrectos. Revisá los datos e intentá de nuevo.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Todavía no confirmaste tu email. Revisá tu casilla para activar la cuenta.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Hiciste varios intentos seguidos. Esperá un momento y volvé a intentar.';
  }
  if (lower.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }
  if (lower.includes('user already registered')) {
    return 'Ese email ya tiene una cuenta registrada. Podés iniciar sesión o recuperar tu contraseña.';
  }
  if (lower.includes('new password should be different')) {
    return 'Elegí una contraseña distinta a la anterior.';
  }
  return 'Ocurrió un problema al procesar tu solicitud. Intentá nuevamente.';
}
