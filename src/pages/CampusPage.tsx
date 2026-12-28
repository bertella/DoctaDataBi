import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileCode2,
  Loader2,
  Lock,
  LockOpen,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Play,
  RefreshCw,
  Table2,
  Terminal,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  checkActiveEnrollment,
  fetchLessons,
  fetchUserLessonProgress,
  isSafeHttpUrl,
  persistLessonProgress,
  type LessonItem,
} from '../lib/lessons';
import { LANDING_CONFIG, formatARS, isConfigured } from '../config/landing';
import { CheckoutModal } from '../components/CheckoutModal';
import { YouTubePlayer } from '../components/YouTubePlayer';
import { BrandWordmark } from '../components/BrandWordmark';
import { CertificateModal } from '../components/CertificateModal';
import { TiendaDerDiagram } from '../components/TiendaDerDiagram';
import { buildYoutubeNoCookieEmbedUrl } from '../lib/youtube';
import {
  TIENDA_MYSQL_INSERT_FILENAME,
  TIENDA_MYSQL_INSERT_SCRIPT,
  TIENDA_MYSQL_INSERT_URL,
  TIENDA_MYSQL_SCRIPT_FILENAME,
  TIENDA_MYSQL_SCRIPT_URL,
  TIENDA_MYSQL_SQL_SCRIPT,
} from '../lib/tiendaMysqlScript';
import { OPERATOR_LESSONS } from '../lib/sqlSimulator/operatorLessonsContent';
import { GROUPING_LESSONS } from '../lib/sqlSimulator/groupingLessonsContent';
import { JOINS_LESSONS } from '../lib/sqlSimulator/joinsLessonsContent';
import { SUBQUERIES_LESSONS } from '../lib/sqlSimulator/subqueriesLessonsContent';
import { DML_LESSONS } from '../lib/sqlSimulator/dmlLessonsContent';
import { DDL_LESSONS } from '../lib/sqlSimulator/ddlLessonsContent';
import {
  FUNCTIONS_CATEGORIES,
  FUNCTIONS_LESSONS,
  type FunctionsCategoryKey,
} from '../lib/sqlSimulator/functionsLessonsContent';
import { VIEWS_LESSONS } from '../lib/sqlSimulator/viewsLessonsContent';
import { PROCEDURES_LESSONS } from '../lib/sqlSimulator/proceduresLessonsContent';
import { STORED_FUNCTIONS_LESSONS } from '../lib/sqlSimulator/storedFunctionsLessonsContent';
import { TRIGGERS_LESSONS } from '../lib/sqlSimulator/triggersLessonsContent';

const WORKBENCH_CANVA_EMBED_URL =
  'https://www.canva.com/design/DAHeLjMgiec/2QJGvzxiGWYCQYUunfu3YA/view?embed';
const WORKBENCH_CANVA_PUBLIC_URL = 'https://canva.link/2635gq4l9sap4wb';
const CREATE_INSERT_VIDEO_URL =
  'https://youtu.be/-n44Klubfb0?si=qMoC9npXQflguQTe';
const CREATE_INSERT_VIDEO_EMBED_URL =
  buildYoutubeNoCookieEmbedUrl(CREATE_INSERT_VIDEO_URL, {
    enableJsApi: false,
  }) ?? 'https://www.youtube-nocookie.com/embed/-n44Klubfb0?rel=0&modestbranding=1';

const MYSQL_DOWNLOAD_LINKS = [
  {
    title: 'MySQL Workbench (Windows / macOS / Linux)',
    description:
      'Interfaz visual oficial (MSI para Windows, DMG para macOS Intel y Apple Silicon) para ejecutar consultas y gestionar tus bases.',
    href: 'https://dev.mysql.com/downloads/workbench/',
  },
  {
    title: 'MySQL Installer para Windows (todo en uno)',
    description:
      'Opción más cómoda en Windows: te permite instalar MySQL Server y MySQL Workbench desde un solo asistente.',
    href: 'https://dev.mysql.com/downloads/installer/',
  },
  {
    title: 'MySQL Community Server',
    description:
      'Motor de base de datos oficial para macOS (DMG), Windows y Linux si necesitás instalar el servidor por separado.',
    href: 'https://dev.mysql.com/downloads/mysql/',
  },
  {
    title: 'Centro de descargas oficiales de MySQL',
    description:
      'Listado completo de instaladores y versiones comunitarias gratuitas en dev.mysql.com.',
    href: 'https://dev.mysql.com/downloads/',
  },
];

type CampusSection =
  | 'lesson'
  | 'workbench-setup'
  | 'database-guide'
  | 'sql-script'
  | 'insert-script';

const METHODOLOGY_STEPS = [
  {
    number: '01',
    title: 'Creás el entorno desde cero',
    description:
      'Cargás la base tienda_mysql en MySQL Workbench tabla por tabla, con los datos de ejemplo ya incluidos para empezar a practicar enseguida.',
  },
  {
    number: '02',
    title: 'Entendés cada tabla y relación',
    description:
      'Recorrés cómo se conectan productos, categorías, clientes, empleados, pedidos, reseñas y etiquetas antes de avanzar con consultas complejas.',
  },
  {
    number: '03',
    title: 'Resolvés consultas reales',
    description:
      'Aplicás cada concepto del curso directamente sobre tienda_mysql: filtros, JOINs, agrupaciones, subconsultas y métricas de negocio.',
  },
];

const TIENDA_MYSQL_TABLES = [
  {
    name: 'categorias',
    relation: 'Jerarquía · autorreferencia',
    description:
      'Almacena las categorías de productos (Electrónica, Ropa, Hogar...). Cada categoría puede tener una categoría padre, lo que permite crear una jerarquía de categorías. Por ejemplo, "Smartphones" es una subcategoría de "Electrónica".',
  },
  {
    name: 'productos',
    relation: 'N:1 con categorias',
    description:
      'Contiene el catálogo de productos con su nombre, precio, stock y la categoría a la que pertenecen. Cada producto está asociado a exactamente una categoría.',
  },
  {
    name: 'clientes',
    relation: 'Email único',
    description:
      'Guarda la información de los clientes: nombre, email, teléfono y dirección. El email es único para cada cliente.',
  },
  {
    name: 'empleados',
    relation: 'Jerarquía · supervisor',
    description:
      'Almacena los datos de los empleados de la tienda. Incluye una referencia al supervisor de cada empleado, lo que permite crear una jerarquía organizacional. Un empleado puede supervisar a otros empleados.',
  },
  {
    name: 'pedidos',
    relation: 'Conecta clientes y empleados',
    description:
      'Registra cada pedido realizado por un cliente. Incluye la fecha, el estado del pedido (pendiente, procesando, enviado, entregado o cancelado), el total y el empleado que gestionó el pedido.',
  },
  {
    name: 'detalle_pedidos',
    relation: 'Intermedia · N:M',
    description:
      'Es la tabla intermedia que conecta pedidos con productos. Cada fila representa un producto dentro de un pedido, con la cantidad solicitada y el precio unitario en el momento de la compra.',
  },
  {
    name: 'resenas',
    relation: 'Puntuación 1 a 5',
    description:
      'Almacena las valoraciones que los clientes dejan sobre los productos, con una puntuación del 1 al 5 y un comentario opcional.',
  },
  {
    name: 'etiquetas_producto',
    relation: 'Etiquetas libres · N:M',
    description:
      'Permite asignar etiquetas libres a los productos (como "oferta", "novedad", "más vendido"), creando una relación muchos-a-muchos entre productos y sus etiquetas.',
  },
];

const WORKBENCH_RUN_STEPS = [
  {
    step: '1',
    title: 'Abrí MySQL Workbench 9.2 y conectate',
    description:
      'Iniciá MySQL Workbench 9.2 e ingresá a tu conexión local (por ejemplo, Local instance MySQL). Te va a pedir la contraseña que configuraste al instalar MySQL Server.',
  },
  {
    step: '2',
    title: 'Descargá o copiá el script SQL',
    description:
      'Hacé clic en “Descargar script (.sql)” para guardar el archivo tienda_mysql.sql en tu computadora, o usá “Copiar script” si preferís pegarlo directo.',
  },
  {
    step: '3',
    title: 'Abrí el archivo en una pestaña SQL',
    description:
      'Desde el menú superior andá a File → Open SQL Script... y seleccioná tienda_mysql.sql. Si lo copiaste, creá una pestaña nueva con File → New Query Tab y pegalo ahí.',
  },
  {
    step: '4',
    title: 'Ejecutá todo el script completo',
    description:
      'Asegurate de no tener ninguna línea seleccionada y hacé clic en el ícono del rayo (Execute) de la barra superior, o presioná Ctrl + Shift + Enter (en macOS: Cmd + Shift + Return).',
  },
  {
    step: '5',
    title: 'Verificá el resultado en Action Output',
    description:
      'En el panel inferior Action Output revisá que DROP DATABASE IF EXISTS, CREATE DATABASE, USE y cada CREATE TABLE aparezcan con tilde verde. Si hay un error, leé el mensaje en rojo de esa fila.',
  },
  {
    step: '6',
    title: 'Actualizá el panel de Schemas',
    description:
      'En la columna izquierda, dentro de Schemas, presioná el ícono de actualizar (las dos flechas circulares). Vas a ver tienda_mysql y, al desplegar Tables, las 8 tablas creadas.',
  },
];

const WORKBENCH_INSERT_STEPS = [
  {
    step: '1',
    title: 'Confirmá que ya creaste las tablas',
    description:
      'Antes de cargar los datos, asegurate de haber ejecutado el script tienda_mysql.sql (el paso anterior) y de ver las 8 tablas dentro del schema tienda_mysql.',
  },
  {
    step: '2',
    title: 'Seleccioná tienda_mysql como base activa',
    description:
      'En el panel izquierdo Schemas, hacé doble clic sobre tienda_mysql hasta que quede en negrita. Así MySQL Workbench 9.2 sabe en qué base insertar las filas.',
  },
  {
    step: '3',
    title: 'Descargá o copiá el script de INSERT',
    description:
      'Hacé clic en “Descargar script (.sql)” para guardar insert_tienda_mysql.sql en tu computadora, o usá “Copiar script” para pegarlo directo en el editor.',
  },
  {
    step: '4',
    title: 'Abrilo en una nueva pestaña SQL',
    description:
      'Andá a File → Open SQL Script... y elegí insert_tienda_mysql.sql. Si lo copiaste, abrí una pestaña nueva con File → New Query Tab y pegalo (podés agregar USE tienda_mysql; arriba si preferís).',
  },
  {
    step: '5',
    title: 'Ejecutalo completo en orden',
    description:
      'Sin texto seleccionado, hacé clic en el ícono del rayo (Execute) o presioná Ctrl + Shift + Enter (en macOS: Cmd + Shift + Return) para que corran los 9 bloques INSERT respetando los IDs.',
  },
  {
    step: '6',
    title: 'Comprobá los datos cargados',
    description:
      'En Action Output las 9 ejecuciones deben mostrar tilde verde. Podés correr SELECT COUNT(*) FROM productos; para verificar que devuelve 30 productos.',
  },
];

const CONSULTAS_SIMPLES_LESSONS = [
  {
    to: '/campus/leccion-4-1',
    title: 'Lección 4.1 · Simulador SQL',
    subtitle: 'Tu primera consulta con SELECT',
  },
  {
    to: '/campus/leccion-4-2',
    title: 'Lección 4.2 · Simulador SQL',
    subtitle: 'Filtrar resultados con WHERE',
  },
  {
    to: '/campus/leccion-4-3',
    title: 'Lección 4.3 · Simulador SQL',
    subtitle: 'Ordenar resultados con ORDER BY',
  },
  {
    to: '/campus/leccion-4-4',
    title: 'Lección 4.4 · Simulador SQL',
    subtitle: 'Limitar y paginar con LIMIT',
  },
  {
    to: '/campus/leccion-4-5',
    title: 'Lección 4.5 · Simulador SQL',
    subtitle: 'Valores únicos con DISTINCT',
  },
  {
    to: '/campus/leccion-4-6',
    title: 'Lección 4.6 · Simulador SQL',
    subtitle: 'Alias de columnas y tablas',
  },
  {
    to: '/campus/leccion-4-7',
    title: 'Lección 4.7 · Simulador SQL',
    subtitle: 'Comentarios en SQL',
  },
];

