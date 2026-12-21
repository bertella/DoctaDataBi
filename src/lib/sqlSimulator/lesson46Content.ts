import {
  validateAliasReto1,
  validateAliasReto2,
  validateAliasReto3,
} from './challengeValidator';
import type { LessonChallenge, LessonSection } from './lesson41Content';

export const LESSON_46_DEFAULT_QUERY =
  '-- Escribí tu consulta con alias acá\n';

export const LESSON_46_STEP_SHORT_LABELS = [
  'Alias con y sin AS',
  'Expresiones y funciones',
  'Dónde se usan',
  'Alias de tablas',
  'Self Join y subconsultas',
  'Buenas prácticas',
  'Retos',
];

export const LESSON_46_SECTIONS: LessonSection[] = [
  {
    id: 'alias-columnas-as',
    number: '01',
    title: '¿Qué es un alias? (con y sin AS)',
    summary: 'Etiquetas temporales para columnas y tablas que hacen legible el resultado.',
    paragraphs: [
      'Un alias es un nombre temporal que le asignás a una columna o tabla dentro de una consulta. No modifica nada en la base de datos: cuando termina la consulta, esa etiqueta desaparece.',
      'Aunque MySQL permite omitir la palabra AS, usar AS de forma explícita es mucho más claro y profesional porque deja sin ambigüedad dónde termina la columna y dónde empieza el alias.',
    ],
    callout: {
      title: 'Recomendación práctica',
      text: 'Usá siempre AS para alias de columna (ej. precio AS precio_euros). En consultas largas, omitir AS hace que el código sea confuso a primera vista.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Sintaxis recomendada con AS',
        sql: 'SELECT\n  nombre AS producto,\n  precio AS precio_euros\nFROM productos\nLIMIT 5;',
      },
      {
        label: 'Sintaxis alternativa sin AS (mismo resultado)',
        sql: 'SELECT\n  nombre producto,\n  precio precio_euros\nFROM productos\nLIMIT 5;',
      },
    ],
  },
  {
    id: 'espacios-expresiones-funciones',
    number: '02',
    title: 'Espacios, expresiones y funciones',
    summary: 'Reemplazá fórmulas y llamadas largas por encabezados claros.',
    paragraphs: [
      'Sin alias, expresiones como precio * stock o CONCAT(nombre, \' \', apellidos) muestran la fórmula completa como título de columna. Con AS, documentás directamente el significado del cálculo.',
      'Si necesitás espacios o caracteres especiales (por ejemplo para exportar a Excel o PDF), podés encerrar el alias entre backticks (`) o comillas dobles. En el día a día conviene usar snake_case sin espacios.',
    ],
    callout: {
      title: 'Cálculos con agregaciones',
      text: 'Con GROUP BY y funciones como COUNT(), AVG() o MAX() (próximos módulos), los alias son clave para convertir encabezados técnicos en tablas listas para negocio.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Alias con espacios usando backticks',
        sql: 'SELECT\n  nombre AS `Nombre del producto`,\n  precio AS `Precio (EUR)`,\n  stock AS `Unidades disponibles`\nFROM productos\nLIMIT 3;',
      },
      {
        label: 'Alias en expresión aritmética',
        sql: 'SELECT\n  nombre,\n  precio * stock AS valor_inventario\nFROM productos\nLIMIT 3;',
      },
      {
        label: 'Alias con funciones CONCAT, UPPER y ROUND',
        sql: "SELECT\n  CONCAT(nombre, ' ', apellidos) AS nombre_completo,\n  UPPER(ciudad) AS ciudad_mayusculas\nFROM clientes\nLIMIT 5;",
      },
    ],
  },
  {
    id: 'donde-usar-alias',
    number: '03',
    title: 'Dónde se pueden usar los alias de columna',
    summary: 'Funcionan en ORDER BY y HAVING, pero NO en WHERE.',
    paragraphs: [
      'MySQL ejecuta las cláusulas en este orden interno: 1° FROM → 2° WHERE → 3° GROUP BY → 4° HAVING → 5° SELECT → 6° ORDER BY. Como WHERE corre antes que SELECT, todavía no conoce los alias definidos ahí.',
      'Por eso podés ordenar directamente por un alias en ORDER BY, pero en WHERE debés repetir la expresión original. (MySQL optimiza internamente para no calcularla dos veces.)',
    ],
    callout: {
      title: 'Probá el error en vivo',
      text: 'Ejecutá la consulta con WHERE precio_con_iva > 1000 en el simulador para ver el mensaje exacto que explica por qué falla, y después probá repitiendo precio * 1.21.',
      tone: 'warning',
    },
    examples: [
      {
        label: 'Alias en ORDER BY (funciona)',
        sql: 'SELECT\n  nombre,\n  precio * stock AS valor_inventario\nFROM productos\nORDER BY valor_inventario DESC\nLIMIT 5;',
      },
      {
        label: 'Alias en WHERE (da ERROR)',
        sql: 'SELECT nombre, precio * 1.21 AS precio_con_iva\nFROM productos\nWHERE precio_con_iva > 1000;',
      },
      {
        label: 'Solución correcta en WHERE',
        sql: 'SELECT nombre, precio * 1.21 AS precio_con_iva\nFROM productos\nWHERE precio * 1.21 > 1000;',
      },
    ],
  },
  {
    id: 'alias-de-tablas',
    number: '04',
    title: 'Alias de tablas y JOINs',
    summary: 'Nombres cortos para distinguir columnas repetidas entre tablas.',
    paragraphs: [
      'Cuando combinás dos tablas que comparten nombres de columna (por ejemplo, nombre en productos y en categorias), necesitás alias de tabla como p y c para evitar ambigüedad y escribir menos.',
      'Incluso en consultas con una sola tabla podés usar un alias corto (ej. FROM productos p). Ojo: una vez definido el alias p, tenés que usarlo en toda la consulta y no mezclarlo con productos.nombre.',
    ],
    examples: [
      {
        label: 'JOIN con alias de tabla p y c',
        sql: 'SELECT\n  p.nombre,\n  p.precio,\n  c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nLIMIT 5;',
        note: 'Sin alias de tabla o prefijo, la columna nombre sería ambigua.',
      },
      {
        label: 'Alias en una consulta simple',
        sql: 'SELECT\n  p.nombre AS producto,\n  p.precio\nFROM productos p\nWHERE p.precio > 500;',
      },
    ],
  },
  {
    id: 'self-join-y-subconsultas',
    number: '05',
    title: 'Alias obligatorios: Self Join y subconsultas',
    summary: 'Dos casos donde MySQL exige alias para poder ejecutar la consulta.',
    paragraphs: [
      'En un Self Join (una tabla unida consigo misma), los alias son obligatorios para diferenciar las dos “copias”. Con empleados e (empleado) y s (supervisor), LEFT JOIN incluye también al Director General con supervisor en NULL.',
      'También son obligatorios en subconsultas dentro de FROM (tablas derivadas): si olvidás el AS resumen, MySQL responde “Every derived table must have its own alias”.',
    ],
    callout: {
      title: 'Subconsultas en FROM',
      text: 'El Self Join con empleados corre en vivo ahora mismo en este simulador. Las subconsultas en FROM y GROUP BY se practican en módulos más avanzados.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Self Join en empleados (corre en vivo)',
        sql: 'SELECT\n  e.nombre AS empleado,\n  e.puesto,\n  s.nombre AS supervisor\nFROM empleados e\nLEFT JOIN empleados s ON e.supervisor_id = s.id;',
      },
      {
        label: 'Subconsulta en FROM con alias obligatorio (vista previa)',
        sql: 'SELECT resumen.categoria, resumen.total_productos\nFROM (\n  SELECT c.nombre AS categoria, COUNT(*) AS total_productos\n  FROM productos p\n  JOIN categorias c ON p.categoria_id = c.id\n  GROUP BY c.nombre\n) AS resumen\nWHERE resumen.total_productos > 2;',
      },
    ],
  },
  {
    id: 'buenas-practicas-errores',
    number: '06',
    title: 'Convenciones y errores comunes',
    summary: 'Nombres consistentes y los 3 tropiezos clásicos a evitar.',
    paragraphs: [
      'Para tablas, usá iniciales claras y consistentes (p para productos, c para categorias; si chocan, dos letras como pr y pe). Para columnas, preferí snake_case descriptivo (valor_inventario, nombre_completo, precio_con_iva) y evitá nombres vagos como x o temp.',
      'Los 3 errores más frecuentes son: usar un alias de columna en WHERE, mezclar el alias de tabla (p.nombre) con el nombre real (productos.nombre) en la misma consulta, y olvidar el alias en una tabla derivada. En la próxima lección veremos cómo usar comentarios en SQL.',
    ],
    callout: {
      title: 'Tip de mantenibilidad',
      text: 'Usá siempre alias en expresiones calculadas, funciones y columnas repetidas de JOINs: te ahorra minutos cada vez que retomás una consulta meses después.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Consulta completa con alias limpios y cálculos',
        sql: 'SELECT\n  nombre,\n  precio AS precio_base,\n  ROUND(precio * 1.21, 2) AS precio_con_iva,\n  ROUND(precio * 0.3, 2) AS margen_estimado,\n  precio * stock AS valor_stock\nFROM productos\nWHERE stock > 20\nORDER BY valor_stock DESC\nLIMIT 5;',
      },
    ],
  },
];

