/**
 * Configuración centralizada de la landing principal ("/") de DoctaDataBI.
 *
 * REGLA DE PRODUCCIÓN:
 * - Todo campo marcado como "[COMPLETAR]" (o vacío / false / null) NO se
 *   renderiza en producción.
 * - En modo desarrollo (import.meta.env.DEV), se emite una advertencia en
 *   consola listando los campos pendientes para completar.
 */

import luciaAvatar from '../assets/images/avatar_lucia_martinez_1798505559428.jpg';
import martinAvatar from '../assets/images/avatar_martin_ferreira_1798505559632.jpg';
import carolinaAvatar from '../assets/images/avatar_carolina_gomez_1798505559518.jpg';

export const PLACEHOLDER_TOKEN = '[COMPLETAR]';

export interface CourseInstallmentsConfig {
  enabled: boolean;
  count: number;
  text: string;
}

export interface CoursePromoConfig {
  enabled: boolean;
  originalPriceARS: number | null;
  endsAt: string | null;
  label: string;
}

export interface CourseConfig {
  title: string;
  priceARS: number;
  currency: 'ARS';
  modulesCount: number;
  installments: CourseInstallmentsConfig;
  engine: string;
  totalVideoHours: string;
  totalExercises: string;
  prerequisites: string;
  lastUpdated: string;
  certificateType: string;
  promo: CoursePromoConfig;
}

export interface SeoConfig {
  siteUrl: string;
  title: string;
  description: string;
  ogImage: string;
  locale: string;
}

export interface GuaranteeConfig {
  enabled: boolean;
  days: number;
  shortLabel: string;
  title: string;
  description: string;
}

export interface SampleLessonConfig {
  enabled: boolean;
  title: string;
  duration: string;
  description: string;
  embedUrl: string;
  thumbnailUrl: string;
}

export interface InstructorConfig {
  name: string;
  role: string;
  bio: string;
  photoUrl: string;
  linkedinUrl: string;
  credentials: string[];
}

export interface ModuleConfig {
  number: number;
  title: string;
  duration: string;
  description: string;
  lessons: string[];
}

export interface TestimonialConfig {
  id: string;
  name: string;
  initials: string;
  avatarBg: string;
  role: string;
  location: string;
  outcome: string;
  quote: string;
  date: string;
  photoUrl: string;
  linkedinUrl: string;
}

export interface ReviewsMetaConfig {
  verifiedCount: number;
  averageRating: number | null;
}

export interface AudienceProfile {
  id: string;
  title: string;
  description: string;
}

export interface FeatureHighlight {
  id: string;
  title: string;
  description: string;
  iconKey: 'code' | 'briefcase' | 'chart' | 'infinity' | 'award';
  spanFull?: boolean;
}

export interface FaqItemConfig {
  id: string;
  question: string;
  answer: string;
}

export interface ContactConfig {
  supportEmail: string;
  whatsappUrl: string;
  instagramUrl: string;
  linkedinUrl: string;
}

export interface LegalConfig {
  termsUrl: string;
  privacyUrl: string;
}

export interface LandingConfig {
  brandName: string;
  paymentMethodsText: string;
  /**
   * Controla la visibilidad del banner de logos de empresas en la landing.
   * Activado a pedido del usuario; verificar que las marcas mostradas cuenten
   * con respaldo real (alumnos o compras verificadas).
   */
  showCompanyLogos: boolean;
  stats: {
    studentsCount: number | null;
  };
  course: CourseConfig;
  seo: SeoConfig;
  guarantee: GuaranteeConfig;
  sampleLesson: SampleLessonConfig;
  instructor: InstructorConfig;
  modules: ModuleConfig[];
  testimonials: TestimonialConfig[];
  reviewsMeta: ReviewsMetaConfig;
  audience: AudienceProfile[];
  features: FeatureHighlight[];
  faq: FaqItemConfig[];
  contact: ContactConfig;
  legal: LegalConfig;
}

