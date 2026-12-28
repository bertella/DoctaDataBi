import { supabase } from './supabase';
import { extractYoutubeId } from './youtube';

export { extractYoutubeId } from './youtube';

export interface LessonItem {
  id: string;
  moduleNumber: number;
  moduleTitle: string | null;
  lessonOrder: number;
  orderIndex: number;
  title: string;
  description: string;
  youtubeId: string | null;
  duration: string | null;
  isFree: boolean;
  isDemo: boolean;
  resourcesUrl: string | null;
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

function normalizeLesson(row: RawLessonRow, fallbackIndex: number): LessonItem {
  const moduleNumber =
    toNumber(row.module_number) ??
    toNumber(row.module) ??
    toNumber(row.order_index) ??
    toNumber(row.position) ??
    toNumber(row.sort_order) ??
    fallbackIndex + 1;

  const lessonOrder =
    toNumber(row.lesson_order) ??
    toNumber(row.order_index) ??
    toNumber(row.lesson_number) ??
    toNumber(row.position) ??
    toNumber(row.sort_order) ??
    fallbackIndex + 1;

  const orderIndex = lessonOrder;

  const rawId = row.id ?? row.slug ?? `${moduleNumber}-${lessonOrder}`;
  const title =
    toStringValue(row.title) ??
    toStringValue(row.name) ??
    `Módulo ${moduleNumber}`;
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

  const isDemo = row.is_demo === true;
  const moduleTitle = toStringValue(row.module_title);
  const rawResourcesUrl = toStringValue(row.resources_url);
  const resourcesUrl =
    rawResourcesUrl && isSafeHttpUrl(rawResourcesUrl) ? rawResourcesUrl : null;

  return {
    id: String(rawId),
    moduleNumber,
    moduleTitle,
    lessonOrder,
    orderIndex,
    title,
    description,
    youtubeId: extractYoutubeId(rawYoutube),
    duration,
    isFree: explicitFree !== null ? explicitFree : moduleNumber <= 3,
    isDemo,
    resourcesUrl,
  };
}

/**
 * Deduplicates duplicate rows by primary id so no distinct lesson row
 * returned by public.lessons is ever silently discarded.
 */
function deduplicateLessons(items: LessonItem[]): LessonItem[] {
  const seenIds = new Set<string>();
  const unique: LessonItem[] = [];

  for (const item of items) {
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    unique.push(item);
  }

  return unique;
}

export async function fetchLessons(): Promise<{
  lessons: LessonItem[];
  error: string | null;
}> {
  const { data, error, count, status, statusText } = await supabase
    .from('lessons')
    .select('*', { count: 'exact' })
    .order('module_number', { ascending: true })
    .order('lesson_order', { ascending: true });

  console.log('[campus-debug] public.lessons RAW response:', {
    status,
    statusText,
    count,
    rowsLength: Array.isArray(data) ? data.length : null,
    error,
    data,
  });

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
    .sort((a, b) => {
      if (a.moduleNumber !== b.moduleNumber) {
        return Number(a.moduleNumber) - Number(b.moduleNumber);
      }
      if (a.lessonOrder !== b.lessonOrder) {
        return Number(a.lessonOrder) - Number(b.lessonOrder);
      }
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    });

  const deduplicated = deduplicateLessons(normalized);
  const perModule = deduplicated.reduce<Record<number, number>>((acc, lesson) => {
    acc[lesson.moduleNumber] = (acc[lesson.moduleNumber] ?? 0) + 1;
    return acc;
  }, {});
  console.log('[campus-debug] public.lessons NORMALIZED:', {
    supabaseCount: count,
    rawRowsLength: rows.length,
    normalizedLength: normalized.length,
    deduplicatedLength: deduplicated.length,
    perModule,
  });

  return { lessons: deduplicated, error: null };
}

export const COURSE_SLUG = 'sql-desde-cero';

export interface EnrollmentStatus {
  active: boolean;
  expired: boolean;
  isDemo: boolean;
  expiresAt: string | null;
  phone: string | null;
  courseSlug: string | null;
  error: string | null;
}

interface RawEnrollmentRow {
  id?: unknown;
  user_id?: unknown;
  email?: unknown;
  phone?: unknown;
  course_slug?: unknown;
  status?: unknown;
  expires_at?: unknown;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function parseTimestampMs(raw: string): number {
  const trimmed = raw.trim();
  const direct = Date.parse(trimmed);
  if (!Number.isNaN(direct)) return direct;
  // Normalize Postgres space-separated timestamps (e.g. "2026-12-29 12:00:00+00")
  return Date.parse(trimmed.replace(' ', 'T'));
}

export async function checkActiveEnrollment(
  email: string,
  userId?: string
): Promise<EnrollmentStatus> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanUserId = userId?.trim() ?? '';

  if (!cleanEmail && !cleanUserId) {
    return {
      active: false,
      expired: false,
      isDemo: false,
      expiresAt: null,
      phone: null,
      courseSlug: null,
      error: 'No se encontró el usuario de la sesión.',
    };
  }

