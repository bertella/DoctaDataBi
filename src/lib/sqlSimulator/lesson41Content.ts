import {
  validateReto1,
  validateReto2,
  validateReto3,
  type ChallengeValidationResult,
} from './challengeValidator';
import type { SqlExecutionResult } from './sqlEngine';

export interface LessonExample {
  label: string;
  sql: string;
  note?: string;
}

export interface LessonReferenceTable {
  headers: string[];
  rows: string[][];
}

export interface LessonSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  paragraphs: string[];
  table?: LessonReferenceTable;
  callout?: {
    title: string;
    text: string;
    tone: 'info' | 'warning' | 'emerald';
  };
  examples: LessonExample[];
}

export interface LessonChallenge {
  id: string;
  number: number;
  title: string;
  description: string;
  starterSql: string;
  conceptualHint: string;
  structureSkeleton: string;
  solutionSql: string;
  validate: (
    rawSql: string,
    execResult: SqlExecutionResult,
    priorFailedAttempts: number
  ) => ChallengeValidationResult;
}

export const LESSON_41_DEFAULT_QUERY = '-- Escribí tu consulta acá\n';

export const LESSON_41_SECTIONS: LessonSection[] = [
  {
    id: 'que-hace-select',
    number: '01',
    title: '¿Qué hace SELECT?',
    summary: 'Leé información de tus tablas sin modificar ni borrar nada.',
    paragraphs: [
      'SELECT es la instrucción más usada en SQL. Su único trabajo es leer datos y mostrártelos en forma de tabla: no modifica precios, no borra filas y no rompe nada en la base.',
      'En tu entorno local (MySQL Workbench), antes de consultar tenés que indicar qué base usar con USE tienda_mysql;. Acá en el simulador ya está seleccionada por defecto, pero podés probar ese comando igual.',
    ],
    callout: {
      title: 'Tip para MySQL Workbench',
      text: 'Al abrir una pestaña nueva en tu computadora, corré USE tienda_mysql; una vez (o hacé doble clic en la base para que quede en negrita) y después ejecutá tus SELECT.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Seleccionar la base de datos',
        sql: 'USE tienda_mysql;',
        note: 'Equivalente exacto al comando que usás en MySQL Workbench.',
      },
      {
        label: 'Tu primera consulta real',
        sql: 'SELECT nombre, precio FROM productos;',
      },
    ],
  },
  {
    id: 'sintaxis-y-orden-mental',
    number: '02',
    title: 'Sintaxis básica y orden mental',
    summary: 'Escribís SELECT primero, pero el motor piensa primero en FROM.',
    paragraphs: [
      'Al escribir SQL seguís un orden fijo: primero SELECT (qué columnas querés ver) y después FROM (de qué tabla salen).',
      'El motor de MySQL lo piensa al revés: primero ejecuta FROM para ubicar la tabla y recién después SELECT para quedarse con las columnas pedidas. Recordalo siempre cuando sumes filtros y JOINs.',
    ],
    callout: {
      title: 'Regla mental en 2 pasos',
      text: '1° FROM productos → “Abrí la tabla productos”.  2° SELECT nombre, precio → “Mostrame solo esas dos columnas”.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Forma clara con saltos de línea',
        sql: 'SELECT nombre, precio\nFROM productos;',
        note: 'SQL ignora saltos de línea, espacios extra y mayúsculas/minúsculas en palabras clave.',
      },
    ],
  },
  {
    id: 'elegir-columnas-y-orden',
    number: '03',
    title: 'Elegir columnas y su orden',
    summary: 'Vos decidís exactamente qué columnas aparecen y en qué posición.',
    paragraphs: [
      'Separá las columnas con comas (sin poner coma antes de FROM). El orden en que las escribís después de SELECT es el orden exacto en que aparecen en la tabla de resultados.',
      'Si no recordás cómo se llama una columna (como id o stock en productos, o email en clientes), revisala en la pestaña Esquema (tienda_mysql) a la derecha.',
    ],
    examples: [
      {
        label: 'Primero nombre, después precio',
        sql: 'SELECT nombre, precio FROM productos;',
      },
      {
        label: 'Invertir el orden de las columnas',
        sql: 'SELECT precio, nombre FROM productos;',
        note: 'La tabla sigue intacta en la base; solo cambia el orden en tu resultado.',
      },
    ],
  },
  {
    id: 'atajo-select-asterisco',
    number: '04',
    title: 'El atajo SELECT *',
    summary: 'Traé todas las columnas rápido para explorar una tabla.',
    paragraphs: [
      'El asterisco (*) funciona como comodín y significa “todas las columnas”. Es súper práctico cuando querés espiar rápido qué datos tiene una tabla nueva.',
    ],
    callout: {
      title: '¿Cuándo conviene evitar SELECT *?',
      text: 'En reportes, tableros de BI o sistemas en producción es mejor nombrar las columnas exactas: la consulta es más rápida, consume menos red y no se rompe si alguien agrega columnas nuevas a la tabla.',
      tone: 'warning',
    },
    examples: [
      {
        label: 'Ver toda la tabla categorias',
        sql: 'SELECT * FROM categorias;',
      },
    ],
  },
  {
    id: 'select-sin-tabla',
    number: '05',
    title: 'SELECT sin tabla',
    summary: 'Usá MySQL como calculadora o consultá datos del sistema.',
    paragraphs: [
      'SELECT no siempre necesita FROM. Podés usarlo para hacer cuentas rápidas o consultar funciones del sistema como NOW() (fecha y hora actual), VERSION() (versión del motor) o DATABASE() (base activa).',
    ],
    examples: [
      {
        label: 'Operación matemática simple',
        sql: 'SELECT 2 + 3;',
      },
      {
        label: 'Funciones del sistema',
        sql: 'SELECT NOW(), VERSION(), DATABASE();',
      },
    ],
  },
  {
    id: 'calculos-texto-y-alias',
    number: '06',
    title: 'Cálculos, texto y constantes con AS (alias)',
    summary: 'Creá columnas nuevas al vuelo y poneles nombres claros.',
    paragraphs: [
      'En un mismo SELECT podés crear tres tipos de columnas nuevas y renombrarlas usando la palabra clave AS (alias): cálculos aritméticos (precio * stock AS valor_inventario), constantes de texto fijas entre comillas simples (\'EUR\' AS moneda o \'OK\' AS estado_revision), y textos unidos con CONCAT().',
      'En CONCAT(nombre, \' \', apellidos) AS nombre_completo, el tercer valor \' \' es un espacio en blanco para que el nombre y el apellido no queden pegados (también podés usar CONCAT_WS(\' \', nombre, apellidos) para indicar el separador una sola vez).',
    ],
    callout: {
      title: 'Cambiá la moneda o etiqueta cuando necesites',
      text: 'En el ejemplo mostramos \'EUR\' AS moneda, pero si trabajás con precios locales podés cambiarlo por \'ARS\' AS moneda. Las comillas simples siempre indican texto literal fijo que se repite en todas las filas.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Precio con IVA (+21%)',
        sql: 'SELECT nombre, precio, precio * 1.21 AS precio_con_iva\nFROM productos;',
      },
      {
        label: 'Multiplicar dos columnas',
        sql: 'SELECT nombre, precio * stock AS valor_inventario\nFROM productos;',
      },
      {
        label: 'Unir nombre y apellidos con espacio',
        sql: "SELECT CONCAT(nombre, ' ', apellidos) AS nombre_completo, email\nFROM clientes;",
        note: "También funciona CONCAT_WS(' ', nombre, apellidos) AS nombre_completo.",
      },
      {
        label: 'Agregar una constante de texto fija',
        sql: "SELECT nombre, precio, 'EUR' AS moneda\nFROM productos;",
        note: "Cualquier texto entre comillas simples (ej. 'ARS' o 'OK') se repite en cada fila.",
      },
    ],
  },
];