function formatDemoRemaining(remainingMs: number): string {
  const safeMs = Math.max(0, remainingMs);
  const totalMinutes = Math.floor(safeMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const seconds = Math.floor((safeMs % 60000) / 1000);

  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `${days}d ${remHours}h ${String(minutes).padStart(2, '0')}m`;
  }
  if (hours > 0) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

function resolveWhatsappUrl(): string | null {
  const envUrl = import.meta.env.VITE_WHATSAPP_URL?.trim();
  if (envUrl && isSafeHttpUrl(envUrl)) return envUrl;
  const configUrl = LANDING_CONFIG.contact.whatsappUrl;
  if (isConfigured(configUrl) && isSafeHttpUrl(configUrl)) return configUrl;
  return null;
}

function resolveSupportEmail(): string | null {
  const email = LANDING_CONFIG.contact.supportEmail;
  return isConfigured(email) ? email : null;
}

function isLessonUnlockedInDemo(lesson: LessonItem): boolean {
  return lesson.moduleNumber <= 3 || lesson.isDemo;
}

function getLastLessonStorageKey(userId: string, email: string): string | null {
  const identifier = (userId || email).trim().toLowerCase();
  return identifier ? `doctadatabi_last_lesson_${identifier}` : null;
}

function readStoredLastLessonId(userId: string, email: string): string | null {
  const key = getLastLessonStorageKey(userId, email);
  if (!key) return null;
  try {
    const value = localStorage.getItem(key);
    return value && value.trim().length > 0 ? value.trim() : null;
  } catch {
    return null;
  }
}

function writeStoredLastLessonId(
  userId: string,
  email: string,
  lessonId: string
): void {
  const key = getLastLessonStorageKey(userId, email);
  if (!key) return;
  try {
    localStorage.setItem(key, lessonId);
  } catch {
    // Ignore storage quota errors
  }
}

function readUrlLessonId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = new URLSearchParams(window.location.search).get('lesson');
    return value && value.trim().length > 0 ? value.trim() : null;
  } catch {
    return null;
  }
}