  const selectCols = 'id, user_id, email, phone, course_slug, status, expires_at';
  const collectedRows: RawEnrollmentRow[] = [];
  const seenRowKeys = new Set<string>();
  let lastError: unknown = null;

  const pushRows = (incoming: RawEnrollmentRow[]) => {
    for (const row of incoming) {
      const key =
        row.id !== undefined && row.id !== null
          ? `id:${String(row.id)}`
          : `fallback:${String(row.user_id ?? '')}:${String(row.email ?? '')}:${String(row.course_slug ?? '')}:${String(row.expires_at ?? '')}`;
      if (seenRowKeys.has(key)) continue;
      seenRowKeys.add(key);
      collectedRows.push(row);
    }
  };

  if (cleanUserId && UUID_REGEX.test(cleanUserId)) {
    const byUser = await supabase
      .from('enrollments')
      .select(selectCols)
      .eq('user_id', cleanUserId)
      .eq('status', 'active');

    console.log('[campus-debug] public.enrollments by user_id RAW:', {
      cleanUserId,
      status: byUser.status,
      statusText: byUser.statusText,
      data: byUser.data,
      error: byUser.error,
    });

    if (byUser.error) {
      lastError = byUser.error;
    } else if (Array.isArray(byUser.data)) {
      pushRows(byUser.data as RawEnrollmentRow[]);
    }
  }

  if (cleanEmail) {
    const byEmail = await supabase
      .from('enrollments')
      .select(selectCols)
      .ilike('email', cleanEmail)
      .eq('status', 'active');

    console.log('[campus-debug] public.enrollments by email RAW:', {
      cleanEmail,
      status: byEmail.status,
      statusText: byEmail.statusText,
      data: byEmail.data,
      error: byEmail.error,
    });

    if (byEmail.error) {
      lastError = byEmail.error;
    } else if (Array.isArray(byEmail.data)) {
      pushRows(byEmail.data as RawEnrollmentRow[]);
    }
  }

  if (collectedRows.length === 0) {
    const unfiltered = await supabase
      .from('enrollments')
      .select('*', { count: 'exact' });
    console.log('[campus-debug] public.enrollments UNFILTERED diagnostic RAW:', {
      status: unfiltered.status,
      statusText: unfiltered.statusText,
      count: unfiltered.count,
      data: unfiltered.data,
      error: unfiltered.error,
    });
  }

  if (collectedRows.length === 0 && lastError) {
    console.log('[campus-debug] checkActiveEnrollment error:', lastError);
    return {
      active: false,
      expired: false,
      isDemo: false,
      expiresAt: null,
      phone: null,
      courseSlug: null,
      error:
        'No pudimos verificar tu inscripción. Probá nuevamente en unos instantes.',
    };
  }

  // Prefer rows matching 'sql-desde-cero' (case/whitespace-insensitive),
  // falling back to all active rows if course_slug is null/empty or legacy.
  const matchingCourseRows = collectedRows.filter((row) => {
    const slug = toStringValue(row.course_slug)?.toLowerCase();
    return slug === COURSE_SLUG;
  });
  const candidateRows =
    matchingCourseRows.length > 0 ? matchingCourseRows : collectedRows;

  console.log('[campus-debug] public.enrollments collected/candidate:', {
    collectedRows,
    matchingCourseRows,
    candidateRows,
  });

  if (candidateRows.length === 0) {
    console.log('[campus-debug] checkActiveEnrollment: no active rows found', {
      cleanEmail,
      cleanUserId,
    });
    return {
      active: false,
      expired: false,
      isDemo: false,
      expiresAt: null,
      phone: null,
      courseSlug: null,
      error: null,
    };
  }

  // If the user has at least one active lifetime enrollment (expires_at IS NULL),
  // prioritize it over any previous or concurrent demo enrollment row.
  const lifetimeRow = candidateRows.find(
    (row) =>
      row.expires_at === null ||
      row.expires_at === undefined ||
      row.expires_at === ''
  );

  if (lifetimeRow) {
    const result: EnrollmentStatus = {
      active: true,
      expired: false,
      isDemo: false,
      expiresAt: null,
      phone: toStringValue(lifetimeRow.phone),
      courseSlug: toStringValue(lifetimeRow.course_slug),
      error: null,
    };
    console.log('[campus-debug] checkActiveEnrollment lifetime:', {
      matchedRows: collectedRows.length,
      candidateRows: candidateRows.length,
      result,
    });
    return result;
  }

  // Otherwise choose the active demo enrollment with the latest expires_at timestamp.
  let latestRow: RawEnrollmentRow | null = null;
  let latestExpiresAt: string | null = null;
  let latestMs = -Infinity;

  for (const row of candidateRows) {
    if (typeof row.expires_at !== 'string') continue;
    const ms = parseTimestampMs(row.expires_at);
    if (Number.isNaN(ms)) continue;
    if (ms > latestMs) {
      latestMs = ms;
      latestExpiresAt = row.expires_at;
      latestRow = row;
    }
  }

  if (!latestExpiresAt || !latestRow) {
    console.log('[campus-debug] checkActiveEnrollment: invalid expires_at rows', {
      candidateRows,
    });
    return {
      active: false,
      expired: false,
      isDemo: false,
      expiresAt: null,
      phone: null,
      courseSlug: null,
      error: null,
    };
  }

