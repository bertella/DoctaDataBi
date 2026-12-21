import {
  validateDistinctReto1,
  validateDistinctReto2,
  validateDistinctReto3,
} from './challengeValidator';
import type { LessonChallenge, LessonSection } from './lesson41Content';

export const LESSON_45_DEFAULT_QUERY =
  '-- Escribí tu consulta con DISTINCT acá\n';

export const LESSON_45_STEP_SHORT_LABELS = [
  'Qué hace DISTINCT',
  'Múltiples columnas',
  'COUNT(DISTINCT)',
  'NULL y ORDER BY',
  'DISTINCT *',
  'DISTINCT vs GROUP BY',
  'Retos',
];

export const LESSON_45_SECTIONS: LessonSection[] = [
  {
    id: 'que-hace-distinct',
    number: '01',
    title: '¿Qué hace DISTINCT? y una columna',
    summary: 'Eliminá filas duplicadas para quedarte solo con valores únicos.',
    paragraphs: [
      'Cuando una consulta devuelve valores repetidos, DISTINCT elimina los duplicados y muestra cada valor una sola vez. Se escribe inmediatamente después de SELECT, antes de las columnas.',
      'En la base del curso, ciudades como Madrid o Barcelona aparecen repetidas porque hay más de un cliente ahí. Con DISTINCT ves únicamente qué ciudades existen en tu tabla.',
    ],
    callout: {
      title: 'Tamaño de muestra en el simulador',
      text: 'En el simulador en memoria hay 9 clientes en 7 ciudades únicas (Madrid y Barcelona se repiten dos veces). En tu MySQL Workbench completo verás 20 clientes y 16 ciudades.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Sintaxis básica',
        sql: 'SELECT DISTINCT columna1, columna2, ...\nFROM tabla;',
      },
      {
        label: 'Ciudades únicas de clientes (sin repeticiones)',
        sql: 'SELECT DISTINCT ciudad\nFROM clientes;',
        note: 'Compará ejecutando SELECT ciudad FROM clientes; para ver la diferencia.',
      },
    ],
  },
  {
    id: 'distinct-multiples-columnas',
    number: '02',
    title: 'DISTINCT con múltiples columnas',
    summary: 'La unicidad se evalúa sobre la combinación completa de columnas.',
    paragraphs: [
      'Al listar varias columnas después de DISTINCT, MySQL compara la combinación entera de esa fila para decidir si es duplicada, no cada columna por separado.',
      'Por ejemplo, "entregado" con empleado 4 es distinto de "entregado" con empleado 5, así que ambas filas se conservan en el resultado.',
    ],
    examples: [
      {
        label: 'Combinaciones únicas de estado y empleado',
        sql: 'SELECT DISTINCT estado, empleado_id\nFROM pedidos;',
        note: 'Cada fila representa una pareja única (estado, empleado_id).',
      },
    ],
  },
  {
    id: 'count-distinct',
    number: '03',
    title: 'DISTINCT para contar valores únicos',
    summary: 'Combiná COUNT(DISTINCT columna) para responder “¿cuántos distintos hay?”.',
    paragraphs: [
      'Una aplicación muy común es combinar DISTINCT con COUNT para contar cuántos valores diferentes existen. Sin DISTINCT, COUNT(ciudad) cuenta todas las filas con valor; con DISTINCT cuenta solo las distintas.',
      'También sirve para métricas de negocio concretas, como saber cuántos clientes diferentes hicieron al menos un pedido.',
    ],
    callout: {
      title: 'COUNT(DISTINCT) ignora los NULL',
      text: 'Igual que COUNT(columna), COUNT(DISTINCT columna) no cuenta los valores NULL: solo contabiliza los valores únicos no nulos.',
      tone: 'emerald',
    },
    examples: [
      {
        label: '¿En cuántas ciudades diferentes tenemos clientes?',
        sql: 'SELECT COUNT(DISTINCT ciudad) AS ciudades_diferentes\nFROM clientes;',
      },
      {
        label: '¿Cuántos clientes diferentes hicieron al menos un pedido?',
        sql: 'SELECT COUNT(DISTINCT cliente_id) AS clientes_con_pedidos\nFROM pedidos;',
      },
    ],
  },
  {
    id: 'distinct-null-order-by',
    number: '04',
    title: 'DISTINCT con NULL y ORDER BY',
    summary: 'Todos los NULL se agrupan en uno solo y podés ordenar el resultado.',
    paragraphs: [
      'En SELECT DISTINCT, MySQL trata todos los valores NULL como iguales entre sí: si varios clientes no tienen teléfono, DISTINCT muestra un único NULL.',
      'Además, podés combinar DISTINCT con ORDER BY para listar los valores únicos en orden ascendente o descendente (por ejemplo, las subcategorías que tienen al menos un producto).',
    ],
    examples: [
      {
        label: 'Teléfonos únicos incluyendo NULL',
        sql: "SELECT DISTINCT telefono\nFROM clientes\nWHERE telefono IS NULL OR telefono LIKE '6%'\nORDER BY telefono;",
        note: 'Aunque haya varios clientes sin teléfono, aparece un solo NULL.',
      },
      {
        label: 'Subcategorías con al menos un producto, ordenadas',
        sql: 'SELECT DISTINCT categoria_id\nFROM productos\nORDER BY categoria_id;',
      },
    ],
  },
  {
    id: 'distinct-todas-columnas',
    number: '05',
    title: 'DISTINCT con todas las columnas (*)',
    summary: 'Solo elimina filas que sean idénticas en absolutamente todas sus columnas.',
    paragraphs: [
      'Si usás SELECT DISTINCT *, MySQL compara cada columna de la fila. En tablas con clave primaria (id), cada registro ya es único por definición, así que no eliminará ninguna fila.',
      'En la práctica, DISTINCT * suele ser útil al hacer JOINs donde se generan filas repetidas exactamente iguales.',
    ],
    callout: {
      title: 'Tabla etiquetas_producto en Workbench',
      text: 'En el script tienda_mysql.sql completo podés probar SELECT DISTINCT * FROM etiquetas_producto;. En este simulador rápido están las 5 tablas principales, así que podés probarlo sobre productos o pedidos.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Comparar todas las columnas (ejemplo en Workbench)',
        sql: 'SELECT DISTINCT *\nFROM etiquetas_producto;',
      },
      {
        label: 'Probá en el simulador con productos',
        sql: 'SELECT DISTINCT *\nFROM productos;',
        note: 'Como id es único en cada fila, devuelve los 11 productos sin quitar ninguno.',
      },
    ],
  },
  {
    id: 'distinct-vs-group-by',
    number: '06',
    title: 'DISTINCT vs GROUP BY y cuándo usarlo',
    summary: 'Elegí la herramienta correcta y no tapes duplicados inesperados.',
    paragraphs: [
      'Tanto DISTINCT como GROUP BY pueden eliminar duplicados y devolver las mismas ciudades únicas. La diferencia es de intención: GROUP BY se usa para agrupar filas y calcular agregaciones (COUNT, SUM, AVG…), mientras que DISTINCT simplemente quita duplicados.',
      'Cuando solo querés valores únicos sin agregaciones, DISTINCT es más claro y legible. En la próxima lección vas a ver cómo usar alias para dar nombres más descriptivos a columnas y tablas.',
    ],
    callout: {
      title: 'Cuidado con usar DISTINCT como parche',
      text: 'Si necesitás DISTINCT en casi todas tus consultas, revisá si tu esquema tiene redundancias o si algún JOIN está duplicando filas sin querer antes de taparlo con DISTINCT.',
      tone: 'warning',
    },
    examples: [
      {
        label: 'Con DISTINCT (intención clara: valores únicos)',
        sql: 'SELECT DISTINCT ciudad\nFROM clientes\nORDER BY ciudad;',
      },
      {
        label: 'Equivalente conceptual con GROUP BY (próximo módulo)',
        sql: 'SELECT ciudad\nFROM clientes\nGROUP BY ciudad\nORDER BY ciudad;',
      },
    ],
  },
];

