import {
  validateComentariosReto1,
  validateComentariosReto2,
  validateComentariosReto3,
} from './challengeValidator';
import type { LessonChallenge, LessonSection } from './lesson41Content';

export const LESSON_47_DEFAULT_QUERY =
  '-- Escribí tu consulta documentada acá\n';

export const LESSON_47_STEP_SHORT_LABELS = [
  'Línea con --',
  'Línea con #',
  'Bloque /* */',
  'Desactivar código',
  'Scripts y /*! */',
  'Buenas prácticas',
  'Retos',
];

export const LESSON_47_SECTIONS: LessonSection[] = [
  {
    id: 'comentarios-doble-guion',
    number: '01',
    title: 'Comentarios de una línea con -- ',
    summary: 'Documentá la intención arriba o al final de cada línea.',
    paragraphs: [
      'Los comentarios son texto que MySQL ignora al ejecutar la consulta. Sirven para explicar el propósito del código, desactivar líneas temporalmente o dejar notas claras para tu equipo (o para vos en el futuro).',
      'En MySQL es clave dejar un espacio (o tabulador) después de los dos guiones: -- Esto funciona siempre, mientras que --Esto puede no interpretarse como comentario.',
    ],
    callout: {
      title: 'Regla del espacio después de --',
      text: 'En MySQL, -- necesita ir seguido de un espacio o tabulador para distinguirlo de operadores como el doble menos.',
      tone: 'warning',
    },
    examples: [
      {
        label: 'Comentario arriba de la consulta',
        sql: '-- Obtener los 5 productos más caros\nSELECT nombre, precio\nFROM productos\nORDER BY precio DESC\nLIMIT 5;',
      },
      {
        label: 'Comentarios al final de cada línea',
        sql: 'SELECT\n  nombre,\n  precio,\n  precio * 1.21 AS precio_con_iva  -- IVA del 21%\nFROM productos\nWHERE stock > 0  -- Solo productos con stock\nORDER BY precio DESC;',
      },
    ],
  },
  {
    id: 'comentarios-numeral',
    number: '02',
    title: 'Comentarios de una línea con #',
    summary: 'Sintaxis exclusiva de MySQL para comentarios rápidos.',
    paragraphs: [
      'MySQL también acepta el símbolo # para comentarios de una línea: todo lo que escribas desde # hasta el salto de línea se ignora al ejecutar.',
      'Esta sintaxis es específica de MySQL y no funciona en PostgreSQL ni en SQL Server. Si escribís SQL que podría ejecutarse en distintos motores, usá -- .',
    ],
    callout: {
      title: 'Portabilidad',
      text: 'Usá -- en proyectos que puedan migrar o compartir consultas con otros SGBD. Reservá # solo cuando trabajes exclusivamente en MySQL.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Comentario con # (corre en vivo en el simulador)',
        sql: "# Consultar empleados del departamento de ventas\nSELECT nombre, puesto, salario\nFROM empleados\nWHERE puesto LIKE '%Vend%';",
      },
    ],
  },
  {
    id: 'comentarios-de-bloque',
    number: '03',
    title: 'Comentarios de bloque (/* ... */)',
    summary: 'Explicaciones de varias líneas o notas en medio de una consulta.',
    paragraphs: [
      'Los comentarios de bloque empiezan con /* y terminan con */. Son ideales para encabezados descriptivos que ocupan varias líneas antes de una consulta compleja.',
      'También podés insertarlos en una sola línea en medio de la sentencia: MySQL los saltea y ejecuta el resto con normalidad.',
    ],
    examples: [
      {
        label: 'Encabezado multilínea',
        sql: "/*\n  Informe de pedidos activos.\n  Se excluyen los pedidos cancelados para no\n  distorsionar las métricas de rendimiento.\n*/\nSELECT id, estado, total\nFROM pedidos\nWHERE estado != 'cancelado'\nORDER BY total DESC;",
      },
      {
        label: 'Comentario en medio de la consulta',
        sql: 'SELECT nombre, /* precio sin IVA */ precio\nFROM productos\nLIMIT 3;',
      },
    ],
  },
  {
    id: 'desactivar-codigo',
    number: '04',
    title: 'Desactivar código temporalmente',
    summary: 'Depurá columnas o condiciones sin borrar nada.',
    paragraphs: [
      'Una de las aplicaciones más prácticas de los comentarios es apagar partes de una consulta mientras probás o depurás. Después podés reactivarlas quitando el -- o /* */.',
      'Fijate que poner la coma al principio de cada línea comentada (-- , stock) evita errores de sintaxis por comas sobrantes en el SELECT.',
    ],
    examples: [
      {
        label: 'Apagar columnas y una condición con --',
        sql: 'SELECT\n  nombre,\n  precio\n  -- , stock\n  -- , categoria_id\nFROM productos\nWHERE precio > 100\n-- AND stock < 50\nORDER BY precio DESC;',
      },
      {
        label: 'Apagar varias condiciones con /* ... */',
        sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio > 100\n/*\nAND stock < 50\nAND categoria_id IN (6, 7, 8)\n*/\nORDER BY precio;',
      },
    ],
  },
  {
    id: 'scripts-y-condicionales',
    number: '05',
    title: 'Scripts .sql y comentarios condicionales',
    summary: 'Documentá archivos completos y código exclusivo de MySQL.',
    paragraphs: [
      'En archivos .sql con varias sentencias (como tienda_mysql.sql), los comentarios separan bloques lógicos e indican autor, fecha y propósito de cada paso.',
      'Además, MySQL ofrece comentarios condicionales con /*! ... */: solo MySQL ejecuta el contenido interno, y otros motores lo ignoran. Con un número de versión como /*!80016 ... */, se aplica solo desde MySQL 8.0.16 en adelante.',
    ],
    callout: {
      title: '¿Dónde vas a ver /*! ... */?',
      text: 'Los backups generados con mysqldump usan esta sintaxis todo el tiempo para aplicar configuraciones compatibles con la versión exacta de MySQL.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Cabecera típica de un script .sql (referencia)',
        sql: '-- =============================================\n-- Script: crear_usuario_desarrollo.sql\n-- Descripción: Usuario local para prácticas\n-- =============================================\n-- GRANT ALL PRIVILEGES ON tienda_mysql.* TO ...;',
      },
      {
        label: 'Comentario condicional de MySQL (referencia)',
        sql: 'SELECT /*! STRAIGHT_JOIN */ p.nombre, c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id;',
      },
    ],
  },
  {
    id: 'buenas-practicas-comentarios',
    number: '06',
    title: 'Buenas prácticas: explicá el porqué, no el qué',
    summary: 'Cerramos consultas básicas con código claro y mantenible.',
    paragraphs: [
      'Un mal comentario repite literalmente lo que ya dice el SQL. Un buen comentario explica el contexto de negocio o la razón detrás de una regla (por ejemplo, por qué filtrás > 1000).',
      'Con esta lección completamos el bloque de consultas básicas. En la próxima sección vas a explorar operadores y filtros avanzados: AND, OR, NOT, IN, BETWEEN, LIKE e IS NULL.',
    ],
    callout: {
      title: 'Menos es más',
      text: 'No comentes cada línea de una consulta simple. Reservá los comentarios para lógica no obvia, supuestos de negocio o decisiones de diseño.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Mal comentario (solo repite el código)',
        sql: '-- Seleccionar nombre y precio donde precio > 1000\nSELECT nombre, precio\nFROM productos\nWHERE precio > 1000;',
      },
      {
        label: 'Buen comentario (explica el contexto de negocio)',
        sql: '-- Productos de gama alta (>1000) para el catálogo premium\nSELECT nombre, precio\nFROM productos\nWHERE precio > 1000;',
      },
    ],
  },
];

