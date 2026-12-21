import {
  validateLimitReto1,
  validateLimitReto2,
  validateLimitReto3,
} from './challengeValidator';
import type { LessonChallenge, LessonSection } from './lesson41Content';

export const LESSON_44_DEFAULT_QUERY = '-- Escribí tu consulta con LIMIT acá\n';

export const LESSON_44_STEP_SHORT_LABELS = [
  'Qué hace LIMIT',
  'LIMIT + ORDER BY',
  'LIMIT 1',
  'Paginación y OFFSET',
  'Rendimiento',
  'WHERE + ORDER + LIMIT',
  'Retos',
];

export const LESSON_44_SECTIONS: LessonSection[] = [
  {
    id: 'que-hace-limit',
    number: '01',
    title: '¿Qué hace LIMIT? y su sintaxis',
    summary: 'Restringí la cantidad de filas que devuelve una consulta.',
    paragraphs: [
      'La cláusula LIMIT restringe el número de filas que devuelve una consulta. Es imprescindible cuando trabajás con tablas grandes y solo querés ver una muestra, al implementar paginación o al buscar los N primeros o últimos registros.',
      'Tiene dos formas: LIMIT cantidad (trae las primeras N filas) o LIMIT desplazamiento, cantidad (salta las primeras filas indicadas y luego devuelve la cantidad pedida).',
    ],
    callout: {
      title: 'Sin ORDER BY el orden no está garantizado',
      text: 'Si ejecutás LIMIT 5 sin ORDER BY, MySQL suele devolver las primeras 5 filas insertadas, pero no debés depender de eso en consultas reales.',
      tone: 'warning',
    },
    examples: [
      {
        label: 'Sintaxis simple y con desplazamiento',
        sql: 'SELECT columnas\nFROM tabla\nLIMIT cantidad;\n\n-- O con desplazamiento:\nSELECT columnas\nFROM tabla\nLIMIT desplazamiento, cantidad;',
      },
      {
        label: 'Ver solo los primeros 5 productos',
        sql: 'SELECT nombre, precio\nFROM productos\nLIMIT 5;',
      },
    ],
  },
  {
    id: 'limit-con-order-by',
    number: '02',
    title: 'LIMIT con ORDER BY',
    summary: 'Obtené el Top N más caro, más barato o con menor salario.',
    paragraphs: [
      'Combinar ORDER BY y LIMIT es una de las consultas más habituales en SQL: responde preguntas como “¿cuáles son los 3 productos más caros?” o “¿quiénes cobran menos?”.',
      'El orden de ejecución es clave: primero MySQL ordena las filas con ORDER BY y recién después recorta el resultado con LIMIT.',
    ],
    examples: [
      {
        label: 'Los 3 productos más caros',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY precio DESC\nLIMIT 3;',
        note: 'Primero ordena de mayor a menor y luego toma solo 3 filas.',
      },
      {
        label: 'Los 5 empleados con menor salario',
        sql: 'SELECT nombre, apellidos, puesto, salario\nFROM empleados\nORDER BY salario ASC\nLIMIT 5;',
      },
    ],
  },
  {
    id: 'obtener-un-unico-registro',
    number: '03',
    title: 'Obtener un único registro (LIMIT 1)',
    summary: 'Ideal para buscar el último pedido o el producto más barato en stock.',
    paragraphs: [
      'LIMIT 1 es súper práctico cuando sabés que solo necesitás una fila, como el pedido más reciente o el producto con menor precio disponible.',
      'Al sumar WHERE antes de ORDER BY, te asegurás de que el único registro devuelto cumpla tu regla de negocio (por ejemplo, stock > 0).',
    ],
    examples: [
      {
        label: 'El pedido más reciente',
        sql: 'SELECT id, fecha_pedido, estado, total\nFROM pedidos\nORDER BY fecha_pedido DESC\nLIMIT 1;',
      },
      {
        label: 'El producto más barato con stock',
        sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE stock > 0\nORDER BY precio ASC\nLIMIT 1;',
      },
    ],
  },
  {
    id: 'paginacion-con-offset',
    number: '04',
    title: 'Paginación con OFFSET',
    summary: 'Armá páginas 1, 2, 3… calculando cuántas filas saltar.',
    paragraphs: [
      'Para paginar resultados en una app (Página 1, 2, 3...), usás desplazamiento = (numero_pagina - 1) * registros_por_pagina. Con 10 por página: Página 1 salta 0, Página 2 salta 10 y Página 3 salta 20.',
      'MySQL también ofrece la sintaxis alternativa LIMIT cantidad OFFSET desplazamiento. ¡Ojo con el orden! En LIMIT 20, 10 primero va el desplazamiento; en LIMIT 10 OFFSET 20 primero va la cantidad.',
    ],
    callout: {
      title: 'Tamaño de muestra en el simulador',
      text: 'El simulador tiene 11 productos en memoria. Probá LIMIT 5 OFFSET 0 (Página 1) y LIMIT 5 OFFSET 5 (Página 2) para ver 5 filas reales en cada página.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Página 1 (con coma: desplazamiento, cantidad)',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY nombre\nLIMIT 0, 10;',
      },
      {
        label: 'Página 2 (con coma: desplazamiento, cantidad)',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY nombre\nLIMIT 10, 10;',
      },
      {
        label: 'Sintaxis alternativa más legible con OFFSET',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY nombre\nLIMIT 5 OFFSET 5;',
        note: 'Primero cantidad (5), después desplazamiento (5). Equivale a LIMIT 5, 5.',
      },
    ],
  },
  {
    id: 'rendimiento-offset-grande',
    number: '05',
    title: 'Rendimiento con OFFSET grande',
    summary: 'Por qué los desplazamientos enormes se vuelven lentos.',
    paragraphs: [
      'Cuando ejecutás LIMIT 10000, 10, MySQL no salta directo a la fila 10000: en realidad lee y descarta las primeras 10000 filas antes de devolver las 10 siguientes. Cuanto mayor es el offset, más trabajo hace el servidor.',
      'En tablas chicas no se nota, pero con millones de filas conviene usar paginación basada en cursor (por ejemplo, filtrar WHERE id > ultimo_id_visto ORDER BY id LIMIT 10), que vas a ver más adelante en optimización.',
    ],
    callout: {
      title: 'Regla práctica',
      text: 'Para paneles internos de pocas páginas, LIMIT con OFFSET alcanza. Para feeds infinitos o catálogos enormes, preferí paginación por cursor usando un índice.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Ejemplo de paginación por cursor (concepto)',
        sql: 'SELECT id, nombre, precio\nFROM productos\nWHERE id > 5\nORDER BY id ASC\nLIMIT 5;',
        note: 'Evita leer y descartar filas anteriores usando el último id visto.',
      },
    ],
  },
  {
    id: 'limit-where-order-by',
    number: '06',
    title: 'Combinar WHERE, ORDER BY y LIMIT',
    summary: 'El orden completo de la consulta básica de SQL.',
    paragraphs: [
      'Al combinar las tres cláusulas, siempre se escriben en el mismo orden: SELECT → FROM → WHERE → ORDER BY → LIMIT. Internamente MySQL ejecuta: 1° FROM, 2° WHERE, 3° SELECT, 4° ORDER BY y 5° LIMIT.',
      'En la próxima lección vas a aprender DISTINCT para eliminar filas duplicadas del resultado.',
    ],
    callout: {
      title: 'Orden de procesamiento completo',
      text: '1° FROM → abre la tabla.  2° WHERE → filtra filas.  3° SELECT → calcula alias.  4° ORDER BY → ordena.  5° LIMIT → recorta la página final.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Los 2 smartphones más caros',
        sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id = 6\nORDER BY precio DESC\nLIMIT 2;',
      },
      {
        label: 'Los 5 pedidos más grandes no cancelados',
        sql: "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado != 'cancelado'\nORDER BY total DESC\nLIMIT 5;",
      },
    ],
  },
];