export function CampusPage() {
  const navigate = useNavigate();

  const [checkingAccess, setCheckingAccess] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isDemoEnrollment, setIsDemoEnrollment] = useState(false);
  const [isFreeOnlyMode, setIsFreeOnlyMode] = useState(false);
  const [demoExpiresAt, setDemoExpiresAt] = useState<string | null>(null);
  const [demoExpired, setDemoExpired] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [accessError, setAccessError] = useState<string | null>(null);

  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const completedIdsRef = useRef<string[]>([]);
  const [savingLessonId, setSavingLessonId] = useState<string | null>(null);
  const [progressNotice, setProgressNotice] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<number>>(
    () => new Set()
  );
  const [materialsExpanded, setMaterialsExpanded] = useState(false);
  const [consultasSimplesExpanded, setConsultasSimplesExpanded] = useState(false);
  const [operadoresExpanded, setOperadoresExpanded] = useState(false);
  const [agrupacionExpanded, setAgrupacionExpanded] = useState(false);
  const [joinsExpanded, setJoinsExpanded] = useState(false);
  const [subconsultasExpanded, setSubconsultasExpanded] = useState(false);
  const [dmlExpanded, setDmlExpanded] = useState(false);
  const [ddlExpanded, setDdlExpanded] = useState(false);
  const [functionsExpanded, setFunctionsExpanded] = useState(false);
  const [vistasExpanded, setVistasExpanded] = useState(false);
  const [proceduresExpanded, setProceduresExpanded] = useState(false);
  const [storedFunctionsExpanded, setStoredFunctionsExpanded] = useState(false);
  const [triggersExpanded, setTriggersExpanded] = useState(false);
  const [expandedFunctionCategories, setExpandedFunctionCategories] = useState<
    Set<FunctionsCategoryKey>
  >(() => new Set(['agregacion', 'fecha', 'cadena', 'numericas']));
  const [activeSection, setActiveSection] = useState<CampusSection>('lesson');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lockedModuleName, setLockedModuleName] = useState<string | null>(null);
  const [certificateOpen, setCertificateOpen] = useState(false);
  const [scriptCopied, setScriptCopied] = useState(false);
  const [insertCopied, setInsertCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    completedIdsRef.current = completedIds;
  }, [completedIds]);

  useEffect(() => {
    if (!lockedModuleName) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setLockedModuleName(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lockedModuleName]);

  const loadCampusData = useCallback(async (uid: string, email: string) => {
    setCheckingAccess(true);
    setAccessError(null);
    setLessonsError(null);

    const enrollmentResult = await checkActiveEnrollment(email, uid);
    console.log('[campus-debug] loadCampusData enrollmentResult:', {
      uid,
      email,
      enrollmentResult,
    });
    if (enrollmentResult.error) {
      console.log('[campus-debug] branch: error');
      setAccessError(enrollmentResult.error);
      setIsEnrolled(false);
      setIsDemoEnrollment(false);
      setIsFreeOnlyMode(false);
      setDemoExpiresAt(null);
      setDemoExpired(false);
      setCheckingAccess(false);
      return;
    }

    setIsEnrolled(enrollmentResult.active);
    setIsDemoEnrollment(enrollmentResult.isDemo);
    setDemoExpiresAt(enrollmentResult.expiresAt);
    setDemoExpired(enrollmentResult.expired);
    setNowMs(Date.now());

    if (enrollmentResult.active) {
      console.log('[campus-debug] branch: active-enrollment', {
        isDemo: enrollmentResult.isDemo,
        expiresAt: enrollmentResult.expiresAt,
      });
      setIsFreeOnlyMode(false);
      const [lessonsResult, progressResult] = await Promise.all([
        fetchLessons(),
        fetchUserLessonProgress(uid, email),
      ]);

      setLessons(lessonsResult.lessons);
      setLessonsError(lessonsResult.error);
      setCompletedIds(progressResult.completedIds);

      if (lessonsResult.lessons.length > 0) {
        const allLessons = lessonsResult.lessons;
        const unlockedLessons = enrollmentResult.isDemo
          ? allLessons.filter((l) => isLessonUnlockedInDemo(l))
          : allLessons;
        const completedSet = new Set(progressResult.completedIds);

        const urlLessonId = readUrlLessonId();
        const storedLessonId = readStoredLastLessonId(uid, email);

        const pickInitialLesson = (): LessonItem => {
          if (urlLessonId) {
            const fromUrl = unlockedLessons.find((l) => l.id === urlLessonId);
            if (fromUrl) return fromUrl;
          }
          if (storedLessonId) {
            const fromStorage = unlockedLessons.find((l) => l.id === storedLessonId);
            if (fromStorage) return fromStorage;
          }
          const firstUncompleted = unlockedLessons.find(
            (l) => !completedSet.has(l.id)
          );
          if (firstUncompleted) return firstUncompleted;
          return unlockedLessons[0] ?? allLessons[0];
        };

        const defaultLesson = pickInitialLesson();

        setActiveLessonId((prev) =>
          prev && allLessons.some((l) => l.id === prev)
            ? prev
            : defaultLesson.id
        );

        if (enrollmentResult.isDemo) {
          const demoModuleNumbers = Array.from(
            new Set(unlockedLessons.map((l) => l.moduleNumber))
          );
          setExpandedModules((prev) => {
            const next = new Set(prev);
            if (demoModuleNumbers.length > 0) {
              for (const modNum of demoModuleNumbers) next.add(modNum);
            } else {
              next.add(defaultLesson.moduleNumber);
            }
            return next;
          });
        } else {
          setExpandedModules((prev) => {
            if (prev.size > 0) return prev;
            return new Set([defaultLesson.moduleNumber]);
          });
        }
      }
    } else if (!enrollmentResult.expired) {
      console.log('[campus-debug] branch: free-only-fallback (enrollmentResult.active === false && !expired)');
      // RLS may still return public/free lessons (is_free = true) even without an active enrollment.
      const lessonsResult = await fetchLessons();
      const hasFreeLessons = lessonsResult.lessons.some((l) => l.isFree);

      if (hasFreeLessons) {
        setIsFreeOnlyMode(true);
        setIsEnrolled(true);
        setLessons(lessonsResult.lessons);
        setLessonsError(lessonsResult.error);
        const firstFree =
          lessonsResult.lessons.find((l) => l.isFree) ??
          lessonsResult.lessons[0];
        setActiveLessonId((prev) =>
          prev && lessonsResult.lessons.some((l) => l.id === prev)
            ? prev
            : firstFree.id
        );
        setExpandedModules(new Set([firstFree.moduleNumber]));
      } else {
        setIsFreeOnlyMode(false);
        setLessons([]);
      }
    } else {
      console.log('[campus-debug] branch: demo-expired');
      setIsFreeOnlyMode(false);
      setLessons([]);
    }

    setCheckingAccess(false);
  }, []);

  useEffect(() => {
    if (!demoExpiresAt || demoExpired) return;
    const directMs = Date.parse(demoExpiresAt);
    const expiresMs = Number.isNaN(directMs)
      ? Date.parse(demoExpiresAt.trim().replace(' ', 'T'))
      : directMs;
    if (Number.isNaN(expiresMs)) return;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      if (expiresMs <= current) {
        setDemoExpired(true);
        setIsEnrolled(false);
      }
    };

    tick();
    const intervalMs = expiresMs - Date.now() < 60 * 60 * 1000 ? 1000 : 30000;
    const timer = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(timer);
  }, [demoExpiresAt, demoExpired]);

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) {
        navigate('/login', { replace: true });
      }
    });

    async function init() {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;

      if (error || !data.session?.user?.email) {
        navigate('/login', { replace: true });
        return;
      }

      const uid = data.session.user.id;
      const email = data.session.user.email;
      setUserId(uid);
      setUserEmail(email);
      await loadCampusData(uid, email);
    }

    void init();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [navigate, loadCampusData]);

  // Group lessons by module_number and explicitly sort each module numerically by lesson_order
  const moduleGroups = useMemo(() => {
    const groupsMap = new Map<number, LessonItem[]>();
    for (const lesson of lessons) {
      const list = groupsMap.get(lesson.moduleNumber) ?? [];
      list.push(lesson);
      groupsMap.set(lesson.moduleNumber, list);
    }

    return Array.from(groupsMap.entries())
      .sort(([modA], [modB]) => Number(modA) - Number(modB))
      .map(([moduleNumber, items]) => {
        const sortedItems = [...items].sort((a, b) => {
          const orderDiff = Number(a.lessonOrder) - Number(b.lessonOrder);
          if (orderDiff !== 0) return orderDiff;
          return a.id.localeCompare(b.id, undefined, { numeric: true });
        });
        const doneCount = sortedItems.filter((l) =>
          completedIds.includes(l.id)
        ).length;
        const moduleTitle =
          sortedItems.find((l) => l.moduleTitle)?.moduleTitle ?? null;
        return {
          moduleNumber,
          moduleTitle,
          lessons: sortedItems,
          total: sortedItems.length,
          done: doneCount,
        };
      });
  }, [lessons, completedIds]);

  const orderedLessons = useMemo(
    () => moduleGroups.flatMap((group) => group.lessons),
    [moduleGroups]
  );

  const activeIndex = useMemo(
    () => orderedLessons.findIndex((l) => l.id === activeLessonId),
    [orderedLessons, activeLessonId]
  );

  const activeLesson = activeIndex >= 0 ? orderedLessons[activeIndex] : null;
  const previousLesson = activeIndex > 0 ? orderedLessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < orderedLessons.length - 1
      ? orderedLessons[activeIndex + 1]
      : null;

  const firstDemoLesson = useMemo(
    () => orderedLessons.find((l) => isLessonUnlockedInDemo(l)) ?? null,
    [orderedLessons]
  );

  const directDemoExpiresMs = demoExpiresAt ? Date.parse(demoExpiresAt) : NaN;
  const demoExpiresMs =
    demoExpiresAt && Number.isNaN(directDemoExpiresMs)
      ? Date.parse(demoExpiresAt.trim().replace(' ', 'T'))
      : directDemoExpiresMs;
  const demoRemainingMs =
    isDemoEnrollment && !Number.isNaN(demoExpiresMs)
      ? Math.max(0, demoExpiresMs - nowMs)
      : null;
  const isDemoExpired =
    demoExpired ||
    (isDemoEnrollment && !Number.isNaN(demoExpiresMs) && demoExpiresMs <= nowMs);
  const isDemoActive = isEnrolled && isDemoEnrollment && !isDemoExpired;
  const shouldLockExtraModules = isDemoActive || isFreeOnlyMode;

  useEffect(() => {
    if (checkingAccess) return;
    console.log('[campus-debug] sidebar state:', {
      lessonsCount: lessons.length,
      modules: moduleGroups.map((g) => ({
        moduleNumber: g.moduleNumber,
        count: g.total,
      })),
      isEnrolled,
      isDemoEnrollment,
      isDemoActive,
      isFreeOnlyMode,
      isDemoExpired,
      activeLessonId,
      expandedModules: Array.from(expandedModules),
    });
  }, [
    checkingAccess,
    lessons.length,
    moduleGroups,
    isEnrolled,
    isDemoEnrollment,
    isDemoActive,
    isFreeOnlyMode,
    isDemoExpired,
    activeLessonId,
    expandedModules,
  ]);
  const isLessonLocked = useCallback(
    (lesson: LessonItem) => {
      if (isDemoActive) return !isLessonUnlockedInDemo(lesson);
      if (isFreeOnlyMode) return !lesson.isFree;
      return false;
    },
    [isDemoActive, isFreeOnlyMode]
  );
  const isActiveLessonLocked = Boolean(activeLesson && isLessonLocked(activeLesson));
  const isDemoUrgent =
    demoRemainingMs !== null && demoRemainingMs < 4 * 60 * 60 * 1000;
  const whatsappUrl = resolveWhatsappUrl();
  const supportEmail = resolveSupportEmail();
  const formattedCoursePrice = `${formatARS(LANDING_CONFIG.course.priceARS)} ${LANDING_CONFIG.course.currency}`;

  const completedCount = useMemo(
    () => orderedLessons.filter((l) => completedIds.includes(l.id)).length,
    [orderedLessons, completedIds]
  );

  const progressPercent = useMemo(() => {
    if (orderedLessons.length === 0) return 0;
    return Math.round((completedCount / orderedLessons.length) * 100);
  }, [completedCount, orderedLessons.length]);

  const activeModuleStat = activeLesson
    ? moduleGroups.find((g) => g.moduleNumber === activeLesson.moduleNumber) ?? null
    : null;

  const hasModuleThree = useMemo(
    () => moduleGroups.some((group) => group.moduleNumber === 3),
    [moduleGroups]
  );

  const hasModuleFour = useMemo(
    () => moduleGroups.some((group) => group.moduleNumber === 4),
    [moduleGroups]
  );

  const toggleModuleAccordion = useCallback((moduleNumber: number) => {
    setExpandedModules((prev) => {
      const next = new Set(prev);
      if (next.has(moduleNumber)) {
        next.delete(moduleNumber);
      } else {
        next.add(moduleNumber);
      }
      return next;
    });
  }, []);

  const setLessonCompleted = useCallback(
    async (
      lessonId: string,
      completed: boolean,
      reason: 'auto' | 'manual'
    ) => {
      const targetLesson = orderedLessons.find((l) => l.id === lessonId);
      if (targetLesson && isLessonLocked(targetLesson)) return;

      const current = completedIdsRef.current;
      const alreadyDone = current.includes(lessonId);
      if (completed && alreadyDone && reason === 'auto') return;

      const nextIds = completed
        ? alreadyDone
          ? current
          : [...current, lessonId]
        : current.filter((id) => id !== lessonId);

      completedIdsRef.current = nextIds;
      setCompletedIds(nextIds);
      setSavingLessonId(lessonId);

      const result = await persistLessonProgress({
        userId,
        email: userEmail,
        lessonId,
        completed,
        nextCompletedIds: nextIds,
      });

      setSavingLessonId(null);

      if (result.error) {
        setProgressNotice({ type: 'warning', text: result.error });
        return;
      }

      if (completed && reason === 'auto') {
        setProgressNotice({
          type: 'success',
          text: 'Clase completada automáticamente al finalizar el video.',
        });
      } else {
        setProgressNotice(null);
      }
    },
    [userId, userEmail, isLessonLocked, orderedLessons]
  );

  const handleVideoEnded = useCallback(
    (lessonId: string) => {
      void setLessonCompleted(lessonId, true, 'auto');
    },
    [setLessonCompleted]
  );

  const handleToggleCompleted = useCallback(
    (lessonId: string) => {
      const isCurrentlyDone = completedIdsRef.current.includes(lessonId);
      void setLessonCompleted(lessonId, !isCurrentlyDone, 'manual');
    },
    [setLessonCompleted]
  );

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    navigate('/', { replace: true });
  }

  function selectLesson(id: string) {
    const targetLesson = orderedLessons.find((l) => l.id === id);
    if (targetLesson) {
      setExpandedModules((prev) => {
        if (prev.has(targetLesson.moduleNumber)) return prev;
        const next = new Set(prev);
        next.add(targetLesson.moduleNumber);
        return next;
      });
      if (!isLessonLocked(targetLesson)) {
        writeStoredLastLessonId(userId, userEmail, id);
      }
    }
    setActiveSection('lesson');
    setActiveLessonId(id);
    setProgressNotice(null);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function selectWorkbenchSetup() {
    setActiveSection('workbench-setup');
    setProgressNotice(null);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function selectDatabaseGuide() {
    setActiveSection('database-guide');
    setProgressNotice(null);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function selectSqlScript() {
    if (shouldLockExtraModules) {
      setSidebarOpen(false);
      setLockedModuleName('Script SQL tienda_mysql.sql');
      return;
    }
    setActiveSection('sql-script');
    setProgressNotice(null);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function selectInsertScript() {
    if (shouldLockExtraModules) {
      setSidebarOpen(false);
      setLockedModuleName('Script INSERT de datos');
      return;
    }
    setActiveSection('insert-script');
    setProgressNotice(null);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function copyTextToClipboard(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  }

  async function handleCopySqlScript() {
    await copyTextToClipboard(TIENDA_MYSQL_SQL_SCRIPT);
    setScriptCopied(true);
    window.setTimeout(() => setScriptCopied(false), 2500);
  }

  async function handleCopyInsertScript() {
    await copyTextToClipboard(TIENDA_MYSQL_INSERT_SCRIPT);
    setInsertCopied(true);
    window.setTimeout(() => setInsertCopied(false), 2500);
  }

  function renderMaterialsAccordion() {
    const isMaterialActive =
      activeSection === 'workbench-setup' ||
      activeSection === 'database-guide' ||
      activeSection === 'sql-script' ||
      activeSection === 'insert-script';
    const panelId = 'campus-materials-panel';

    return (
      <div className="border-b border-[#E0DFDC]">
        <button
          type="button"
          aria-expanded={materialsExpanded}
          aria-controls={panelId}
          onClick={() => setMaterialsExpanded((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 bg-[#FAF9F7] px-5 py-3.5 text-left transition-colors hover:bg-[#F1EFEA]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                materialsExpanded ? 'rotate-180 text-[#0A66C2]' : ''
              }`}
            />
            <span
              className={`truncate text-sm font-bold tracking-tight ${
                isMaterialActive ? 'text-[#0A66C2]' : 'text-[#191919]'
              }`}
            >
              Materiales del curso
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {shouldLockExtraModules ? '2 de 4' : '4 guías'}
          </span>
        </button>

        {materialsExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#ECEBE7] border-t border-[#E0DFDC] bg-white"
          >
            <button
              type="button"
              onClick={selectWorkbenchSetup}
              className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors ${
                activeSection === 'workbench-setup'
                  ? 'bg-[#EAF3FC] text-[#004182]'
                  : shouldLockExtraModules
                    ? 'border-l-[3px] border-l-[#057642] bg-emerald-50/40 text-[#191919] hover:bg-emerald-50/75'
                    : 'bg-white text-[#191919] hover:bg-[#F8F7F4]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  activeSection === 'workbench-setup'
                    ? 'bg-[#0A66C2] text-white'
                    : 'bg-[#EAF3FC] text-[#0A66C2]'
                }`}
              >
                <Database className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-sm font-semibold leading-snug ${
                      activeSection === 'workbench-setup'
                        ? 'text-[#004182]'
                        : 'text-[#191919]'
                    }`}
                  >
                    Instalación de MySQL Workbench
                  </p>
                  {shouldLockExtraModules && (
                    <LockOpen
                      className="h-3.5 w-3.5 shrink-0 text-[#057642]"
                      aria-label="Habilitado en tu demo"
                    />
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#5E5E5E]">
                  Guía en video y enlaces de descarga
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={selectDatabaseGuide}
              className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors ${
                activeSection === 'database-guide'
                  ? 'bg-[#EAF3FC] text-[#004182]'
                  : shouldLockExtraModules
                    ? 'border-l-[3px] border-l-[#057642] bg-emerald-50/40 text-[#191919] hover:bg-emerald-50/75'
                    : 'bg-white text-[#191919] hover:bg-[#F8F7F4]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  activeSection === 'database-guide'
                    ? 'bg-[#057642] text-white'
                    : 'bg-emerald-50 text-[#057642]'
                }`}
              >
                <BookOpen className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-sm font-semibold leading-snug ${
                      activeSection === 'database-guide'
                        ? 'text-[#004182]'
                        : 'text-[#191919]'
                    }`}
                  >
                    Metodología y base tienda_mysql
                  </p>
                  {shouldLockExtraModules && (
                    <LockOpen
                      className="h-3.5 w-3.5 shrink-0 text-[#057642]"
                      aria-label="Habilitado en tu demo"
                    />
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[#5E5E5E]">
                  DER y 8 tablas
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={selectSqlScript}
              className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors ${
                shouldLockExtraModules
                  ? 'bg-[#FAF9F7] text-[#5E5E5E] hover:bg-[#F1EFEA]'
                  : activeSection === 'sql-script'
                    ? 'bg-[#EAF3FC] text-[#004182]'
                    : 'bg-white text-[#191919] hover:bg-[#F8F7F4]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  shouldLockExtraModules
                    ? 'bg-[#EFECE6] text-[#5E5E5E]'
                    : activeSection === 'sql-script'
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-slate-100 text-[#0F172A]'
                }`}
              >
                {shouldLockExtraModules ? (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <FileCode2 className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold leading-snug ${
                    shouldLockExtraModules
                      ? 'text-[#5E5E5E]'
                      : activeSection === 'sql-script'
                        ? 'text-[#004182]'
                        : 'text-[#191919]'
                  }`}
                >
                  Script SQL tienda_mysql.sql
                </p>
                <p className="mt-0.5 text-xs text-[#5E5E5E]">
                  {shouldLockExtraModules
                    ? 'Disponible en el curso completo'
                    : 'Descarga y guía para Workbench 9.2'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={selectInsertScript}
              className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors ${
                shouldLockExtraModules
                  ? 'bg-[#FAF9F7] text-[#5E5E5E] hover:bg-[#F1EFEA]'
                  : activeSection === 'insert-script'
                    ? 'bg-[#EAF3FC] text-[#004182]'
                    : 'bg-white text-[#191919] hover:bg-[#F8F7F4]'
              }`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  shouldLockExtraModules
                    ? 'bg-[#EFECE6] text-[#5E5E5E]'
                    : activeSection === 'insert-script'
                      ? 'bg-[#057642] text-white'
                      : 'bg-emerald-50 text-[#057642]'
                }`}
              >
                {shouldLockExtraModules ? (
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Table2 className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold leading-snug ${
                    shouldLockExtraModules
                      ? 'text-[#5E5E5E]'
                      : activeSection === 'insert-script'
                        ? 'text-[#004182]'
                        : 'text-[#191919]'
                  }`}
                >
                  Script INSERT de datos
                </p>
                <p className="mt-0.5 text-xs text-[#5E5E5E]">
                  {shouldLockExtraModules
                    ? 'Disponible en el curso completo'
                    : 'Carga inicial y guía de ejecución'}
                </p>
              </div>
            </button>
          </div>
        )}
      </div>
    );
  }

  function renderConsultasSimplesAccordion(nestedInModule = false) {
    const panelId = nestedInModule
      ? 'campus-consultas-simples-module-panel'
      : 'campus-consultas-simples-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={consultasSimplesExpanded}
          aria-controls={panelId}
          onClick={() => setConsultasSimplesExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            shouldLockExtraModules
              ? 'border-l-[3px] border-l-[#057642] bg-emerald-50/50 hover:bg-emerald-50/90'
              : nestedInModule
                ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
                : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                consultasSimplesExpanded
                  ? shouldLockExtraModules
                    ? 'rotate-180 text-[#057642]'
                    : 'rotate-180 text-[#00758F]'
                  : shouldLockExtraModules
                    ? 'text-[#057642]'
                    : 'text-[#5E5E5E]'
              }`}
            />
            {shouldLockExtraModules && (
              <LockOpen
                className="h-3.5 w-3.5 shrink-0 text-[#057642]"
                aria-label="Habilitado en tu demo"
              />
            )}
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Consultas Simples
            </span>
          </div>

          <span
            className={`shrink-0 text-xs tabular-nums ${
              shouldLockExtraModules
                ? 'font-semibold text-[#057642]'
                : 'text-[#5E5E5E]'
            }`}
          >
            {CONSULTAS_SIMPLES_LESSONS.length} lecciones
          </span>
        </button>

        {consultasSimplesExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {CONSULTAS_SIMPLES_LESSONS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                  nestedInModule ? 'pl-8' : 'pl-5'
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                  <Terminal className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-[#111827]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderLockedAccordion(
    label: string,
    lessonCount: number,
    nestedInModule = false
  ) {
    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            setLockedModuleName(label);
          }}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#F5F4F0] hover:bg-[#ECEAE4]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Lock
              className="h-4 w-4 shrink-0 text-[#5E5E5E]"
              aria-hidden="true"
            />
            <span className="truncate text-sm font-semibold tracking-tight text-[#5E5E5E]">
              {label}
            </span>
          </div>

          <span className="shrink-0 text-xs font-medium text-[#5E5E5E] tabular-nums">
            {lessonCount} {lessonCount === 1 ? 'lección' : 'lecciones'}
          </span>
        </button>
      </div>
    );
  }

  function renderOperadoresAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Operadores y Filtros',
        OPERATOR_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-operadores-filtros-module-panel'
      : 'campus-operadores-filtros-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={operadoresExpanded}
          aria-controls={panelId}
          onClick={() => setOperadoresExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                operadoresExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Operadores y Filtros
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {OPERATOR_LESSONS.length} lecciones
          </span>
        </button>

        {operadoresExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {OPERATOR_LESSONS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                  nestedInModule ? 'pl-8' : 'pl-5'
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                  <Terminal className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-[#111827]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderAgrupacionAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Agrupación',
        GROUPING_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-agrupacion-module-panel'
      : 'campus-agrupacion-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={agrupacionExpanded}
          aria-controls={panelId}
          onClick={() => setAgrupacionExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                agrupacionExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Agrupación
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {GROUPING_LESSONS.length} lecciones
          </span>
        </button>

        {agrupacionExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {GROUPING_LESSONS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                  nestedInModule ? 'pl-8' : 'pl-5'
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                  <Terminal className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-[#111827]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderJoinsAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion('JOINS', JOINS_LESSONS.length, nestedInModule);
    }
    const panelId = nestedInModule
      ? 'campus-joins-module-panel'
      : 'campus-joins-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={joinsExpanded}
          aria-controls={panelId}
          onClick={() => setJoinsExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                joinsExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              JOINS
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {JOINS_LESSONS.length} lecciones
          </span>
        </button>

        {joinsExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {JOINS_LESSONS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                  nestedInModule ? 'pl-8' : 'pl-5'
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                  <Terminal className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-[#111827]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderSubconsultasAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Sub Consultas',
        SUBQUERIES_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-subconsultas-module-panel'
      : 'campus-subconsultas-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={subconsultasExpanded}
          aria-controls={panelId}
          onClick={() => setSubconsultasExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                subconsultasExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Sub Consultas
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {SUBQUERIES_LESSONS.length} lecciones
          </span>
        </button>

        {subconsultasExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {SUBQUERIES_LESSONS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                  nestedInModule ? 'pl-8' : 'pl-5'
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                  <Terminal className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-[#111827]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderDmlAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'DML Manipulación de Datos',
        DML_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-dml-module-panel'
      : 'campus-dml-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={dmlExpanded}
          aria-controls={panelId}
          onClick={() => setDmlExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                dmlExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              DML Manipulación de Datos
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {DML_LESSONS.length} lecciones
          </span>
        </button>

        {dmlExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {DML_LESSONS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                  nestedInModule ? 'pl-8' : 'pl-5'
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                  <Terminal className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-[#111827]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderDdlAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Definición de Tablas',
        DDL_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-ddl-module-panel'
      : 'campus-ddl-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={ddlExpanded}
          aria-controls={panelId}
          onClick={() => setDdlExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                ddlExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Definición de Tablas
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {DDL_LESSONS.length} lecciones
          </span>
        </button>

        {ddlExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {DDL_LESSONS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                  nestedInModule ? 'pl-8' : 'pl-5'
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                  <Terminal className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-[#111827]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4B5563]">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  function toggleFunctionCategory(key: FunctionsCategoryKey) {
    setExpandedFunctionCategories((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function renderProceduresAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Procedimientos Almacenados',
        PROCEDURES_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-procedures-module-panel'
      : 'campus-procedures-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={proceduresExpanded}
          aria-controls={panelId}
          onClick={() => setProceduresExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                proceduresExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Procedimientos Almacenados
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {PROCEDURES_LESSONS.length} lecciones
          </span>
        </button>

        {proceduresExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            <div
              className={`bg-[#EAF4F7] py-3 pr-5 text-xs leading-relaxed text-[#334155] ${
                nestedInModule ? 'pl-8' : 'pl-6'
              }`}
            >
              <p className="font-semibold text-[#0F4C5C]">Antes de practicar</p>
              <p className="mt-1">
                Un procedimiento almacenado es una{' '}
                <span className="font-semibold">receta SQL</span> guardada en
                MySQL: acepta parámetros, variables, IF, CASE y WHILE, y se
                ejecuta con una sola llamada <span className="font-mono">CALL</span>.
              </p>
            </div>
            {PROCEDURES_LESSONS.map((item) => {
              const isIntro = item.key === 'intro';
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors ${
                    isIntro
                      ? 'bg-[#EAF4F7] hover:bg-[#DCECEF]'
                      : 'hover:bg-[#E4F0F4]'
                  } ${nestedInModule ? 'pl-8' : 'pl-6'}`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white ${
                      isIntro ? 'bg-[#0F4C5C]' : 'bg-[#00758F]'
                    }`}
                  >
                    {isIntro ? (
                      <BookOpen className="h-3.5 w-3.5" />
                    ) : (
                      <Terminal className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-[#111827]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function renderStoredFunctionsAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Funciones Almacenadas',
        STORED_FUNCTIONS_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-stored-functions-module-panel'
      : 'campus-stored-functions-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={storedFunctionsExpanded}
          aria-controls={panelId}
          onClick={() => setStoredFunctionsExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                storedFunctionsExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Funciones Almacenadas
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {STORED_FUNCTIONS_LESSONS.length} lecciones
          </span>
        </button>

        {storedFunctionsExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            <div
              className={`bg-[#EAF4F7] py-3 pr-5 text-xs leading-relaxed text-[#334155] ${
                nestedInModule ? 'pl-8' : 'pl-6'
              }`}
            >
              <p className="font-semibold text-[#0F4C5C]">Antes de practicar</p>
              <p className="mt-1">
                A diferencia de los procedimientos, una{' '}
                <span className="font-semibold">función almacenada</span>{' '}
                siempre devuelve un único valor y podés usarla dentro de{' '}
                <span className="font-mono">SELECT</span>,{' '}
                <span className="font-mono">WHERE</span> y{' '}
                <span className="font-mono">ORDER BY</span>.
              </p>
            </div>
            {STORED_FUNCTIONS_LESSONS.map((item) => {
              const isIntro = item.key === 'intro';
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors ${
                    isIntro
                      ? 'bg-[#EAF4F7] hover:bg-[#DCECEF]'
                      : 'hover:bg-[#E4F0F4]'
                  } ${nestedInModule ? 'pl-8' : 'pl-6'}`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white ${
                      isIntro ? 'bg-[#0F4C5C]' : 'bg-[#00758F]'
                    }`}
                  >
                    {isIntro ? (
                      <BookOpen className="h-3.5 w-3.5" />
                    ) : (
                      <Terminal className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-[#111827]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function renderTriggersAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Triggers',
        TRIGGERS_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-triggers-module-panel'
      : 'campus-triggers-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={triggersExpanded}
          aria-controls={panelId}
          onClick={() => setTriggersExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                triggersExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Triggers
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {TRIGGERS_LESSONS.length} lecciones
          </span>
        </button>

        {triggersExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            <div
              className={`bg-[#EAF4F7] py-3 pr-5 text-xs leading-relaxed text-[#334155] ${
                nestedInModule ? 'pl-8' : 'pl-6'
              }`}
            >
              <p className="font-semibold text-[#0F4C5C]">Antes de practicar</p>
              <p className="mt-1">
                Un <span className="font-semibold">trigger</span> reacciona
                automáticamente ante{' '}
                <span className="font-mono">INSERT</span>,{' '}
                <span className="font-mono">UPDATE</span> o{' '}
                <span className="font-mono">DELETE</span> en una tabla: usá{' '}
                <span className="font-mono">BEFORE</span> para validar o ajustar
                y <span className="font-mono">AFTER</span> para auditar.
              </p>
            </div>
            {TRIGGERS_LESSONS.map((item) => {
              const isIntro = item.key === 'intro';
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors ${
                    isIntro
                      ? 'bg-[#EAF4F7] hover:bg-[#DCECEF]'
                      : 'hover:bg-[#E4F0F4]'
                  } ${nestedInModule ? 'pl-8' : 'pl-6'}`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white ${
                      isIntro ? 'bg-[#0F4C5C]' : 'bg-[#00758F]'
                    }`}
                  >
                    {isIntro ? (
                      <BookOpen className="h-3.5 w-3.5" />
                    ) : (
                      <Terminal className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-[#111827]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function renderViewsAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion('Vistas', VIEWS_LESSONS.length, nestedInModule);
    }
    const panelId = nestedInModule
      ? 'campus-views-module-panel'
      : 'campus-views-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={vistasExpanded}
          aria-controls={panelId}
          onClick={() => setVistasExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                vistasExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Vistas
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {VIEWS_LESSONS.length} lecciones
          </span>
        </button>

        {vistasExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            <div
              className={`bg-[#EAF4F7] py-3 pr-5 text-xs leading-relaxed text-[#334155] ${
                nestedInModule ? 'pl-8' : 'pl-6'
              }`}
            >
              <p className="font-semibold text-[#0F4C5C]">Antes de practicar</p>
              <p className="mt-1">
                Una vista es una{' '}
                <span className="font-semibold">tabla virtual</span> basada en
                una consulta SELECT: no guarda datos propios, simplifica
                reportes y protege columnas sensibles.
              </p>
            </div>
            {VIEWS_LESSONS.map((item) => {
              const isIntro = item.key === 'intro';
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors ${
                    isIntro
                      ? 'bg-[#EAF4F7] hover:bg-[#DCECEF]'
                      : 'hover:bg-[#E4F0F4]'
                  } ${nestedInModule ? 'pl-8' : 'pl-6'}`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white ${
                      isIntro ? 'bg-[#0F4C5C]' : 'bg-[#00758F]'
                    }`}
                  >
                    {isIntro ? (
                      <BookOpen className="h-3.5 w-3.5" />
                    ) : (
                      <Terminal className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-snug text-[#111827]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      {item.subtitle}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  function renderFunctionsAccordion(nestedInModule = false) {
    if (shouldLockExtraModules) {
      return renderLockedAccordion(
        'Funciones',
        FUNCTIONS_LESSONS.length,
        nestedInModule
      );
    }
    const panelId = nestedInModule
      ? 'campus-functions-module-panel'
      : 'campus-functions-panel';

    return (
      <div
        className={
          nestedInModule
            ? 'border-t border-[#D9E2E8]'
            : 'border-b border-[#E0DFDC]'
        }
      >
        <button
          type="button"
          aria-expanded={functionsExpanded}
          aria-controls={panelId}
          onClick={() => setFunctionsExpanded((prev) => !prev)}
          className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
            nestedInModule
              ? 'bg-[#EEF5F7] hover:bg-[#E2EEF2]'
              : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#5E5E5E] transition-transform duration-200 ${
                functionsExpanded ? 'rotate-180 text-[#00758F]' : ''
              }`}
            />
            <span className="truncate text-sm font-bold tracking-tight text-[#111827]">
              Funciones
            </span>
          </div>

          <span className="shrink-0 text-xs text-[#5E5E5E] tabular-nums">
            {FUNCTIONS_LESSONS.length} lecciones
          </span>
        </button>

        {functionsExpanded && (
          <div
            id={panelId}
            className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8] bg-[#F2F7F9]"
          >
            {(() => {
              const introLesson = FUNCTIONS_LESSONS.find((l) => l.key === 'intro');
              if (!introLesson) return null;
              return (
                <div className="bg-[#EAF4F7]">
                  <div
                    className={`border-b border-[#D9E2E8] py-3 pr-5 text-xs leading-relaxed text-[#334155] ${
                      nestedInModule ? 'pl-8' : 'pl-6'
                    }`}
                  >
                    <p className="font-semibold text-[#0F4C5C]">
                      Antes de practicar
                    </p>
                    <p className="mt-1">
                      Las funciones transforman, calculan o resumen datos. Primero
                      vemos las <span className="font-semibold">del sistema</span>{' '}
                      (incorporadas en MySQL) y más adelante las{' '}
                      <span className="font-semibold">definidas por el usuario</span>.
                    </p>
                  </div>
                  <Link
                    key={introLesson.path}
                    to={introLesson.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#DCECEF] ${
                      nestedInModule ? 'pl-8' : 'pl-6'
                    }`}
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#0F4C5C] text-white">
                      <BookOpen className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug text-[#111827]">
                        {introLesson.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#4B5563]">
                        {introLesson.subtitle}
                      </p>
                    </div>
                  </Link>
                </div>
              );
            })()}
            {FUNCTIONS_CATEGORIES.map((category) => {
              const catLessons = category.lessonKeys
                .map((key) => FUNCTIONS_LESSONS.find((l) => l.key === key))
                .filter((l): l is (typeof FUNCTIONS_LESSONS)[number] => Boolean(l));
              const isCatExpanded = expandedFunctionCategories.has(category.key);
              const catPanelId = `${panelId}-${category.key}`;

              return (
                <div key={category.key}>
                  <button
                    type="button"
                    aria-expanded={isCatExpanded}
                    aria-controls={catPanelId}
                    onClick={() => toggleFunctionCategory(category.key)}
                    className={`flex w-full items-center justify-between gap-2 bg-[#E8F1F4] py-2.5 pr-5 text-left transition-colors hover:bg-[#DCE9EE] ${
                      nestedInModule ? 'pl-8' : 'pl-6'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-[#4B5563] transition-transform duration-200 ${
                          isCatExpanded ? 'rotate-180 text-[#00758F]' : ''
                        }`}
                      />
                      <span className="truncate text-xs font-bold uppercase tracking-wide text-[#0F4C5C]">
                        {category.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-[#4B5563] tabular-nums">
                      {catLessons.length}
                    </span>
                  </button>

                  {isCatExpanded && (
                    <div
                      id={catPanelId}
                      className="divide-y divide-[#D9E2E8] border-t border-[#D9E2E8]"
                    >
                      {catLessons.map((item) => (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => setSidebarOpen(false)}
                          className={`flex w-full items-start gap-3.5 py-3 pr-5 text-left transition-colors hover:bg-[#E4F0F4] ${
                            nestedInModule ? 'pl-10' : 'pl-8'
                          }`}
                        >
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#00758F] text-white">
                            <Terminal className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold leading-snug text-[#111827]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#4B5563]">
                              {item.subtitle}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (checkingAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F2EE] text-[#5E5E5E]">
        <div className="flex items-center gap-3 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#0A66C2]" />
          <span>Cargando tu campus...</span>
        </div>
      </div>
    );
  }

  const isActiveLessonDone = activeLesson
    ? completedIds.includes(activeLesson.id)
    : false;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F2EE] text-[#191919]">
      {/* Campus Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E0DFDC] bg-white">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {isEnrolled && !isDemoExpired && (
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={
                  sidebarOpen ? 'Cerrar lista de clases' : 'Abrir lista de clases'
                }
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919] lg:hidden"
              >
                {sidebarOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            )}
            <Link to="/" className="whitespace-nowrap shrink-0">
              <BrandWordmark size="md" />
            </Link>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {isDemoActive && demoRemainingMs !== null && (
              <div
                className={`hidden items-center gap-1.5 text-xs font-semibold sm:flex ${
                  isDemoUrgent ? 'text-amber-800' : 'text-[#0A66C2]'
                }`}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  Demo: {formatDemoRemaining(demoRemainingMs)}
                </span>
              </div>
            )}
            {isEnrolled && !isDemoExpired && !isDemoActive && lessons.length > 0 && (
              <div className="hidden items-center gap-3 text-xs text-[#5E5E5E] sm:flex">
                <span className="tabular-nums">
                  {completedCount} de {lessons.length} completadas
                </span>
                <span className="font-mono font-semibold text-[#057642] tabular-nums">
                  {progressPercent}%
                </span>
              </div>
            )}
            <span className="hidden max-w-[200px] truncate text-xs text-[#5E5E5E] md:inline">
              {userEmail}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="inline-flex items-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-1.5 text-xs font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE] disabled:opacity-60 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Demo expired state */}
      {isDemoExpired ? (
        <main className="flex flex-1 items-center justify-center px-5 py-14 sm:px-6">
          <div className="w-full max-w-lg rounded-xl border border-[#E0DFDC] bg-white p-7 shadow-sm sm:p-9">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>

            <p className="mt-5 text-xs font-semibold text-amber-800">
              Prueba finalizada
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919]">
              Tu acceso demo venció
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5E5E5E]">
              El período de prueba asociado a <span className="font-medium text-[#191919]">{userEmail}</span> llegó a su fin. Para seguir avanzando con todas las clases, ejercicios prácticos y tu certificado, desbloqueá el acceso de por vida.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="inline-flex items-center justify-center rounded-full bg-[#0A66C2] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
              >
                Comprar curso completo ({formattedCoursePrice})
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#057642] bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-[#057642] transition-colors hover:bg-emerald-100 whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Hablar por WhatsApp</span>
                </a>
              )}
              {!whatsappUrl && supportEmail && (
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-flex items-center justify-center rounded-full border border-[#BDBCB8] bg-white px-5 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                >
                  Contactar por email
                </a>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEBE7] pt-4 text-xs text-[#5E5E5E]">
              <span>¿Ya realizaste el pago?</span>
              <button
                type="button"
                onClick={() => void loadCampusData(userId, userEmail)}
                className="inline-flex items-center gap-1.5 font-semibold text-[#0A66C2] transition-colors hover:underline"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Volver a verificar acceso</span>
              </button>
            </div>
          </div>
        </main>
      ) : !isEnrolled ? (
        <main className="flex flex-1 items-center justify-center px-5 py-14 sm:px-6">
          <div className="w-full max-w-lg rounded-xl border border-[#E0DFDC] bg-white p-7 shadow-sm sm:p-9">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              {accessError ? (
                <AlertCircle className="h-5 w-5" />
              ) : (
                <Clock className="h-5 w-5" />
              )}
            </div>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#191919]">
              {accessError
                ? 'No pudimos verificar tu acceso'
                : 'No encontramos una inscripción activa'}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#5E5E5E]">
              {accessError
                ? accessError
                : `No encontramos una inscripción vigente ni clases gratuitas habilitadas para ${userEmail}. Si ya pagaste en Mercado Pago, aguardá un minuto y volvé a verificar.`}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="inline-flex items-center justify-center rounded-full bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
              >
                Comprar acceso ({formattedCoursePrice})
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#057642] bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-[#057642] transition-colors hover:bg-emerald-100 whitespace-nowrap"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Hablar por WhatsApp</span>
                </a>
              )}
              {!whatsappUrl && supportEmail && (
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-flex items-center justify-center rounded-full border border-[#BDBCB8] bg-white px-5 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                >
                  Contactar soporte
                </a>
              )}
              <button
                type="button"
                onClick={() => void loadCampusData(userId, userEmail)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-5 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Volver a verificar</span>
              </button>
            </div>

            <p className="mt-5 text-xs text-[#5E5E5E]">
              ¿Compraste con otro correo electrónico? Cerrá sesión e ingresá con el email que usaste en Mercado Pago.
            </p>
          </div>
        </main>
      ) : lessonsError ? (
        <main className="flex flex-1 items-center justify-center px-5 py-14 sm:px-6">
          <div className="w-full max-w-lg rounded-xl border border-[#E0DFDC] bg-white p-7 shadow-sm">
            <AlertCircle className="h-6 w-6 text-amber-600" />
            <h1 className="mt-4 text-xl font-bold text-[#191919]">
              Error al cargar las clases
            </h1>
            <p className="mt-2 text-sm text-[#5E5E5E]">{lessonsError}</p>
            <button
              type="button"
              onClick={() => void loadCampusData(userId, userEmail)}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Reintentar</span>
            </button>
          </div>
        </main>
      ) : (
        /* Enrolled Campus Two-Column Workspace */
        <div className="relative flex flex-1">
          {/* Mobile backdrop */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-30 bg-[#191919]/40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside
            className={`fixed inset-y-0 left-0 z-40 flex w-80 max-w-[85vw] flex-col border-r border-[#E0DFDC] bg-white transition-transform duration-200 lg:static lg:z-auto lg:w-[340px] lg:translate-x-0 ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div className="border-b border-[#E0DFDC] p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#191919]">
                  Módulos del curso
                </h2>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Cerrar menú lateral"
                  className="rounded-full p-1 text-[#5E5E5E] hover:bg-[#F4F2EE] hover:text-[#191919] lg:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-[#5E5E5E]">
                <span className="tabular-nums">
                  {completedCount} de {lessons.length} clases vistas
                </span>
                <span className="font-mono font-semibold text-[#057642] tabular-nums">
                  {progressPercent}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E8E6E1]">
                <div
                  className="h-full rounded-full bg-[#057642] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <nav
              aria-label="Lista de módulos"
              className="flex-1 overflow-y-auto"
            >
              {moduleGroups.map((group) => {
                const isModuleFullyLocked =
                  group.moduleNumber !== 4 &&
                  group.lessons.length > 0 &&
                  group.lessons.every((lesson) => isLessonLocked(lesson));
                const moduleLabel = `Módulo ${String(group.moduleNumber).padStart(2, '0')}${
                  group.moduleTitle ? ` · ${group.moduleTitle}` : ''
                }`;
                const isExpanded =
                  !isModuleFullyLocked &&
                  expandedModules.has(group.moduleNumber);
                const isModuleComplete =
                  group.total > 0 && group.done === group.total;
                const panelId = `campus-module-panel-${group.moduleNumber}`;

                return (
                  <Fragment key={group.moduleNumber}>
                    <div className="border-b border-[#E0DFDC] last:border-b-0">
                      <button
                        type="button"
                        aria-expanded={isModuleFullyLocked ? undefined : isExpanded}
                        aria-controls={isModuleFullyLocked ? undefined : panelId}
                        onClick={() => {
                          if (isModuleFullyLocked) {
                            setSidebarOpen(false);
                            setLockedModuleName(moduleLabel);
                            return;
                          }
                          toggleModuleAccordion(group.moduleNumber);
                        }}
                        className={`flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors ${
                          !isModuleFullyLocked && shouldLockExtraModules
                            ? 'border-l-[3px] border-l-[#057642] bg-emerald-50/50 hover:bg-emerald-50/90'
                            : 'bg-[#FAF9F7] hover:bg-[#F1EFEA]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {isModuleFullyLocked ? (
                            <Lock
                              className="h-4 w-4 shrink-0 text-[#5E5E5E]"
                              aria-hidden="true"
                            />
                          ) : (
                            <>
                              <ChevronDown
                                className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                                  isExpanded
                                    ? shouldLockExtraModules
                                      ? 'rotate-180 text-[#057642]'
                                      : 'rotate-180 text-[#0A66C2]'
                                    : shouldLockExtraModules
                                      ? 'text-[#057642]'
                                      : 'text-[#5E5E5E]'
                                }`}
                              />
                              {shouldLockExtraModules && (
                                <LockOpen
                                  className="h-3.5 w-3.5 shrink-0 text-[#057642]"
                                  aria-label="Habilitado en tu demo"
                                />
                              )}
                            </>
                          )}
                          <span
                            className={`truncate text-sm font-bold tracking-tight ${
                              isModuleFullyLocked ? 'text-[#5E5E5E]' : 'text-[#191919]'
                            }`}
                          >
                            {moduleLabel}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs shrink-0">
                          <span className="text-[#5E5E5E] tabular-nums">
                            {group.total} {group.total === 1 ? 'clase' : 'clases'}
                          </span>
                          {!isModuleFullyLocked && (
                            <>
                              <span aria-hidden="true" className="text-[#BDBCB8]">
                                ·
                              </span>
                              <span
                                className={`font-mono font-semibold tabular-nums ${
                                  isModuleComplete
                                    ? 'text-[#057642]'
                                    : 'text-[#5E5E5E]'
                                }`}
                              >
                                {group.done}/{group.total}
                              </span>
                            </>
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div
                          id={panelId}
                          className="divide-y divide-[#ECEBE7] border-t border-[#E0DFDC] bg-white"
                        >
                          {group.lessons.map((lesson) => {
                            const isActive =
                              activeSection === 'lesson' &&
                              lesson.id === activeLesson?.id;
                            const isDone = completedIds.includes(lesson.id);
                            const isLocked = isLessonLocked(lesson);

                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() => selectLesson(lesson.id)}
                                className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition-colors ${
                                  isActive
                                    ? 'bg-[#EAF3FC] text-[#191919]'
                                    : isLocked
                                      ? 'bg-[#FAF9F7] text-[#5E5E5E] hover:bg-[#F1EFEA]'
                                      : 'text-[#333333] hover:bg-[#F8F7F4]'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${
                                    isLocked
                                      ? 'border-[#D4D3CF] bg-[#EFECE6] text-[#5E5E5E]'
                                      : isDone
                                        ? 'border-[#057642] bg-[#057642]/12 text-[#057642]'
                                        : isActive
                                          ? 'border-[#0A66C2] bg-[#0A66C2] text-white'
                                          : 'border-[#BDBCB8] text-[#5E5E5E]'
                                  }`}
                                >
                                  {isLocked ? (
                                    <Lock className="h-3 w-3" aria-hidden="true" />
                                  ) : isDone ? (
                                    <Check className="h-3.5 w-3.5" />
                                  ) : isActive ? (
                                    <Play className="h-3 w-3 fill-current" />
                                  ) : (
                                    <span className="font-mono text-[11px] font-medium tabular-nums">
                                      {lesson.lessonOrder}
                                    </span>
                                  )}
                                </span>

                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-sm font-medium leading-snug ${
                                      isLocked
                                        ? 'text-[#5E5E5E]'
                                        : isActive
                                          ? 'font-semibold text-[#004182]'
                                          : 'text-[#191919]'
                                    }`}
                                  >
                                    {lesson.title}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5E5E5E]">
                                    <span className="font-mono tabular-nums">
                                      Clase {lesson.lessonOrder}
                                    </span>
                                    {lesson.duration && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="tabular-nums">
                                          {lesson.duration}
                                        </span>
                                      </>
                                    )}
                                    {isLocked ? (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-medium text-[#5E5E5E]">
                                          Curso completo
                                        </span>
                                      </>
                                    ) : isDemoActive && isLessonUnlockedInDemo(lesson) ? (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-medium text-[#0A66C2]">
                                          {lesson.isDemo ? 'Demo' : 'Habilitada'}
                                        </span>
                                      </>
                                    ) : lesson.isFree ? (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-medium text-[#057642]">
                                          Gratis
                                        </span>
                                      </>
                                    ) : null}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                          {group.moduleNumber === 4 && (
                            <>
                              {renderConsultasSimplesAccordion(true)}
                              {renderOperadoresAccordion(true)}
                              {renderAgrupacionAccordion(true)}
                              {renderJoinsAccordion(true)}
                              {renderSubconsultasAccordion(true)}
                              {renderDmlAccordion(true)}
                              {renderDdlAccordion(true)}
                              {renderFunctionsAccordion(true)}
                              {renderViewsAccordion(true)}
                              {renderProceduresAccordion(true)}
                              {renderStoredFunctionsAccordion(true)}
                              {renderTriggersAccordion(true)}
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {group.moduleNumber === 3 && renderMaterialsAccordion()}
                  </Fragment>
                );
              })}

              {!hasModuleThree && renderMaterialsAccordion()}

              {!hasModuleFour && (
                <>
                  {renderConsultasSimplesAccordion(false)}
                  {renderOperadoresAccordion(false)}
                  {renderAgrupacionAccordion(false)}
                  {renderJoinsAccordion(false)}
                  {renderSubconsultasAccordion(false)}
                  {renderDmlAccordion(false)}
                  {renderDdlAccordion(false)}
                  {renderFunctionsAccordion(false)}
                  {renderViewsAccordion(false)}
                  {renderProceduresAccordion(false)}
                  {renderStoredFunctionsAccordion(false)}
                  {renderTriggersAccordion(false)}
                </>
              )}
            </nav>

            {orderedLessons.length > 0 && (
              <div className="border-t border-[#E0DFDC] bg-[#FAF9F7] p-4">
                {isDemoActive ? (
                  <div className="space-y-3">
                    <p className="text-xs leading-relaxed text-[#5E5E5E]">
                      Estás usando el <span className="font-semibold text-[#191919]">acceso demo</span>. Comprá el curso para desbloquear todas las clases y tu certificado.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSidebarOpen(false);
                        setCheckoutOpen(true);
                      }}
                      className="flex w-full items-center justify-center rounded-full bg-[#0A66C2] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
                    >
                      Desbloquear curso completo
                    </button>
                  </div>
                ) : progressPercent === 100 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(false);
                      setCertificateOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#057642] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
                  >
                    <Award className="h-4 w-4 shrink-0" />
                    <span>Generar mi certificado</span>
                  </button>
                ) : (
                  <div className="flex items-start gap-2.5 text-xs text-[#5E5E5E]">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#0A66C2]" />
                    <p className="leading-relaxed">
                      Completá el <span className="font-semibold text-[#191919]">100%</span> de las clases para desbloquear tu certificado de finalización.
                    </p>
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Main Video Stage */}
          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            {isDemoActive && demoRemainingMs !== null && (
              <div
                role="status"
                className={`mx-auto mb-5 flex max-w-4xl flex-col gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
                  isDemoUrgent
                    ? 'border-amber-200 bg-amber-50 text-amber-950'
                    : 'border-[#C8DCF2] bg-[#EAF3FC] text-[#004182]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <p>
                    Acceso demo activo · Te quedan{' '}
                    <span className="font-mono font-semibold tabular-nums">
                      {formatDemoRemaining(demoRemainingMs)}
                    </span>
                    .
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                >
                  Comprar curso completo
                </button>
              </div>
            )}
            {activeSection === 'workbench-setup' ? (
              <div className="mx-auto max-w-4xl space-y-5">
                <div className="overflow-hidden rounded-xl border border-[#E0DFDC] bg-black shadow-sm">
                  <div className="relative aspect-video w-full">
                    <iframe
                      className="h-full w-full border-0"
                      src={WORKBENCH_CANVA_EMBED_URL}
                      title="Instalación de MySQL Workbench"
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="fullscreen"
                      allowFullScreen
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-[#E0DFDC] bg-white p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E5E5E]">
                        <span className="font-semibold text-[#0A66C2]">
                          Guía de instalación
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Configuración inicial</span>
                      </div>
                      <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919] sm:text-3xl">
                        Instalación de MySQL Workbench
                      </h1>
                    </div>

                    {orderedLessons.length > 0 && (
                      <button
                        type="button"
                        onClick={() => selectLesson(orderedLessons[0].id)}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                      >
                        <span>Ir a la primera clase</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#4B4B4B]">
                    Seguí este video paso a paso para instalar y dejar listo MySQL Workbench en tu computadora. Abajo tenés los enlaces oficiales de descarga según tu sistema operativo.
                  </p>

                  <div className="mt-6 border-t border-[#E0DFDC] pt-6">
                    <h2 className="text-sm font-bold text-[#191919]">
                      Enlaces oficiales de descarga
                    </h2>
                    <div className="mt-3 divide-y divide-[#ECEBE7] rounded-lg border border-[#E0DFDC] bg-[#FAF9F7]">
                      {MYSQL_DOWNLOAD_LINKS.map((item) => (
                        <a
                          key={item.href}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-start justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-[#EAF3FC]/70"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0A66C2]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#5E5E5E]">
                              {item.description}
                            </p>
                          </div>
                          <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#0A66C2]" />
                        </a>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={selectDatabaseGuide}
                      className="inline-flex items-center gap-2 rounded-full border border-[#057642] bg-emerald-50 px-4 py-2 text-sm font-semibold text-[#057642] transition-colors hover:bg-emerald-100"
                    >
                      <span>Siguiente: Base tienda_mysql</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <a
                      href={WORKBENCH_CANVA_PUBLIC_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F4F2EE]"
                    >
                      <span>Abrir video en Canva</span>
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>
            ) : activeSection === 'database-guide' ? (
              <div className="mx-auto max-w-5xl space-y-6">
                {/* Methodology & Overview Card */}
                <div className="rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-9">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-[#5E5E5E]">
                        <span className="font-semibold text-[#057642]">
                          Metodología de trabajo
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-[#0A66C2]">
                          tienda_mysql
                        </span>
                      </div>
                      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#191919] sm:text-4xl">
                        Base de datos de ejemplo
                      </h1>
                    </div>

                    <button
                      type="button"
                      onClick={selectWorkbenchSetup}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Ver instalación</span>
                    </button>
                  </div>

                  <div className="mt-5 space-y-4 text-lg leading-relaxed text-[#333333]">
                    <p>
                      A lo largo de este curso trabajaremos con una base de datos llamada{' '}
                      <code className="rounded bg-[#EAF3FC] px-2 py-0.5 font-mono text-[0.92em] font-semibold text-[#004182]">
                        tienda_mysql
                      </code>
                      . Es una base de datos que simula una tienda online con productos, clientes, pedidos y empleados. La hemos diseñado para que sea lo suficientemente rica como para practicar todas las consultas y funcionalidades que cubriremos, pero lo suficientemente sencilla como para que puedas entender cada tabla y cada relación sin perderte.
                    </p>
                    <p>
                      En este artículo crearás la base de datos desde cero, tabla por tabla, con datos de ejemplo ya incluidos. Al final tendrás un entorno completo para practicar.
                    </p>
                  </div>

                  <div className="mt-8 grid gap-7 border-t border-[#E0DFDC] pt-7 md:grid-cols-3">
                    {METHODOLOGY_STEPS.map((step) => (
                      <div key={step.number}>
                        <span className="font-mono text-base font-bold text-[#0A66C2] tabular-nums">
                          {step.number}
                        </span>
                        <h2 className="mt-1.5 text-base font-bold text-[#191919]">
                          {step.title}
                        </h2>
                        <p className="mt-1.5 text-[15px] leading-relaxed text-[#4B4B4B]">
                          {step.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Schema General: DER + 8 Tables */}
                <div className="rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-9">
                  <div className="flex flex-col gap-1.5">
                    <h2 className="text-2xl font-bold tracking-tight text-[#191919] sm:text-[28px]">
                      Esquema general
                    </h2>
                    <p className="text-base text-[#4B4B4B]">
                      Diagrama Entidad-Relación (DER) de <span className="font-mono font-semibold text-[#191919]">tienda_mysql</span> y sus 8 tablas relacionadas entre sí:
                    </p>
                  </div>

                  <div className="mt-6 rounded-lg border border-[#D4E6F6] bg-[#EAF3FC]/60 p-5 sm:p-6">
                    <h3 className="text-lg font-bold text-[#0F172A]">
                      ¿Qué es un DER y para qué se usa?
                    </h3>
                    <p className="mt-2 text-base leading-relaxed text-[#333333]">
                      Un <span className="font-semibold text-[#0F172A]">Diagrama Entidad-Relación (DER)</span> es el mapa visual de una base de datos. Muestra de un vistazo qué tablas existen (<span className="italic">entidades</span>), qué datos guarda cada una (<span className="italic">columnas</span>) y cómo se conectan entre sí a través de sus claves primarias (<span className="font-mono font-semibold text-[#0A66C2]">PK</span>) y foráneas (<span className="font-mono font-semibold text-[#475569]">FK</span>).
                    </p>
                    <p className="mt-2.5 text-base leading-relaxed text-[#333333]">
                      En la práctica te sirve para saber exactamente qué tablas unir cuando escribís un <span className="font-mono font-semibold text-[#004182]">JOIN</span>, evitar errores o datos duplicados en tus análisis y diseñar o entender rápido cualquier sistema real antes de tirar la primera consulta SQL.
                    </p>
                  </div>

                  {/* Interactive-clean SVG DER */}
                  <div className="mt-6">
                    <TiendaDerDiagram />
                  </div>

                  <div className="mt-8 grid gap-5 border-t border-[#E0DFDC] pt-8 md:grid-cols-2">
                    {TIENDA_MYSQL_TABLES.map((table) => (
                      <article
                        key={table.name}
                        className="rounded-lg border border-[#E0DFDC] bg-[#FAF9F7] p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Table2
                              className="h-5 w-5 shrink-0 text-[#0A66C2]"
                              aria-hidden="true"
                            />
                            <h3 className="truncate font-mono text-base font-bold text-[#0F172A] sm:text-lg">
                              {table.name}
                            </h3>
                          </div>
                          <span className="shrink-0 text-xs font-medium text-[#5E5E5E]">
                            {table.relation}
                          </span>
                        </div>
                        <p className="mt-3 text-base leading-relaxed text-[#333333]">
                          {table.description}
                        </p>
                      </article>
                    ))}
                  </div>
                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E0DFDC] pt-6">
                    <p className="text-base text-[#4B4B4B]">
                      {shouldLockExtraModules ? (
                        <>
                          La descarga del script SQL y los datos de <span className="font-mono font-semibold text-[#191919]">tienda_mysql</span> están incluidos en el curso completo.
                        </>
                      ) : (
                        <>
                          Siguiente paso: descargá el script y creá <span className="font-mono font-semibold text-[#191919]">tienda_mysql</span> en MySQL Workbench 9.2.
                        </>
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={selectSqlScript}
                      className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                        shouldLockExtraModules
                          ? 'border border-[#BDBCB8] bg-[#FAF9F7] text-[#191919] hover:bg-[#F1EFEA]'
                          : 'bg-[#0A66C2] text-white hover:bg-[#004182]'
                      }`}
                    >
                      {shouldLockExtraModules && (
                        <Lock className="h-4 w-4 shrink-0 text-[#5E5E5E]" aria-hidden="true" />
                      )}
                      <span>
                        {shouldLockExtraModules
                          ? 'Desbloquear script SQL'
                          : 'Ir al script SQL'}
                      </span>
                      {!shouldLockExtraModules && <ChevronRight className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            ) : activeSection === 'sql-script' && !shouldLockExtraModules ? (
              <div className="mx-auto max-w-5xl space-y-6">
                {/* Walkthrough video: CREATE & INSERT */}
                <div className="overflow-hidden rounded-xl border border-[#E0DFDC] bg-white shadow-sm">
                  <div className="relative aspect-video w-full bg-black">
                    <iframe
                      className="h-full w-full border-0"
                      src={CREATE_INSERT_VIDEO_EMBED_URL}
                      title="Cómo crear e insertar los registros de tienda_mysql"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E0DFDC] px-5 py-3.5 text-sm">
                    <p className="font-medium text-[#191919]">
                      Video guía: cómo ejecutar los scripts <span className="font-mono text-[#0A66C2]">CREATE</span> e <span className="font-mono text-[#057642]">INSERT</span> en MySQL Workbench
                    </p>
                    <a
                      href={CREATE_INSERT_VIDEO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline whitespace-nowrap"
                    >
                      <span>Ver en YouTube</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                {/* Downloadable SQL Script & MySQL Workbench 9.2 Guide */}
                <div className="rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-9">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-[#5E5E5E]">
                        <span className="font-semibold text-[#0A66C2]">
                          Script descargable
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-[#191919]">
                          {TIENDA_MYSQL_SCRIPT_FILENAME}
                        </span>
                      </div>
                      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#191919] sm:text-4xl">
                        Descargá y ejecutá la base en MySQL Workbench 9.2
                      </h1>
                      <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#4B4B4B]">
                        Acá tenés el script SQL completo para crear <span className="font-mono font-semibold text-[#191919]">tienda_mysql</span> y sus 8 tablas con claves primarias, foráneas y restricciones ya listas.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={selectDatabaseGuide}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Ver DER y tablas</span>
                    </button>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={TIENDA_MYSQL_SCRIPT_URL}
                      download={TIENDA_MYSQL_SCRIPT_FILENAME}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      <span>Descargar script (.sql)</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopySqlScript()}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                    >
                      {scriptCopied ? (
                        <>
                          <Check className="h-4 w-4 text-[#057642]" />
                          <span className="text-[#057642]">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copiar script</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Step-by-step Workbench 9.2 Guide */}
                  <div className="mt-8 border-t border-[#E0DFDC] pt-7">
                    <h2 className="text-xl font-bold tracking-tight text-[#191919]">
                      Guía paso a paso para correrlo en MySQL Workbench 9.2
                    </h2>
                    <ol className="mt-5 grid gap-5 md:grid-cols-2">
                      {WORKBENCH_RUN_STEPS.map((item) => (
                        <li
                          key={item.step}
                          className="flex items-start gap-3.5 rounded-lg border border-[#E0DFDC] bg-[#FAF9F7] p-5"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0A66C2] font-mono text-sm font-bold text-white tabular-nums">
                            {item.step}
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#191919]">
                              {item.title}
                            </h3>
                            <p className="mt-1.5 text-[15px] leading-relaxed text-[#333333]">
                              {item.description}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-5 text-[15px] leading-relaxed text-amber-950">
                      <p className="font-bold">Consejos rápidos si aparece algún error</p>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5">
                        <li>
                          La primera línea incluye <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">DROP DATABASE IF EXISTS tienda_mysql;</code>: si volvés a ejecutar todo el script, borra la base anterior y la vuelve a crear limpia desde cero (se pierden los datos que hayas cargado a mano).
                        </li>
                        <li>
                          Dejá las tablas en el mismo orden del archivo: así cada clave foránea (<code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">FOREIGN KEY</code>) encuentra la tabla a la que hace referencia.
                        </li>
                        <li>
                          Si <span className="font-mono font-semibold">MySQL Workbench 9.2</span> te marca un aviso de versión o no conecta, confirmá que el servicio de <span className="font-semibold">MySQL Server</span> esté iniciado en tu sistema.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Preview of exact SQL script */}
                  <div className="mt-8 overflow-hidden rounded-lg border border-[#1E293B] bg-[#0F172A]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] bg-[#1E293B]/80 px-4 py-2.5 text-xs text-slate-300">
                      <div className="flex items-center gap-2 font-mono font-medium">
                        <FileCode2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
                        <span>{TIENDA_MYSQL_SCRIPT_FILENAME}</span>
                      </div>
                      <span className="tabular-nums text-slate-400">
                        8 tablas · MySQL
                      </span>
                    </div>
                    <pre className="max-h-[420px] overflow-auto p-5 font-mono text-sm leading-relaxed text-slate-100">
                      <code>{TIENDA_MYSQL_SQL_SCRIPT}</code>
                    </pre>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E0DFDC] pt-6">
                    <p className="text-base text-[#4B4B4B]">
                      Siguiente paso: cargá los datos de ejemplo en las 8 tablas de <span className="font-mono font-semibold text-[#191919]">tienda_mysql</span>.
                    </p>
                    <button
                      type="button"
                      onClick={selectInsertScript}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                    >
                      <span>Ir al script INSERT</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : activeSection === 'insert-script' && !shouldLockExtraModules ? (
              <div className="mx-auto max-w-5xl space-y-6">
                {/* Walkthrough video: CREATE & INSERT */}
                <div className="overflow-hidden rounded-xl border border-[#E0DFDC] bg-white shadow-sm">
                  <div className="relative aspect-video w-full bg-black">
                    <iframe
                      className="h-full w-full border-0"
                      src={CREATE_INSERT_VIDEO_EMBED_URL}
                      title="Cómo crear e insertar los registros de tienda_mysql"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E0DFDC] px-5 py-3.5 text-sm">
                    <p className="font-medium text-[#191919]">
                      Video guía: cómo ejecutar los scripts <span className="font-mono text-[#0A66C2]">CREATE</span> e <span className="font-mono text-[#057642]">INSERT</span> en MySQL Workbench
                    </p>
                    <a
                      href={CREATE_INSERT_VIDEO_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] hover:underline whitespace-nowrap"
                    >
                      <span>Ver en YouTube</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div className="rounded-xl border border-[#E0DFDC] bg-white p-6 sm:p-9">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-[#5E5E5E]">
                        <span className="font-semibold text-[#057642]">
                          Datos de ejemplo
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-[#191919]">
                          {TIENDA_MYSQL_INSERT_FILENAME}
                        </span>
                      </div>
                      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#191919] sm:text-4xl">
                        Cargá los datos con el script INSERT
                      </h1>
                      <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#4B4B4B]">
                        Este script puebla las 8 tablas de <span className="font-mono font-semibold text-[#191919]">tienda_mysql</span> en el orden exacto de sus claves foráneas: 5 categorías padre, 11 subcategorías, 30 productos, 20 clientes, 10 empleados, 25 pedidos, 41 detalles de pedido, 20 reseñas y 29 etiquetas.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={selectSqlScript}
                      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>Ver script CREATE</span>
                    </button>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={TIENDA_MYSQL_INSERT_URL}
                      download={TIENDA_MYSQL_INSERT_FILENAME}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#057642] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      <span>Descargar script (.sql)</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyInsertScript()}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                    >
                      {insertCopied ? (
                        <>
                          <Check className="h-4 w-4 text-[#057642]" />
                          <span className="text-[#057642]">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copiar script</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Step-by-step guide */}
                  <div className="mt-8 border-t border-[#E0DFDC] pt-7">
                    <h2 className="text-xl font-bold tracking-tight text-[#191919]">
                      Guía paso a paso para ejecutar los INSERT en MySQL Workbench 9.2
                    </h2>
                    <ol className="mt-5 grid gap-5 md:grid-cols-2">
                      {WORKBENCH_INSERT_STEPS.map((item) => (
                        <li
                          key={item.step}
                          className="flex items-start gap-3.5 rounded-lg border border-[#E0DFDC] bg-[#FAF9F7] p-5"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#057642] font-mono text-sm font-bold text-white tabular-nums">
                            {item.step}
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#191919]">
                              {item.title}
                            </h3>
                            <p className="mt-1.5 text-[15px] leading-relaxed text-[#333333]">
                              {item.description}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-5 text-[15px] leading-relaxed text-amber-950">
                      <p className="font-bold">Consejos rápidos si aparece algún error</p>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5">
                        <li>
                          Si ves <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">No database selected</code>, hacé doble clic en <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">tienda_mysql</code> dentro del panel <strong>Schemas</strong> o agregá <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">USE tienda_mysql;</code> en la primera línea.
                        </li>
                        <li>
                          Si ves <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">Duplicate entry</code>, significa que ya ejecutaste este archivo antes. Para recargar todo limpio, corré primero <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">tienda_mysql.sql</code> y luego volvé a ejecutar <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">insert_tienda_mysql.sql</code>.
                        </li>
                        <li>
                          Si aparece un error de clave foránea (<code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-sm">foreign key constraint fails</code>), ejecutá todo el script completo en lugar de correr bloques sueltos fuera de orden.
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Preview of exact INSERT SQL script */}
                  <div className="mt-8 overflow-hidden rounded-lg border border-[#1E293B] bg-[#0F172A]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] bg-[#1E293B]/80 px-4 py-2.5 text-xs text-slate-300">
                      <div className="flex items-center gap-2 font-mono font-medium">
                        <FileCode2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                        <span>{TIENDA_MYSQL_INSERT_FILENAME}</span>
                      </div>
                      <span className="tabular-nums text-slate-400">
                        9 bloques INSERT · 191 registros
                      </span>
                    </div>
                    <pre className="max-h-[420px] overflow-auto p-5 font-mono text-sm leading-relaxed text-slate-100">
                      <code>{TIENDA_MYSQL_INSERT_SCRIPT}</code>
                    </pre>
                  </div>

                  {orderedLessons.length > 0 && (
                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E0DFDC] pt-6">
                      <p className="text-base text-[#4B4B4B]">
                        ¿Ya tenés creada y cargada <span className="font-mono font-semibold text-[#191919]">tienda_mysql</span>? Empezá a consultarla en las clases.
                      </p>
                      <button
                        type="button"
                        onClick={() => selectLesson(orderedLessons[0].id)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#0A66C2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                      >
                        <span>Ir a la primera clase</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (activeSection === 'sql-script' || activeSection === 'insert-script') && shouldLockExtraModules ? (
              <div className="mx-auto max-w-3xl">
                <div className="rounded-xl border border-[#E0DFDC] bg-white p-7 text-center sm:p-10">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F2EE] text-[#5E5E5E]">
                    <Lock className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-wide text-[#0A66C2]">
                    Materiales del curso completo
                  </p>
                  <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919]">
                    {activeSection === 'sql-script'
                      ? 'Script SQL tienda_mysql.sql'
                      : 'Script INSERT de datos'}
                  </h1>
                  <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5E5E5E] sm:text-base">
                    En la versión gratuita podés acceder a la guía de Instalación de MySQL Workbench y a la Metodología de la base de datos. Con el curso completo desbloqueás la descarga de los scripts SQL e INSERT.
                  </p>
                  <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(true)}
                      className="inline-flex items-center justify-center rounded-full bg-[#0A66C2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                    >
                      Comprar curso completo ({formattedCoursePrice})
                    </button>
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-[#057642] bg-emerald-50 px-5 py-3 text-sm font-semibold text-[#057642] transition-colors hover:bg-emerald-100 whitespace-nowrap"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Hablar por WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ) : activeLesson && isActiveLessonLocked ? (
              <div className="mx-auto max-w-3xl">
                <div className="rounded-xl border border-[#E0DFDC] bg-white p-7 text-center sm:p-10">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F2EE] text-[#5E5E5E]">
                    <Lock className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-4 font-mono text-xs font-semibold text-[#0A66C2] tabular-nums">
                    Módulo {String(activeLesson.moduleNumber).padStart(2, '0')} · Clase {activeLesson.lessonOrder}
                  </p>
                  <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919]">
                    {activeLesson.title}
                  </h1>
                  <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5E5E5E] sm:text-base">
                    Esta clase forma parte del curso completo. Con tu compra de pago único desbloqueás todos los módulos, ejercicios prácticos, proyecto final y certificado de por vida.
                  </p>

                  <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(true)}
                      className="inline-flex items-center justify-center rounded-full bg-[#0A66C2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182] whitespace-nowrap"
                    >
                      Comprar curso completo ({formattedCoursePrice})
                    </button>
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-full border border-[#057642] bg-emerald-50 px-5 py-3 text-sm font-semibold text-[#057642] transition-colors hover:bg-emerald-100 whitespace-nowrap"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Hablar por WhatsApp</span>
                      </a>
                    )}
                    {firstDemoLesson && (
                      <button
                        type="button"
                        onClick={() => selectLesson(firstDemoLesson.id)}
                        className="inline-flex items-center justify-center rounded-full border border-[#BDBCB8] bg-white px-5 py-3 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F4F2EE] whitespace-nowrap"
                      >
                        Volver a una clase demo
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : activeLesson ? (
              <div className="mx-auto max-w-4xl space-y-5">
                <YouTubePlayer
                  videoIdOrUrl={activeLesson.youtubeId}
                  title={activeLesson.title}
                  isCompleted={isActiveLessonDone}
                  onEnded={() => handleVideoEnded(activeLesson.id)}
                  onManualMarkCompleted={() =>
                    void setLessonCompleted(activeLesson.id, true, 'manual')
                  }
                />

                {progressNotice && (
                  <div
                    role="status"
                    className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
                      progressNotice.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {progressNotice.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#057642]" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" />
                    )}
                    <span>{progressNotice.text}</span>
                  </div>
                )}

                <div className="rounded-xl border border-[#E0DFDC] bg-white p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E5E5E]">
                        <span className="font-mono font-semibold text-[#0A66C2] tabular-nums">
                          Módulo {String(activeLesson.moduleNumber).padStart(2, '0')}
                        </span>
                        {activeModuleStat && activeModuleStat.total > 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {activeModuleStat.done}/{activeModuleStat.total} vistas en este módulo
                            </span>
                          </>
                        )}
                        {activeLesson.duration && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{activeLesson.duration}</span>
                          </>
                        )}
                        {isDemoActive && activeLesson.isDemo ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#0A66C2]">Clase demo</span>
                          </>
                        ) : activeLesson.isFree ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-[#057642]">Abierta</span>
                          </>
                        ) : null}
                      </div>
                      <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#191919] sm:text-3xl">
                        {activeLesson.title}
                      </h1>
                    </div>

                    <button
                      type="button"
                      disabled={savingLessonId === activeLesson.id}
                      onClick={() => handleToggleCompleted(activeLesson.id)}
                      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-70 whitespace-nowrap ${
                        isActiveLessonDone
                          ? 'border border-[#057642] bg-emerald-50 text-[#057642] hover:bg-emerald-100'
                          : 'bg-[#0A66C2] text-white hover:bg-[#004182]'
                      }`}
                    >
                      {savingLessonId === activeLesson.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      <span>
                        {isActiveLessonDone
                          ? 'Vista · Completada'
                          : 'Marcar como vista'}
                      </span>
                    </button>
                  </div>

                  {activeLesson.description && (
                    <p className="mt-4 max-w-3xl text-base leading-relaxed text-[#4B4B4B]">
                      {activeLesson.description}
                    </p>
                  )}

                  {activeLesson.resourcesUrl && (
                    <div className="mt-4">
                      <a
                        href={activeLesson.resourcesUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-[#0A66C2] bg-[#EAF3FC]/60 px-4 py-2 text-xs font-semibold text-[#0A66C2] transition-colors hover:bg-[#EAF3FC]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Abrir recursos de la clase</span>
                      </a>
                    </div>
                  )}

                  <div className="mt-6 flex flex-col gap-3 border-t border-[#E0DFDC] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    {previousLesson ? (
                      <button
                        type="button"
                        onClick={() => selectLesson(previousLesson.id)}
                        className="inline-flex items-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-4 py-2 text-sm font-medium text-[#191919] transition-colors hover:bg-[#F4F2EE]"
                      >
                        <ChevronLeft className="h-4 w-4 shrink-0" />
                        {isLessonLocked(previousLesson) && (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#5E5E5E]" aria-hidden="true" />
                        )}
                        <span className="max-w-[220px] truncate">
                          Anterior: {previousLesson.title}
                        </span>
                      </button>
                    ) : (
                      <span />
                    )}

                    {nextLesson && (
                      <button
                        type="button"
                        onClick={() => selectLesson(nextLesson.id)}
                        className={`inline-flex items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                          isLessonLocked(nextLesson)
                            ? 'border-[#BDBCB8] bg-[#FAF9F7] text-[#5E5E5E] hover:bg-[#F1EFEA]'
                            : 'border-[#0A66C2] bg-white text-[#0A66C2] hover:bg-[#EAF3FC]'
                        }`}
                      >
                        {isLessonLocked(nextLesson) && (
                          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span className="max-w-[220px] truncate">
                          Siguiente: {nextLesson.title}
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-xl border border-[#E0DFDC] bg-white text-center">
                <p className="text-sm text-[#5E5E5E]">
                  Todavía no hay módulos cargados en el campus.
                </p>
              </div>
            )}
          </main>
        </div>
      )}

      {lockedModuleName && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="locked-module-modal-title"
          onClick={() => setLockedModuleName(null)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-[#E0DFDC] bg-white p-6 text-center shadow-xl sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLockedModuleName(null)}
              aria-label="Cerrar ventana"
              className="absolute right-4 top-4 rounded-full p-1.5 text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F2EE] text-[#5E5E5E]">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>

            <p className="mt-4 font-mono text-xs font-semibold uppercase tracking-wide text-[#0A66C2]">
              {isDemoActive ? 'Acceso demo' : 'Contenido del curso completo'}
            </p>
            <h2
              id="locked-module-modal-title"
              className="mt-1.5 text-xl font-bold tracking-tight text-[#191919]"
            >
              {lockedModuleName}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#5E5E5E]">
              {lockedModuleName.toLowerCase().includes('script')
                ? 'En la versión gratuita podés ver Instalación de MySQL Workbench y Metodología. Con el curso completo desbloqueás los scripts descargables, todos los módulos avanzados, ejercicios prácticos y tu certificado de por vida.'
                : isDemoActive
                  ? 'Tu demo incluye los Módulos 01, 02, 03 y Consultas Simples. Con el curso completo desbloqueás este módulo, los scripts descargables, todos los ejercicios prácticos, proyecto final y certificado de por vida.'
                  : 'Este contenido forma parte del curso completo. Con tu compra de pago único desbloqueás todas las clases, scripts descargables, ejercicios prácticos y tu certificado de por vida.'}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setLockedModuleName(null);
                  setCheckoutOpen(true);
                }}
                className="inline-flex w-full items-center justify-center rounded-full bg-[#0A66C2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#004182]"
              >
                Comprar curso completo ({formattedCoursePrice})
              </button>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#057642] bg-emerald-50 px-5 py-2.5 text-sm font-semibold text-[#057642] transition-colors hover:bg-emerald-100"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Hablar por WhatsApp</span>
                </a>
              )}

              {!whatsappUrl && supportEmail && (
                <a
                  href={`mailto:${supportEmail}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#BDBCB8] bg-white px-5 py-2.5 text-sm font-semibold text-[#191919] transition-colors hover:bg-[#F4F2EE]"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Contactar por email</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setLockedModuleName(null)}
                className="mt-1 rounded-full px-4 py-2 text-xs font-medium text-[#5E5E5E] transition-colors hover:bg-[#F4F2EE] hover:text-[#191919]"
              >
                {isDemoActive ? 'Seguir en la demo' : 'Cerrar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CheckoutModal
        open={checkoutOpen}
        initialEmail={userEmail}
        onClose={() => setCheckoutOpen(false)}
      />
      <CertificateModal
        open={certificateOpen}
        userEmail={userEmail}
        userId={userId}
        totalLessons={orderedLessons.length}
        onClose={() => setCertificateOpen(false)}
      />
    </div>
  );
}