export const LESSON_47_CHALLENGES: LessonChallenge[] = [
  {
    id: 'comentarios-reto-1-guion',
    number: 1,
    title: 'Reto 1: Documentá con -- y espacio',
    description:
      'Agregá un comentario de una línea (-- seguido de espacio) explicando el objetivo, y mostrá nombre, precio y precio * 1.21 AS precio_con_iva de los 5 productos más caros.',
    starterSql: '-- Escribí tu consulta documentada acá\n',
    conceptualHint:
      'Escribí tu comentario arriba o al lado de una línea usando -- con espacio. Consultá productos, ordená por precio DESC y usá LIMIT 5.',
    structureSkeleton:
      '-- ___\nSELECT nombre, precio, precio * 1.21 AS ___\nFROM ___\nORDER BY ___ DESC\nLIMIT ___;',
    solutionSql:
      '-- Top 5 productos más caros con IVA para catálogo premium\nSELECT nombre, precio, precio * 1.21 AS precio_con_iva\nFROM productos\nORDER BY precio DESC\nLIMIT 5;',
    validate: validateComentariosReto1,
  },
  {
    id: 'comentarios-reto-2-bloque',
    number: 2,
    title: 'Reto 2: Comentario de bloque /* ... */',
    description:
      "Incluí un comentario de bloque /* ... */ explicando el filtro y mostrá id, estado y total de todos los pedidos cuyo estado != 'cancelado'.",
    starterSql: '-- Escribí tu consulta con comentario de bloque acá\n',
    conceptualHint:
      "Abrí con /* y cerrá con */ (puede ser de varias líneas). Luego consultá id, estado y total desde pedidos filtrando WHERE estado != 'cancelado'.",
    structureSkeleton:
      "/*\n  ___\n*/\nSELECT id, estado, total\nFROM ___\nWHERE ___ != '___';",
    solutionSql:
      "/*\n  Informe de pedidos activos.\n  Excluimos cancelados para reflejar ventas reales.\n*/\nSELECT id, estado, total\nFROM pedidos\nWHERE estado != 'cancelado';",
    validate: validateComentariosReto2,
  },
  {
    id: 'comentarios-reto-3-numeral',
    number: 3,
    title: 'Reto 3: Comentario estilo MySQL con #',
    description:
      "Agregá un comentario de una línea con # (específico de MySQL) y mostrá nombre, puesto y salario de los empleados cuyo puesto coincida con LIKE '%Vend%'.",
    starterSql: '-- Reemplazá o sumá un comentario con #\n',
    conceptualHint:
      "Escribí una línea que empiece con # explicando la consulta, y usá SELECT nombre, puesto, salario FROM empleados WHERE puesto LIKE '%Vend%';",
    structureSkeleton:
      "# ___\nSELECT nombre, puesto, salario\nFROM ___\nWHERE ___ LIKE '___';",
    solutionSql:
      "# Equipo de ventas para revisión de comisiones\nSELECT nombre, puesto, salario\nFROM empleados\nWHERE puesto LIKE '%Vend%';",
    validate: validateComentariosReto3,
  },
];