export const LESSON_44_CHALLENGES: LessonChallenge[] = [
  {
    id: 'limit-reto-1-top3',
    number: 1,
    title: 'Reto 1: Top 3 productos más caros',
    description:
      'Mostrá nombre y precio de los 3 productos más caros de la tabla productos.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Elegí nombre y precio de productos, ordenalos por precio DESC y agregá LIMIT 3 al final.',
    structureSkeleton: 'SELECT ___, ___\nFROM ___\nORDER BY ___ ___\nLIMIT ___;',
    solutionSql:
      'SELECT nombre, precio\nFROM productos\nORDER BY precio DESC\nLIMIT 3;',
    validate: validateLimitReto1,
  },
  {
    id: 'limit-reto-2-paginacion',
    number: 2,
    title: 'Reto 2: Paginación (Página 2 de 5 en 5)',
    description:
      'Mostrá nombre y precio de productos ordenados alfabéticamente por nombre, trayendo la página 2 con 5 registros por página (saltando los primeros 5).',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Ordená por nombre y usá LIMIT 5 OFFSET 5 (o su equivalente LIMIT 5, 5). Recordá: desplazamiento = (2 - 1) * 5 = 5.',
    structureSkeleton:
      'SELECT ___, ___\nFROM ___\nORDER BY ___\nLIMIT ___ OFFSET ___;',
    solutionSql:
      'SELECT nombre, precio\nFROM productos\nORDER BY nombre\nLIMIT 5 OFFSET 5;',
    validate: validateLimitReto2,
  },
  {
    id: 'limit-reto-3-combinado',
    number: 3,
    title: 'Reto 3: Top 5 pedidos no cancelados',
    description:
      "Mostrá id, fecha_pedido, estado y total de los 5 pedidos de mayor importe (total) que no estén cancelados (estado != 'cancelado').",
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      "Trabajás sobre pedidos. Filtrá con WHERE estado != 'cancelado' (o <>), ordená con ORDER BY total DESC y recortá con LIMIT 5.",
    structureSkeleton:
      "SELECT ___, ___, ___, ___\nFROM ___\nWHERE ___ != '___'\nORDER BY ___ ___\nLIMIT ___;",
    solutionSql:
      "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado != 'cancelado'\nORDER BY total DESC\nLIMIT 5;",
    validate: validateLimitReto3,
  },
];