export const LANDING_CONFIG: LandingConfig = {
  brandName: 'DoctaDataBI',
  paymentMethodsText:
    'Pagos procesados de forma segura por Mercado Pago (crédito, débito y dinero en cuenta).',
  showCompanyLogos: true,
  stats: {
    studentsCount: null,
  },
  course: {
    title: 'Curso de SQL desde cero',
    priceARS: 14900,
    currency: 'ARS',
    modulesCount: 16,
    installments: {
      enabled: false,
      count: 0,
      text: PLACEHOLDER_TOKEN,
    },
    engine: PLACEHOLDER_TOKEN,
    totalVideoHours: PLACEHOLDER_TOKEN,
    totalExercises: PLACEHOLDER_TOKEN,
    prerequisites: PLACEHOLDER_TOKEN,
    lastUpdated: PLACEHOLDER_TOKEN,
    certificateType: PLACEHOLDER_TOKEN,
    promo: {
      enabled: true,
      originalPriceARS: 29800,
      endsAt: null,
      label: '50% OFF',
    },
  },
  seo: {
    siteUrl: PLACEHOLDER_TOKEN,
    title: 'DoctaDataBI — Curso de SQL desde cero en 16 módulos',
    description:
      'Curso de SQL desde cero, 90% práctico y 100% online para Argentina. 16 módulos, acceso de por vida y pago único con Mercado Pago.',
    ogImage: '/og-image.jpg',
    locale: 'es_AR',
  },
  guarantee: {
    enabled: false,
    days: 0,
    shortLabel: PLACEHOLDER_TOKEN,
    title: PLACEHOLDER_TOKEN,
    description: PLACEHOLDER_TOKEN,
  },
  sampleLesson: {
    enabled: false,
    title: PLACEHOLDER_TOKEN,
    duration: PLACEHOLDER_TOKEN,
    description: PLACEHOLDER_TOKEN,
    embedUrl: PLACEHOLDER_TOKEN,
    thumbnailUrl: PLACEHOLDER_TOKEN,
  },
  instructor: {
    name: PLACEHOLDER_TOKEN,
    role: PLACEHOLDER_TOKEN,
    bio: PLACEHOLDER_TOKEN,
    photoUrl: PLACEHOLDER_TOKEN,
    linkedinUrl: PLACEHOLDER_TOKEN,
    credentials: [PLACEHOLDER_TOKEN],
  },
  modules: Array.from({ length: 16 }, (_, idx) => ({
    number: idx + 1,
    title: PLACEHOLDER_TOKEN,
    duration: PLACEHOLDER_TOKEN,
    description: PLACEHOLDER_TOKEN,
    lessons: [PLACEHOLDER_TOKEN],
  })),
  testimonials: [
    {
      id: 'lucia-martinez',
      name: 'Lucía Martínez',
      initials: 'LM',
      avatarBg: 'bg-[#0A66C2] text-white',
      role: 'Analista de Reporting',
      location: 'Córdoba',
      outcome: 'Cruzando tablas con INNER JOIN y GROUP BY en dos semanas',
      quote:
        'Arranqué sin saber escribir un SELECT y armaba todo en Excel a mano. En dos semanas ya estaba cruzando tablas con INNER JOIN y GROUP BY para el cierre mensual del área. Claro, directo y sin relleno.',
      date: PLACEHOLDER_TOKEN,
      photoUrl: luciaAvatar,
      linkedinUrl: PLACEHOLDER_TOKEN,
    },
    {
      id: 'martin-ferreira',
      name: 'Martín Ferreira',
      initials: 'MF',
      avatarBg: 'bg-[#057642] text-white',
      role: 'Analista Comercial Jr.',
      location: 'Buenos Aires',
      outcome: 'Preparado para entrevistas técnicas de BI',
      quote:
        'Lo compré para prepararme para una entrevista técnica de BI y me salvó. La parte de subconsultas y agregaciones está explicada con ejemplos reales que después te terminan tomando en el trabajo.',
      date: PLACEHOLDER_TOKEN,
      photoUrl: martinAvatar,
      linkedinUrl: PLACEHOLDER_TOKEN,
    },
    {
      id: 'carolina-gomez',
      name: 'Carolina Gómez',
      initials: 'CG',
      avatarBg: 'bg-[#334155] text-white',
      role: 'Especialista en Operaciones',
      location: 'Rosario',
      outcome: 'SQL aplicado rápido en el trabajo diario',
      quote:
        'Me encantó poder ir a mi ritmo y marcar cada clase en el campus. Por $15.000 pago único es una inversión mínima para lo rápido que aplicás SQL en la oficina todos los días.',
      date: PLACEHOLDER_TOKEN,
      photoUrl: carolinaAvatar,
      linkedinUrl: PLACEHOLDER_TOKEN,
    },
  ],
  reviewsMeta: {
    verifiedCount: 3,
    averageRating: null,
  },
  audience: [
    {
      id: 'excel-users',
      title: 'Trabajás con Excel y los cruces se te quedan cortos',
      description:
        'Pasás horas uniendo planillas a mano y querés consultar grandes volúmenes de datos con precisión, velocidad y menos errores.',
    },
    {
      id: 'business-roles',
      title: 'Estudiás o trabajás en negocio, finanzas u operaciones',
      description:
        'Necesitás sacar tus propios indicadores y hablar el mismo idioma que los equipos de datos sin depender de terceros para cada reporte.',
    },
    {
      id: 'interviews',
      title: 'Te preparás para roles junior de datos o BI',
      description:
        'Buscás una base sólida y práctica para resolver desafíos técnicos con SELECT, JOIN, agregaciones y subconsultas.',
    },
  ],
  features: [
    {
      id: 'practica-real',
      title: 'Escribís consultas reales desde la primera clase',
      description:
        'Cada módulo trae ejercicios aplicados para dominar filtros, cruces con JOIN, agrupaciones, métricas y subconsultas con casos concretos.',
      iconKey: 'code',
    },
    {
      id: 'proyecto-portafolio',
      title: 'Un proyecto de negocio listo para tu portafolio',
      description:
        'Recorrés un caso de punta a punta —exploración, limpieza de datos y consultas analíticas— para mostrar en entrevistas o en tu LinkedIn.',
      iconKey: 'briefcase',
    },
    {
      id: 'enfoque-bi',
      title: 'Directo al trabajo real de Business Intelligence',
      description:
        'Sin teoría de relleno: aprendés las técnicas y patrones de consulta que usan todos los días los equipos de reporting y análisis comercial.',
      iconKey: 'chart',
    },
    {
      id: 'acceso-de-por-vida',
      title: 'Cursás a tu ritmo, sin vencimientos ni cuotas',
      description:
        'Entrás al campus cuando podés, retomás donde dejaste con tu progreso guardado y volvés a repasar cada clase cuando la necesitás.',
      iconKey: 'infinity',
    },
    {
      id: 'certificado',
      title: 'Certificado de finalización para tu CV y LinkedIn',
      description:
        'Al completar el 100% de las clases generás tu certificado personalizado con código único en alta resolución.',
      iconKey: 'award',
      spanFull: true,
    },
  ],
  faq: [
    {
      id: 'conocimientos-previos',
      question: '¿Necesito saber programar o tener experiencia previa?',
      answer: PLACEHOLDER_TOKEN,
    },
    {
      id: 'motor-sql',
      question: '¿Qué motor de base de datos se usa en el curso?',
      answer: PLACEHOLDER_TOKEN,
    },
    {
      id: 'como-accedo',
      question: '¿Cómo recibo el acceso después de pagar?',
      answer:
        'Apenas se acredita tu pago en Mercado Pago, te llega un email con la invitación para crear tu contraseña e ingresar al campus online.',
    },
    {
      id: 'medios-de-pago',
      question: '¿Con qué medios de pago puedo abonar?',
      answer:
        'Abonás en pesos argentinos a través de Mercado Pago, con tarjeta de crédito, débito o dinero en cuenta.',
    },
    {
      id: 'cuanto-dura-acceso',
      question: '¿Por cuánto tiempo tengo acceso al curso?',
      answer:
        'El acceso es de por vida. Es un pago único, sin suscripciones, cuotas mensuales ni vencimientos.',
    },
    {
      id: 'carga-horaria',
      question: '¿Cuántas horas de contenido tiene y cuánto me lleva terminarlo?',
      answer: PLACEHOLDER_TOKEN,
    },
    {
      id: 'garantia',
      question: '¿Tiene garantía o política de devolución?',
      answer: PLACEHOLDER_TOKEN,
    },
    {
      id: 'factura',
      question: '¿Emiten factura por la compra?',
      answer: PLACEHOLDER_TOKEN,
    },
    {
      id: 'soporte',
      question: '¿Tengo dónde hacer consultas si me trabo en una clase?',
      answer: PLACEHOLDER_TOKEN,
    },
  ],
  contact: {
    supportEmail: PLACEHOLDER_TOKEN,
    whatsappUrl: PLACEHOLDER_TOKEN,
    instagramUrl: PLACEHOLDER_TOKEN,
    linkedinUrl: PLACEHOLDER_TOKEN,
  },
  legal: {
    termsUrl: PLACEHOLDER_TOKEN,
    privacyUrl: PLACEHOLDER_TOKEN,
  },
};