export const LESSON_46_CHALLENGES: LessonChallenge[] = [
  {
    id: 'alias-reto-1-iva',
    number: 1,
    title: 'Reto 1: Alias claros y cálculo de IVA',
    description:
      'Mostrá los 5 productos más caros con alias explícitos usando AS: nombre como producto, precio como precio_base y ROUND(precio * 1.21, 2) como precio_con_iva. Ordenalos por precio_con_iva DESC.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Trabajás sobre productos. Definí los 3 alias con AS y luego usá ORDER BY precio_con_iva DESC LIMIT 5.',
    structureSkeleton:
      'SELECT\n  ___ AS producto,\n  ___ AS precio_base,\n  ROUND(___ * 1.21, 2) AS precio_con_iva\nFROM ___\nORDER BY ___ DESC\nLIMIT ___;',
    solutionSql:
      'SELECT\n  nombre AS producto,\n  precio AS precio_base,\n  ROUND(precio * 1.21, 2) AS precio_con_iva\nFROM productos\nORDER BY precio_con_iva DESC\nLIMIT 5;',
    validate: validateAliasReto1,
  },
  {
    id: 'alias-reto-2-funciones',
    number: 2,
    title: 'Reto 2: Alias con funciones en clientes',
    description:
      "Mostrá los primeros 5 clientes con CONCAT(nombre, ' ', apellidos) como nombre_completo y UPPER(ciudad) como ciudad_mayusculas.",
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      "Usá la tabla clientes, las funciones CONCAT() y UPPER(), los alias nombre_completo y ciudad_mayusculas, y LIMIT 5.",
    structureSkeleton:
      "SELECT\n  CONCAT(___, ' ', ___) AS nombre_completo,\n  UPPER(___) AS ciudad_mayusculas\nFROM ___\nLIMIT ___;",
    solutionSql:
      "SELECT\n  CONCAT(nombre, ' ', apellidos) AS nombre_completo,\n  UPPER(ciudad) AS ciudad_mayusculas\nFROM clientes\nLIMIT 5;",
    validate: validateAliasReto2,
  },
  {
    id: 'alias-reto-3-join',
    number: 3,
    title: 'Reto 3: Alias de tabla en JOIN',
    description:
      'Uní productos (alias p) con categorias (alias c) por p.categoria_id = c.id y mostrá 5 filas con p.nombre como producto, p.precio y c.nombre como categoria.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Definí FROM productos p JOIN categorias c ON p.categoria_id = c.id y renombrá p.nombre AS producto y c.nombre AS categoria.',
    structureSkeleton:
      'SELECT\n  p.nombre AS ___,\n  p.precio,\n  c.nombre AS ___\nFROM productos p\nJOIN categorias c ON p.___ = c.___\nLIMIT ___;',
    solutionSql:
      'SELECT\n  p.nombre AS producto,\n  p.precio,\n  c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nLIMIT 5;',
    validate: validateAliasReto3,
  },
];