  const isExpired = latestMs <= Date.now();
  const result: EnrollmentStatus = {
    active: !isExpired,
    expired: isExpired,
    isDemo: true,
    expiresAt: latestExpiresAt,
    phone: toStringValue(latestRow.phone),
    courseSlug: toStringValue(latestRow.course_slug),
    error: null,
  };
  console.log('[campus-debug] checkActiveEnrollment demo:', {
    matchedRows: collectedRows.length,
    candidateRows: candidateRows.length,
    result,
  });
  return result;
}

function getProgressStorageKey(identifier: string): string {
  return `doctadatabi_completed_lessons_${identifier.trim().toLowerCase()}`;
}

export function readLocalLessonProgress(userId: string, email: string): string[] {
  const keys = [
    userId ? getProgressStorageKey(userId) : null,
    email ? getProgressStorageKey(email) : null,
  ].filter((k): k is string => Boolean(k));

  const merged = new Set<string>();
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (typeof item === 'string' && item.trim().length > 0) {
            merged.add(item);
          }
        }
      }
    } catch {
      // Ignore invalid JSON or storage restrictions
    }
  }
  return Array.from(merged);
}

function writeLocalLessonProgress(
  userId: string,
  email: string,
  completedIds: string[]
): void {
  const payload = JSON.stringify(Array.from(new Set(completedIds)));
  const key = userId
    ? getProgressStorageKey(userId)
    : getProgressStorageKey(email);
  try {
    localStorage.setItem(key, payload);
  } catch {
    // Ignore storage quota errors
  }
}

export function isMissingProgressTableError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const code = (error.code ?? '').toUpperCase();
  const message = (error.message ?? '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    message.includes('lesson_progress') && message.includes('does not exist') ||
    message.includes('could not find the table')
  );
}

export async function fetchUserLessonProgress(
  userId: string,
  email: string
): Promise<{
  completedIds: string[];
  syncedWithSupabase: boolean;
  missingTable: boolean;
}> {
  const localIds = readLocalLessonProgress(userId, email);

  if (!userId) {
    return {
      completedIds: localIds,
      syncedWithSupabase: false,
      missingTable: false,
    };
  }

  const { data, error } = await supabase
    .from('lesson_progress')
    .select('lesson_id')
    .eq('user_id', userId);

  if (error) {
    return {
      completedIds: localIds,
      syncedWithSupabase: false,
      missingTable: isMissingProgressTableError(error),
    };
  }

  const remoteIds = (Array.isArray(data) ? data : [])
    .map((row) =>
      row && typeof row === 'object' && 'lesson_id' in row
        ? String((row as { lesson_id: unknown }).lesson_id)
        : ''
    )
    .filter((id) => id.length > 0);

  // If the student had local progress before migrating to Supabase, keep remote as primary
  // and union any cached entries? Wait: keeping remote as source of truth ensures unmarking syncs across devices.
  const resolvedIds =
    remoteIds.length > 0 || localIds.length === 0 ? remoteIds : localIds;

  writeLocalLessonProgress(userId, email, resolvedIds);

  return {
    completedIds: resolvedIds,
    syncedWithSupabase: true,
    missingTable: false,
  };
}

export async function persistLessonProgress(params: {
  userId: string;
  email: string;
  lessonId: string;
  completed: boolean;
  nextCompletedIds: string[];
}): Promise<{
  syncedWithSupabase: boolean;
  missingTable: boolean;
  error: string | null;
}> {
  const { userId, email, lessonId, completed, nextCompletedIds } = params;

  // Always update local cache immediately so progress survives refreshes even offline
  writeLocalLessonProgress(userId, email, nextCompletedIds);

  if (!userId) {
    return { syncedWithSupabase: false, missingTable: false, error: null };
  }

  if (completed) {
    const { error } = await supabase.from('lesson_progress').upsert(
      {
        user_id: userId,
        lesson_id: lessonId,
        completed_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,lesson_id' }
    );

    if (error) {
      return {
        syncedWithSupabase: false,
        missingTable: isMissingProgressTableError(error),
        error: isMissingProgressTableError(error)
          ? null
          : 'Guardamos tu progreso localmente, pero no pudimos sincronizarlo con el servidor.',
      };
    }

    return { syncedWithSupabase: true, missingTable: false, error: null };
  }

  const { error } = await supabase
    .from('lesson_progress')
    .delete()
    .eq('user_id', userId)
    .eq('lesson_id', lessonId);

  if (error) {
    return {
      syncedWithSupabase: false,
      missingTable: isMissingProgressTableError(error),
      error: isMissingProgressTableError(error)
        ? null
        : 'Actualizamos tu progreso localmente, pero no pudimos sincronizarlo con el servidor.',
    };
  }

  return { syncedWithSupabase: true, missingTable: false, error: null };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function normalizePhone(phone: string): string {
  return phone.trim().replace(/\s+/g, ' ');
}

export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  if (!/^[+\d\s().-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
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