export const LESSON_45_CHALLENGES: LessonChallenge[] = [
  {
    id: 'distinct-reto-1-ciudades',
    number: 1,
    title: 'Reto 1: Ciudades únicas ordenadas',
    description:
      'Mostrá las ciudades únicas (sin repetir) de la tabla clientes, ordenadas alfabéticamente por ciudad.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Usá SELECT DISTINCT con la columna ciudad sobre la tabla clientes, y agregá ORDER BY ciudad al final.',
    structureSkeleton:
      'SELECT DISTINCT ___\nFROM ___\nORDER BY ___;',
    solutionSql:
      'SELECT DISTINCT ciudad\nFROM clientes\nORDER BY ciudad;',
    validate: validateDistinctReto1,
  },
  {
    id: 'distinct-reto-2-combinaciones',
    number: 2,
    title: 'Reto 2: Parejas únicas de estado y empleado',
    description:
      'Mostrá cada combinación única de estado y empleado_id (en ese orden) de la tabla pedidos.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Escribí SELECT DISTINCT estado, empleado_id y consultá la tabla pedidos.',
    structureSkeleton:
      'SELECT DISTINCT ___, ___\nFROM ___;',
    solutionSql:
      'SELECT DISTINCT estado, empleado_id\nFROM pedidos;',
    validate: validateDistinctReto2,
  },
  {
    id: 'distinct-reto-3-count',
    number: 3,
    title: 'Reto 3: Contar clientes únicos con pedidos',
    description:
      'Contá cuántos clientes diferentes (cliente_id) han realizado al menos un pedido en pedidos y mostrá el resultado con el alias clientes_con_pedidos.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Usá COUNT(DISTINCT cliente_id) AS clientes_con_pedidos sobre la tabla pedidos.',
    structureSkeleton:
      'SELECT COUNT(DISTINCT ___) AS ___\nFROM ___;',
    solutionSql:
      'SELECT COUNT(DISTINCT cliente_id) AS clientes_con_pedidos\nFROM pedidos;',
    validate: validateDistinctReto3,
  },
];