export function isConfigured(value: string | null | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed !== PLACEHOLDER_TOKEN && !trimmed.includes(PLACEHOLDER_TOKEN);
}

export function formatARS(amount: number): string {
  return `$${new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function hasEnoughRatingData(config: LandingConfig = LANDING_CONFIG): boolean {
  return (
    config.reviewsMeta.verifiedCount >= 20 &&
    typeof config.reviewsMeta.averageRating === 'number' &&
    config.reviewsMeta.averageRating > 0
  );
}

export function getVisibleModules(config: LandingConfig = LANDING_CONFIG): ModuleConfig[] {
  return config.modules.filter((mod) => isConfigured(mod.title));
}

export function getVisibleFaq(config: LandingConfig = LANDING_CONFIG): FaqItemConfig[] {
  return config.faq.filter((item) => isConfigured(item.question) && isConfigured(item.answer));
}

export function isInstructorVisible(config: LandingConfig = LANDING_CONFIG): boolean {
  return isConfigured(config.instructor.name) && isConfigured(config.instructor.bio);
}

export function isGuaranteeVisible(config: LandingConfig = LANDING_CONFIG): boolean {
  return (
    config.guarantee.enabled &&
    config.guarantee.days > 0 &&
    isConfigured(config.guarantee.description)
  );
}

export function isSampleLessonVisible(config: LandingConfig = LANDING_CONFIG): boolean {
  return (
    config.sampleLesson.enabled &&
    isConfigured(config.sampleLesson.embedUrl) &&
    isConfigured(config.sampleLesson.title)
  );
}

export function isPromoActive(config: LandingConfig = LANDING_CONFIG): boolean {
  const { promo } = config.course;
  if (!promo.enabled || !promo.originalPriceARS) return false;
  if (!promo.endsAt) return true;
  const endsAtMs = Date.parse(promo.endsAt);
  if (Number.isNaN(endsAtMs)) return false;
  return endsAtMs > Date.now();
}

export function getMissingConfigFields(config: LandingConfig = LANDING_CONFIG): string[] {
  const missing: string[] = [];
  const check = (label: string, value: string | null | undefined) => {
    if (!isConfigured(value)) missing.push(label);
  };

  check('course.engine', config.course.engine);
  check('course.totalVideoHours', config.course.totalVideoHours);
  check('course.totalExercises', config.course.totalExercises);
  check('course.prerequisites', config.course.prerequisites);
  check('course.lastUpdated', config.course.lastUpdated);
  check('course.certificateType', config.course.certificateType);
  if (!config.course.installments.enabled) {
    missing.push('course.installments (deshabilitado / texto pendiente)');
  }
  if (!isInstructorVisible(config)) {
    missing.push('instructor (name, role, bio, photoUrl, linkedinUrl, credentials)');
  }
  if (getVisibleModules(config).length === 0) {
    missing.push('modules[0..15] (temario completo oculto hasta completar)');
  }
  if (!isGuaranteeVisible(config)) {
    missing.push('guarantee (deshabilitada / días y condiciones pendientes)');
  }
  if (!isSampleLessonVisible(config)) {
    missing.push('sampleLesson (deshabilitada / URL de clase de muestra pendiente)');
  }
  if (config.stats.studentsCount === null) {
    missing.push('stats.studentsCount (opcional, oculto hasta verificar)');
  }
  check('seo.siteUrl', config.seo.siteUrl);
  check('contact.supportEmail', config.contact.supportEmail);
  check('contact.whatsappUrl', config.contact.whatsappUrl);
  check('contact.instagramUrl', config.contact.instagramUrl);
  check('contact.linkedinUrl', config.contact.linkedinUrl);
  check('legal.termsUrl', config.legal.termsUrl);
  check('legal.privacyUrl', config.legal.privacyUrl);

  config.testimonials.forEach((t) => {
    if (!isConfigured(t.date)) missing.push(`testimonials.${t.id}.date`);
    if (!isConfigured(t.photoUrl)) missing.push(`testimonials.${t.id}.photoUrl (opcional)`);
    if (!isConfigured(t.linkedinUrl)) missing.push(`testimonials.${t.id}.linkedinUrl (opcional)`);
  });

  config.faq.forEach((item) => {
    if (!isConfigured(item.answer)) {
      missing.push(`faq.${item.id}.answer`);
    }
  });

  return missing;
}

let hasWarnedMissing = false;
export function warnMissingConfigInDev(config: LandingConfig = LANDING_CONFIG): void {
  if (!import.meta.env.DEV || hasWarnedMissing) return;
  hasWarnedMissing = true;
  const missing = getMissingConfigFields(config);
  if (missing.length > 0) {
    console.warn(
      `[DoctaDataBI Landing] ${missing.length} campo(s) [COMPLETAR] pendientes en src/config/landing.ts (las secciones vacías están ocultas):\n- ${missing.join('\n- ')}`
    );
  }
}