export const LESSON_41_CHALLENGES: LessonChallenge[] = [
  {
    id: 'reto-1-columnas-productos',
    number: 1,
    title: 'Reto 1: Columnas en orden exacto',
    description:
      'Listá id, nombre y stock de la tabla productos en ese orden exacto.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Usá la tabla productos y seleccioná únicamente las tres columnas pedidas (id, nombre y stock) separadas por comas, en ese mismo orden.',
    structureSkeleton: 'SELECT ___, ___, ___\nFROM ___;',
    solutionSql: 'SELECT id, nombre, stock FROM productos;',
    validate: validateReto1,
  },
  {
    id: 'reto-2-valor-stock-constante',
    number: 2,
    title: 'Reto 2: Cálculo y constante con alias',
    description:
      "Mostrá nombre, el cálculo precio * stock con alias valor_stock y el texto fijo 'OK' con alias estado_revision de la tabla productos.",
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Trabajás sobre la tabla productos. Necesitás la columna nombre, una multiplicación entre precio y stock renombrada con AS valor_stock, y una constante de texto entre comillas simples renombrada con AS estado_revision.',
    structureSkeleton:
      "SELECT ___,\n       ___ * ___ AS ___,\n       '___' AS ___\nFROM ___;",
    solutionSql:
      "SELECT nombre, precio * stock AS valor_stock, 'OK' AS estado_revision FROM productos;",
    validate: validateReto2,
  },
  {
    id: 'reto-3-concat-clientes',
    number: 3,
    title: 'Reto 3: Nombre completo con CONCAT',
    description:
      'Mostrá nombre_completo (uniendo nombre y apellidos con un espacio usando CONCAT) y email de la tabla clientes.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      "Consultá la tabla clientes. Combiná las columnas nombre y apellidos usando CONCAT() (o CONCAT_WS()) con un espacio ' ' en el medio, ponele el alias nombre_completo y sumá la columna email.",
    structureSkeleton:
      "SELECT CONCAT(___, ' ', ___) AS ___,\n       ___\nFROM ___;",
    solutionSql:
      "SELECT CONCAT(nombre, ' ', apellidos) AS nombre_completo, email FROM clientes;",
    validate: validateReto3,
  },
];
