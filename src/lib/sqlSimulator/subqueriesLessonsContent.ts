import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAnyAllReto1,
  validateAnyAllReto2,
  validateAnyAllReto3,
  validateCorrSubqReto1,
  validateCorrSubqReto2,
  validateCorrSubqReto3,
  validateExistsReto1,
  validateExistsReto2,
  validateExistsReto3,
  validateSubqReto1,
  validateSubqReto2,
  validateSubqReto3,
} from './subqueriesValidators';

export type SubqueriesLessonKey =
  | 'subconsultas'
  | 'subconsultas-correlacionadas'
  | 'exists'
  | 'any-all';

export interface SubqueriesLessonMeta {
  key: SubqueriesLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const SUBQUERIES_LESSONS: SubqueriesLessonMeta[] = [
  {
    key: 'subconsultas',
    path: '/campus/leccion-8-1',
    aliasPath: '/leccion-8-1',
    code: '8.1',
    title: 'Lección 8.1 · Subconsultas',
    subtitle: 'Consultas anidadas en WHERE, SELECT y FROM',
    headerBadge: 'Sub Consultas · Lección 8.1',
    config: {
      lessonHeaderLabel: 'Lección 8.1 · Subconsultas',
      moduleSubtitle: 'Sub Consultas',
      completedTitle: 'Lección 8.1 completada',
      defaultQuery: '-- Escribí tu subconsulta acá\n',
      stepShortLabels: [
        'Escalar en WHERE',
        'Con IN',
        'En SELECT',
        'Tabla derivada',
        '= y NOT IN',
        'Anidadas',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_8_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_8_1_completed',
      nextLesson: {
        label: 'Ir a Lección 8.2 · Subconsultas correlacionadas',
        to: '/campus/leccion-8-2',
      },
      sections: [
        {
          id: 'escalar-where',
          number: '01',
          title: 'Subconsulta escalar en WHERE',
          summary: 'Compara cada fila con un único valor calculado primero.',
          paragraphs: [
            'En una subconsulta escalar, el SELECT interno devuelve una sola fila y una sola columna. Se ejecuta una sola vez y su resultado se reutiliza para filtrar toda la tabla.',
            'En tienda_mysql, el precio promedio de los productos es 770.72: la consulta devuelve los productos que lo superan.',
          ],
          examples: [
            {
              label: 'Productos por encima del promedio',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio > (SELECT AVG(precio) FROM productos)\nORDER BY precio DESC;',
            },
          ],
          callout: {
            title: 'ERROR 1242 si devuelve más de una fila',
            text: 'Con operadores escalares (=, >, <, >=, <=, !=) la subconsulta debe devolver como máximo 1 fila. Si devuelve varias, MySQL lanza ERROR 1242.',
            tone: 'warning',
          },
        },
        {
          id: 'columna-in',
          number: '02',
          title: 'Subconsulta de columna con IN',
          summary: 'Filtrá contra una lista dinámica de múltiples valores.',
          paragraphs: [
            'Cuando la subconsulta devuelve una columna con varias filas, se combina con IN. Primero obtenés los identificadores que cumplen un criterio y luego traés sus detalles.',
          ],
          examples: [
            {
              label: 'Productos de categorías con más de 3 ítems',
              sql: 'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE categoria_id IN (\n  SELECT categoria_id\n  FROM productos\n  GROUP BY categoria_id\n  HAVING COUNT(*) > 3\n)\nORDER BY nombre;',
            },
          ],
        },
        {
          id: 'subconsulta-select',
          number: '03',
          title: 'Subconsulta en el SELECT',
          summary: 'Agregá una columna calculada comparando cada fila con su grupo.',
          paragraphs: [
            'Podés poner una subconsulta escalar directamente como columna del SELECT para mostrar, por ejemplo, el promedio de la categoría y la diferencia de precio respecto de ese promedio.',
          ],
          examples: [
            {
              label: 'Precio vs media de Smartphones',
              sql: 'SELECT\n  nombre,\n  precio,\n  (SELECT ROUND(AVG(p2.precio), 2)\n   FROM productos p2\n   WHERE p2.categoria_id = p.categoria_id) AS media_categoria,\n  ROUND(precio - (SELECT AVG(p3.precio)\n   FROM productos p3\n   WHERE p3.categoria_id = p.categoria_id), 2) AS diferencia\nFROM productos p\nWHERE categoria_id = 6\nORDER BY precio DESC;',
            },
          ],
          callout: {
            title: 'Ojo con el rendimiento',
            text: 'En tablas muy grandes, una subconsulta en SELECT se ejecuta una vez por fila. Muchas veces conviene reemplazarla por un JOIN con tabla derivada.',
            tone: 'info',
          },
        },
        {
          id: 'tabla-derivada-from',
          number: '04',
          title: 'Subconsulta en FROM (tabla derivada)',
          summary: 'Creá una tabla temporal con alias para filtrar después de agregar.',
          paragraphs: [
            'Una tabla derivada permite pre-agregar datos adentro y aplicar un WHERE sobre los alias calculados afuera (como gasto_total > 1000).',
            'Regla obligatoria de MySQL: toda subconsulta en FROM debe tener su propio alias (AS resumen). Sin él devuelve ERROR 1248.',
          ],
          examples: [
            {
              label: 'Clientes con gasto total mayor a 1000',
              sql: 'SELECT nombre, total_pedidos, gasto_total\nFROM (\n  SELECT\n    cl.nombre,\n    COUNT(p.id) AS total_pedidos,\n    ROUND(SUM(p.total), 2) AS gasto_total\n  FROM clientes cl\n  JOIN pedidos p ON cl.id = p.cliente_id\n  GROUP BY cl.id, cl.nombre\n) AS resumen\nWHERE gasto_total > 1000\nORDER BY gasto_total DESC;',
            },
          ],
        },
        {
          id: 'comparaciones-not-in',
          number: '05',
          title: 'Operadores = y NOT IN',
          summary: 'Buscá extremos con LIMIT 1 o excluí resultados con NOT IN.',
          paragraphs: [
            'Combinar = con ORDER BY ... LIMIT 1 permite encontrar al cliente que más gastó. Con NOT IN excluís quienes aparecen en la subconsulta.',
          ],
          examples: [
            {
              label: 'Cliente con mayor gasto total',
              sql: 'SELECT nombre, apellidos\nFROM clientes\nWHERE id = (\n  SELECT cliente_id\n  FROM pedidos\n  GROUP BY cliente_id\n  ORDER BY SUM(total) DESC\n  LIMIT 1\n);',
            },
            {
              label: 'Clientes sin pedidos pendientes',
              sql: "SELECT nombre, apellidos\nFROM clientes\nWHERE id NOT IN (\n  SELECT cliente_id\n  FROM pedidos\n  WHERE estado = 'pendiente'\n)\nORDER BY nombre;",
            },
          ],
          callout: {
            title: 'Trampa de NULL con NOT IN',
            text: 'Si la subconsulta devuelve aunque sea un solo NULL, NOT IN devuelve un conjunto vacío. Para evitar ese riesgo usá NOT EXISTS (Lección 8.3).',
            tone: 'warning',
          },
        },
        {
          id: 'subconsultas-anidadas',
          number: '06',
          title: 'Subconsultas anidadas',
          summary: 'Encadená una subconsulta dentro de otra cuando hace falta.',
          paragraphs: [
            'La subconsulta más interna encuentra el precio máximo (1899.99), la intermedia obtiene su categoría (Portátiles, id 7) y la externa devuelve todos los productos de esa categoría.',
          ],
          examples: [
            {
              label: 'Productos de la categoría del artículo más caro',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE categoria_id = (\n  SELECT categoria_id\n  FROM productos\n  WHERE precio = (SELECT MAX(precio) FROM productos)\n)\nORDER BY precio DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'subq-reto-1',
          number: 1,
          title: 'Reto 1: Productos más caros que el promedio',
          description:
            'Mostrá nombre y precio de los productos cuyo precio sea mayor al promedio de toda la tabla usando una subconsulta escalar, ordenados por precio DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá WHERE precio > (SELECT AVG(precio) FROM productos).',
          structureSkeleton:
            'SELECT nombre, precio\nFROM productos\nWHERE precio > (SELECT ___ FROM ___)\nORDER BY precio DESC;',
          solutionSql:
            'SELECT nombre, precio\nFROM productos\nWHERE precio > (SELECT AVG(precio) FROM productos)\nORDER BY precio DESC;',
          validate: validateSubqReto1,
        },
        {
          id: 'subq-reto-2',
          number: 2,
          title: 'Reto 2: Categorías con más de 3 productos',
          description:
            'Mostrá nombre, precio y categoria_id de los productos pertenecientes a categorías que tengan más de 3 productos usando IN y una subconsulta con GROUP BY y HAVING, ordenado por nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'En la subconsulta agrupá por categoria_id y filtrá HAVING COUNT(*) > 3.',
          structureSkeleton:
            'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE categoria_id IN (\n  SELECT categoria_id\n  FROM productos\n  GROUP BY ___\n  HAVING ___ > 3\n)\nORDER BY nombre;',
          solutionSql:
            'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE categoria_id IN (\n  SELECT categoria_id\n  FROM productos\n  GROUP BY categoria_id\n  HAVING COUNT(*) > 3\n)\nORDER BY nombre;',
          validate: validateSubqReto2,
        },
        {
          id: 'subq-reto-3',
          number: 3,
          title: 'Reto 3: Tabla derivada de gasto por cliente',
          description:
            'Usá una subconsulta en FROM (alias resumen) que calcule nombre, total_pedidos (COUNT(p.id)) y gasto_total (ROUND(SUM(p.total), 2)) uniendo clientes y pedidos. Afuera filtrá gasto_total > 1000 y ordená por gasto_total DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Recordá darle un alias obligatorio a la subconsulta en FROM (por ejemplo AS resumen).',
          structureSkeleton:
            'SELECT nombre, total_pedidos, gasto_total\nFROM (\n  SELECT cl.nombre, COUNT(p.id) AS total_pedidos, ROUND(SUM(p.total), 2) AS gasto_total\n  FROM clientes cl\n  JOIN pedidos p ON ___\n  GROUP BY cl.id, cl.nombre\n) AS ___\nWHERE ___ > ___\nORDER BY gasto_total DESC;',
          solutionSql:
            'SELECT nombre, total_pedidos, gasto_total\nFROM (\n  SELECT\n    cl.nombre,\n    COUNT(p.id) AS total_pedidos,\n    ROUND(SUM(p.total), 2) AS gasto_total\n  FROM clientes cl\n  JOIN pedidos p ON cl.id = p.cliente_id\n  GROUP BY cl.id, cl.nombre\n) AS resumen\nWHERE gasto_total > 1000\nORDER BY gasto_total DESC;',
          validate: validateSubqReto3,
        },
      ],
    },
  },
  {
    key: 'subconsultas-correlacionadas',
    path: '/campus/leccion-8-2',
    aliasPath: '/leccion-8-2',
    code: '8.2',
    title: 'Lección 8.2 · Subconsultas correlacionadas',
    subtitle: 'Subconsultas que referencian la consulta exterior',
    headerBadge: 'Sub Consultas · Lección 8.2',
    config: {
      lessonHeaderLabel: 'Lección 8.2 · Subconsultas correlacionadas',
      moduleSubtitle: 'Sub Consultas',
      completedTitle: 'Lección 8.2 completada',
      defaultQuery: '-- Escribí tu subconsulta correlacionada acá\n',
      stepShortLabels: [
        'Normal vs corr.',
        'Media categoría',
        'Por supervisor',
        'En SELECT',
        'En HAVING',
        'Rendimiento',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_8_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_8_2_completed',
      nextLesson: {
        label: 'Ir a Lección 8.3 · EXISTS',
        to: '/campus/leccion-8-3',
      },
      sections: [
        {
          id: 'normal-vs-correlacionada',
          number: '01',
          title: 'Diferencia con subconsultas normales',
          summary: 'La referencia a un alias externo convierte la subconsulta en correlacionada.',
          paragraphs: [
            'Cuando comparás contra AVG(precio) global, el valor se calcula una sola vez. Cuando filtrás WHERE p2.categoria_id = p.categoria_id, la referencia p.categoria_id cambia en cada fila exterior.',
          ],
          examples: [
            {
              label: 'Normal (se ejecuta 1 vez)',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio > (SELECT AVG(precio) FROM productos);',
            },
            {
              label: 'Correlacionada (se evalúa por cada fila)',
              sql: 'SELECT nombre, precio, categoria_id\nFROM productos p\nWHERE precio > (\n  SELECT AVG(p2.precio)\n  FROM productos p2\n  WHERE p2.categoria_id = p.categoria_id\n);',
            },
          ],
        },
        {
          id: 'productos-media-categoria',
          number: '02',
          title: 'Productos sobre la media de su categoría',
          summary: 'Combiná JOIN con una subconsulta correlacionada.',
          paragraphs: [
            'Cada categoría tiene su propio promedio: en Smartphones (874.74) solo superan la media iPhone y Samsung; en Accesorios electrónicos solo la funda de silicona (49.99).',
          ],
          examples: [
            {
              label: 'Con nombre de categoría',
              sql: 'SELECT\n  p.nombre AS producto,\n  p.precio,\n  c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nWHERE p.precio > (\n  SELECT AVG(p2.precio)\n  FROM productos p2\n  WHERE p2.categoria_id = p.categoria_id\n)\nORDER BY c.nombre, p.precio DESC;',
            },
          ],
        },
        {
          id: 'empleados-supervisor',
          number: '03',
          title: 'Empleados por encima de su nivel',
          summary: 'Compará el salario de cada empleado contra sus pares con el mismo supervisor.',
          paragraphs: [
            'Sofía supera la media de quienes reportan a Ricardo (Sofía y Alberto), y Natalia supera la media de quienes reportan a Sofía (Natalia, Daniel y Patricia).',
          ],
          examples: [
            {
              label: 'Salario sobre la media del mismo supervisor',
              sql: 'SELECT\n  e.nombre,\n  e.puesto,\n  e.salario\nFROM empleados e\nWHERE e.salario > (\n  SELECT AVG(e2.salario)\n  FROM empleados e2\n  WHERE e2.supervisor_id = e.supervisor_id\n)\nORDER BY e.salario DESC;',
            },
          ],
        },
        {
          id: 'correlacionada-select',
          number: '04',
          title: 'Subconsulta correlacionada en SELECT',
          summary: 'Calculá múltiples métricas independientes por cada registro.',
          paragraphs: [
            'Podés consultar el total de pedidos y el mayor pedido de cada cliente directo en la lista de columnas, aunque para grandes volúmenes suele rendir mejor un LEFT JOIN con GROUP BY.',
          ],
          examples: [
            {
              label: 'Pedidos y mayor compra por cliente',
              sql: 'SELECT\n  cl.nombre,\n  (SELECT COUNT(*)\n   FROM pedidos p\n   WHERE p.cliente_id = cl.id) AS total_pedidos,\n  (SELECT MAX(p.total)\n   FROM pedidos p\n   WHERE p.cliente_id = cl.id) AS pedido_mayor\nFROM clientes cl\nORDER BY total_pedidos DESC, cl.nombre\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'correlacionada-having',
          number: '05',
          title: 'Subconsulta en HAVING con tabla derivada',
          summary: 'Filtrá grupos comparando contra el promedio de conteos.',
          paragraphs: [
            'La subconsulta interna calcula cuántos productos tiene cada categoría y la externa obtiene el promedio de esos conteos para quedarse solo con las categorías por encima de esa media.',
          ],
          examples: [
            {
              label: 'Categorías sobre la media de productos',
              sql: 'SELECT\n  c.nombre AS categoria,\n  COUNT(*) AS productos\nFROM categorias c\nJOIN productos p ON c.id = p.categoria_id\nGROUP BY c.id, c.nombre\nHAVING COUNT(*) > (\n  SELECT AVG(cnt)\n  FROM (\n    SELECT COUNT(*) AS cnt\n    FROM productos\n    GROUP BY categoria_id\n  ) AS medias\n)\nORDER BY productos DESC;',
            },
          ],
        },
        {
          id: 'rendimiento-correlacionadas',
          number: '06',
          title: 'Consideraciones de rendimiento',
          summary: 'Evaluá si conviene reescribirla como JOIN o CTE.',
          paragraphs: [
            'Con 10.000 filas externas, una subconsulta correlacionada puede ejecutarse hasta 10.000 veces. Cuando notes lentitud en bases reales, probá reescribirla con un JOIN a una tabla derivada.',
          ],
          examples: [],
          callout: {
            title: 'Regla práctica',
            text: 'Si la lógica es fácil de leer como correlación en tablas chicas, es perfectamente válida. En reportes pesados, preferí JOIN + GROUP BY.',
            tone: 'info',
          },
        },
      ],
      challenges: [
        {
          id: 'corr-subq-reto-1',
          number: 1,
          title: 'Reto 1: Productos sobre la media de su categoría',
          description:
            'Uní productos p y categorias c para mostrar producto (p.nombre), precio y categoria (c.nombre) de los productos cuyo precio supere el promedio de su misma categoría, ordenado por c.nombre, p.precio DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá dos alias distintos para productos (p afuera, p2 adentro) y correlacioná p2.categoria_id = p.categoria_id.',
          structureSkeleton:
            'SELECT p.nombre AS producto, p.precio, c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nWHERE p.precio > (\n  SELECT AVG(___)\n  FROM productos p2\n  WHERE p2.categoria_id = ___\n)\nORDER BY c.nombre, p.precio DESC;',
          solutionSql:
            'SELECT p.nombre AS producto, p.precio, c.nombre AS categoria\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nWHERE p.precio > (\n  SELECT AVG(p2.precio)\n  FROM productos p2\n  WHERE p2.categoria_id = p.categoria_id\n)\nORDER BY c.nombre, p.precio DESC;',
          validate: validateCorrSubqReto1,
        },
        {
          id: 'corr-subq-reto-2',
          number: 2,
          title: 'Reto 2: Salarios sobre el promedio del mismo supervisor',
          description:
            'Mostrá nombre, puesto y salario de los empleados que ganen más que el promedio de los empleados con el mismo supervisor_id, ordenado por salario DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Correlacioná e2.supervisor_id = e.supervisor_id dentro del WHERE de la subconsulta.',
          structureSkeleton:
            'SELECT e.nombre, e.puesto, e.salario\nFROM empleados e\nWHERE e.salario > (\n  SELECT AVG(e2.salario)\n  FROM empleados e2\n  WHERE ___ = ___\n)\nORDER BY e.salario DESC;',
          solutionSql:
            'SELECT e.nombre, e.puesto, e.salario\nFROM empleados e\nWHERE e.salario > (\n  SELECT AVG(e2.salario)\n  FROM empleados e2\n  WHERE e2.supervisor_id = e.supervisor_id\n)\nORDER BY e.salario DESC;',
          validate: validateCorrSubqReto2,
        },
        {
          id: 'corr-subq-reto-3',
          number: 3,
          title: 'Reto 3: Métricas de cliente en el SELECT',
          description:
            'Mostrá nombre, total_pedidos (COUNT(*)) y pedido_mayor (MAX(p.total)) de los primeros 5 clientes usando dos subconsultas correlacionadas en SELECT, ordenado por total_pedidos DESC, cl.nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Cada subconsulta en SELECT filtra pedidos p WHERE p.cliente_id = cl.id.',
          structureSkeleton:
            'SELECT\n  cl.nombre,\n  (SELECT COUNT(*) FROM pedidos p WHERE ___) AS total_pedidos,\n  (SELECT MAX(p.total) FROM pedidos p WHERE ___) AS pedido_mayor\nFROM clientes cl\nORDER BY total_pedidos DESC, cl.nombre\nLIMIT 5;',
          solutionSql:
            'SELECT\n  cl.nombre,\n  (SELECT COUNT(*) FROM pedidos p WHERE p.cliente_id = cl.id) AS total_pedidos,\n  (SELECT MAX(p.total) FROM pedidos p WHERE p.cliente_id = cl.id) AS pedido_mayor\nFROM clientes cl\nORDER BY total_pedidos DESC, cl.nombre\nLIMIT 5;',
          validate: validateCorrSubqReto3,
        },
      ],
    },
  },
  {
    key: 'exists',
    path: '/campus/leccion-8-3',
    aliasPath: '/leccion-8-3',
    code: '8.3',
    title: 'Lección 8.3 · EXISTS',
    subtitle: 'Comprobar existencia sin trampas de NULL',
    headerBadge: 'Sub Consultas · Lección 8.3',
    config: {
      lessonHeaderLabel: 'Lección 8.3 · EXISTS',
      moduleSubtitle: 'Sub Consultas',
      completedTitle: 'Lección 8.3 completada',
      defaultQuery: '-- Escribí tu consulta con EXISTS acá\n',
      stepShortLabels: [
        'Con pedidos',
        'NOT EXISTS',
        'EXISTS vs IN',
        'Vs NOT IN',
        'Condiciones',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_8_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_8_3_completed',
      nextLesson: {
        label: 'Ir a Lección 8.4 · ANY / ALL',
        to: '/campus/leccion-8-4',
      },
      sections: [
        {
          id: 'exists-basico',
          number: '01',
          title: 'Clientes con al menos un pedido',
          summary: 'MySQL frena apenas encuentra la primera coincidencia.',
          paragraphs: [
            'Por convención se escribe SELECT 1 dentro de EXISTS porque no importa qué columna devuelve la subconsulta, solo si existe al menos una fila.',
          ],
          examples: [
            {
              label: 'Sintaxis general',
              sql: 'SELECT columnas\nFROM tabla\nWHERE EXISTS (subconsulta);',
            },
            {
              label: 'Clientes con pedidos registrados',
              sql: 'SELECT cl.nombre, cl.apellidos\nFROM clientes cl\nWHERE EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = cl.id\n)\nORDER BY cl.nombre;',
            },
          ],
        },
        {
          id: 'not-exists',
          number: '02',
          title: 'NOT EXISTS: registros sin relación',
          summary: 'La alternativa más clara y segura a LEFT JOIN ... IS NULL.',
          paragraphs: [
            'En tienda_mysql hay 3 clientes que todavía no hicieron pedidos (Lucía, Marta y Paula) y 6 categorías sin productos directos.',
          ],
          examples: [
            {
              label: 'Clientes sin pedidos',
              sql: 'SELECT cl.nombre, cl.apellidos, cl.email\nFROM clientes cl\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = cl.id\n)\nORDER BY cl.nombre;',
            },
            {
              label: 'Empleados sin pedidos gestionados',
              sql: 'SELECT e.nombre, e.puesto\nFROM empleados e\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.empleado_id = e.id\n)\nORDER BY e.nombre;',
            },
          ],
        },
        {
          id: 'exists-vs-in',
          number: '03',
          title: 'EXISTS vs IN',
          summary: 'Ambas devuelven el mismo resultado para búsquedas positivas.',
          paragraphs: [
            'EXISTS suele rendir mejor cuando la tabla exterior es pequeña y la interna muy grande (se detiene al primer match). IN es más compacto para listas cortas.',
          ],
          examples: [
            {
              label: 'Con EXISTS',
              sql: "SELECT cl.nombre\nFROM clientes cl\nWHERE EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = cl.id\n    AND p.estado = 'entregado'\n)\nORDER BY cl.nombre;",
            },
            {
              label: 'Con IN (equivalente)',
              sql: "SELECT cl.nombre\nFROM clientes cl\nWHERE cl.id IN (\n  SELECT cliente_id\n  FROM pedidos\n  WHERE estado = 'entregado'\n)\nORDER BY cl.nombre;",
            },
          ],
        },
        {
          id: 'not-exists-vs-not-in',
          number: '04',
          title: 'Por qué NOT EXISTS vence a NOT IN',
          summary: 'NOT EXISTS nunca se rompe si la subconsulta contiene NULL.',
          paragraphs: [
            'Si una subconsulta de NOT IN devuelve aunque sea un solo NULL, toda la consulta queda vacía. NOT EXISTS solo verifica presencia de filas, así que es siempre seguro.',
          ],
          examples: [],
          callout: {
            title: 'Recomendación estándar',
            text: 'Cuando necesites buscar "los que no tienen relación", preferí siempre NOT EXISTS (o LEFT JOIN ... WHERE IS NULL).',
            tone: 'info',
          },
        },
        {
          id: 'exists-condiciones',
          number: '05',
          title: 'EXISTS con múltiples condiciones',
          summary: 'Agregá todos los filtros necesarios dentro de la subconsulta.',
          paragraphs: [
            'Podés exigir que exista al menos un pedido entregado mayor a 500 o combinar varios EXISTS con AND (por ejemplo, clientes con compras y también reseñas en esquemas más grandes).',
          ],
          examples: [
            {
              label: 'Clientes con pedidos entregados > 500',
              sql: "SELECT cl.nombre, cl.apellidos\nFROM clientes cl\nWHERE EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = cl.id\n    AND p.total > 500\n    AND p.estado = 'entregado'\n)\nORDER BY cl.nombre;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'exists-reto-1',
          number: 1,
          title: 'Reto 1: Clientes sin pedidos (NOT EXISTS)',
          description:
            'Mostrá nombre, apellidos y email de los clientes que no tienen ningún pedido registrado usando NOT EXISTS, ordenado por cl.nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = cl.id).',
          structureSkeleton:
            'SELECT cl.nombre, cl.apellidos, cl.email\nFROM clientes cl\nWHERE ___ (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = ___\n)\nORDER BY cl.nombre;',
          solutionSql:
            'SELECT cl.nombre, cl.apellidos, cl.email\nFROM clientes cl\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = cl.id\n)\nORDER BY cl.nombre;',
          validate: validateExistsReto1,
        },
        {
          id: 'exists-reto-2',
          number: 2,
          title: 'Reto 2: Categorías sin productos directos',
          description:
            'Mostrá nombre de las categorías (categorias c) que no tienen ningún producto asociado en productos p usando NOT EXISTS, ordenado por c.nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Correlacioná p.categoria_id = c.id dentro del NOT EXISTS.',
          structureSkeleton:
            'SELECT c.nombre\nFROM categorias c\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM productos p\n  WHERE ___ = ___\n)\nORDER BY c.nombre;',
          solutionSql:
            'SELECT c.nombre\nFROM categorias c\nWHERE NOT EXISTS (\n  SELECT 1\n  FROM productos p\n  WHERE p.categoria_id = c.id\n)\nORDER BY c.nombre;',
          validate: validateExistsReto2,
        },
        {
          id: 'exists-reto-3',
          number: 3,
          title: 'Reto 3: Clientes VIP con pedido entregado > 500',
          description:
            "Mostrá nombre y apellidos de los clientes que tengan al menos un pedido con total > 500 y estado = 'entregado' usando EXISTS, ordenado por cl.nombre.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "Poné p.total > 500 AND p.estado = 'entregado' dentro de la subconsulta EXISTS.",
          structureSkeleton:
            "SELECT cl.nombre, cl.apellidos\nFROM clientes cl\nWHERE EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = cl.id\n    AND p.total > ___\n    AND p.estado = '___'\n)\nORDER BY cl.nombre;",
          solutionSql:
            "SELECT cl.nombre, cl.apellidos\nFROM clientes cl\nWHERE EXISTS (\n  SELECT 1\n  FROM pedidos p\n  WHERE p.cliente_id = cl.id\n    AND p.total > 500\n    AND p.estado = 'entregado'\n)\nORDER BY cl.nombre;",
          validate: validateExistsReto3,
        },
      ],
    },
  },
  {
    key: 'any-all',
    path: '/campus/leccion-8-4',
    aliasPath: '/leccion-8-4',
    code: '8.4',
    title: 'Lección 8.4 · ANY / ALL',
    subtitle: 'Comparar contra un conjunto de valores',
    headerBadge: 'Sub Consultas · Lección 8.4',
    config: {
      lessonHeaderLabel: 'Lección 8.4 · ANY / ALL',
      moduleSubtitle: 'Sub Consultas',
      completedTitle: 'Lección 8.4 completada',
      defaultQuery: '-- Escribí tu consulta con ANY o ALL acá\n',
      stepShortLabels: [
        'ANY (mínimo)',
        'ALL (máximo)',
        'Directores',
        'Equivalencias',
        'Cuándo usar',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_8_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_8_4_completed',
      nextLesson: {
        label: 'Ir a Lección 9.1 · INSERT',
        to: '/campus/leccion-9-1',
      },
      sections: [
        {
          id: 'any-minimo',
          number: '01',
          title: 'ANY: mayor que al menos uno',
          summary: '> ANY equivale a ser mayor que el mínimo del conjunto.',
          paragraphs: [
            'Los Smartphones (categoria_id = 6) cuestan entre 599.99 y 1299.99. Buscar precio > ANY (...) equivale a exigir precio > 599.99.',
          ],
          examples: [
            {
              label: 'Sintaxis general',
              sql: 'WHERE valor operador ANY (subconsulta)\nWHERE valor operador ALL (subconsulta)',
            },
            {
              label: 'Fuera de Smartphones más caros que algún smartphone',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio > ANY (\n  SELECT precio\n  FROM productos\n  WHERE categoria_id = 6\n)\nAND categoria_id != 6\nORDER BY precio DESC;',
            },
          ],
        },
        {
          id: 'all-maximo',
          number: '02',
          title: 'ALL: mayor que todos',
          summary: '> ALL equivale a ser mayor que el máximo del conjunto.',
          paragraphs: [
            'Aquí MySQL exige superar 1299.99 (el smartphone más caro). Solo los tres portátiles cumplen esa condición.',
          ],
          examples: [
            {
              label: 'Más caros que todos los smartphones',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio > ALL (\n  SELECT precio\n  FROM productos\n  WHERE categoria_id = 6\n)\nORDER BY precio DESC;',
            },
          ],
        },
        {
          id: 'directores-any-all',
          number: '03',
          title: 'Diferencia clara: salarios de directores',
          summary: 'Compará contra 52000, 55000 y 75000 con > ANY, > ALL y < ALL.',
          paragraphs: [
            'Con > ANY se supera el mínimo (52000): aparecen Ricardo y Sofía. Con > ALL nadie supera 75000 (Empty set). Con < ALL aparecen los 7 empleados debajo de 52000.',
          ],
          examples: [
            {
              label: 'Ganan más que al menos un director',
              sql: "SELECT nombre, puesto, salario\nFROM empleados\nWHERE salario > ANY (\n  SELECT salario\n  FROM empleados\n  WHERE puesto LIKE 'Director%'\n)\nORDER BY salario DESC;",
            },
            {
              label: 'Ganan menos que todos los directores',
              sql: "SELECT nombre, puesto, salario\nFROM empleados\nWHERE salario < ALL (\n  SELECT salario\n  FROM empleados\n  WHERE puesto LIKE 'Director%'\n)\nORDER BY salario DESC;",
            },
          ],
        },
        {
          id: 'equivalencias-in',
          number: '04',
          title: 'Equivalencias: = ANY y <> ALL',
          summary: '= ANY equivale a IN, <> ALL equivale a NOT IN, y SOME es sinónimo de ANY.',
          paragraphs: [
            'En la práctica preferimos IN sobre = ANY por claridad, y NOT EXISTS sobre <> ALL porque <> ALL hereda el mismo riesgo de NULLs que NOT IN.',
          ],
          examples: [
            {
              label: '= ANY equivalente a IN',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE categoria_id = ANY (\n  SELECT categoria_id\n  FROM productos\n  GROUP BY categoria_id\n  HAVING COUNT(*) >= 4\n)\nORDER BY precio DESC;',
            },
            {
              label: '<> ALL equivalente a NOT IN',
              sql: 'SELECT nombre\nFROM clientes\nWHERE id <> ALL (\n  SELECT DISTINCT cliente_id FROM pedidos\n)\nORDER BY nombre;',
            },
          ],
        },
        {
          id: 'cuando-usar-any-all',
          number: '05',
          title: 'Cuándo brillan ANY y ALL',
          summary: 'Ideales para comparaciones de rango (>, <, >=, <=).',
          paragraphs: [
            'Usá SOME solo si te toca leer consultas legacy: es un sinónimo exacto de ANY. Para desigualdad sin riesgo de NULLs recordá usar NOT EXISTS.',
          ],
          examples: [
            {
              label: 'Pedidos mayores a todos los cancelados',
              sql: "SELECT id, total, estado\nFROM pedidos\nWHERE total > ALL (\n  SELECT total\n  FROM pedidos\n  WHERE estado = 'cancelado'\n)\nORDER BY total DESC;",
            },
          ],
          callout: {
            title: 'Resumen del módulo Sub Consultas',
            text: 'Ya dominás subconsultas escalares, de columna, tablas derivadas, correlacionadas, EXISTS/NOT EXISTS y ANY/ALL.',
            tone: 'info',
          },
        },
      ],
      challenges: [
        {
          id: 'any-all-reto-1',
          number: 1,
          title: 'Reto 1: Más caros que algún smartphone (> ANY)',
          description:
            'Mostrá nombre y precio de los productos que NO son de categoria_id 6 y cuestan más que al menos un smartphone usando > ANY, ordenado por precio DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá precio > ANY (SELECT precio FROM productos WHERE categoria_id = 6) AND categoria_id != 6.',
          structureSkeleton:
            'SELECT nombre, precio\nFROM productos\nWHERE precio > ___ (\n  SELECT precio\n  FROM productos\n  WHERE categoria_id = ___\n)\nAND categoria_id != 6\nORDER BY precio DESC;',
          solutionSql:
            'SELECT nombre, precio\nFROM productos\nWHERE precio > ANY (\n  SELECT precio\n  FROM productos\n  WHERE categoria_id = 6\n)\nAND categoria_id != 6\nORDER BY precio DESC;',
          validate: validateAnyAllReto1,
        },
        {
          id: 'any-all-reto-2',
          number: 2,
          title: 'Reto 2: Salarios menores a todos los directores',
          description:
            "Mostrá nombre, puesto y salario de los empleados cuyo salario sea menor que todos los puestos que empiezan con 'Director%' usando < ALL, ordenado por salario DESC.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "Usá WHERE salario < ALL (SELECT salario FROM empleados WHERE puesto LIKE 'Director%').",
          structureSkeleton:
            "SELECT nombre, puesto, salario\nFROM empleados\nWHERE salario < ___ (\n  SELECT salario\n  FROM empleados\n  WHERE puesto LIKE '___'\n)\nORDER BY salario DESC;",
          solutionSql:
            "SELECT nombre, puesto, salario\nFROM empleados\nWHERE salario < ALL (\n  SELECT salario\n  FROM empleados\n  WHERE puesto LIKE 'Director%'\n)\nORDER BY salario DESC;",
          validate: validateAnyAllReto2,
        },
        {
          id: 'any-all-reto-3',
          number: 3,
          title: 'Reto 3: Pedidos mayores a todos los cancelados',
          description:
            "Mostrá id, total y estado de los pedidos cuyo total sea mayor que todos los pedidos con estado 'cancelado' usando > ALL, ordenado por total DESC.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "Compará total > ALL (SELECT total FROM pedidos WHERE estado = 'cancelado').",
          structureSkeleton:
            "SELECT id, total, estado\nFROM pedidos\nWHERE total > ___ (\n  SELECT total\n  FROM pedidos\n  WHERE estado = '___'\n)\nORDER BY total DESC;",
          solutionSql:
            "SELECT id, total, estado\nFROM pedidos\nWHERE total > ALL (\n  SELECT total\n  FROM pedidos\n  WHERE estado = 'cancelado'\n)\nORDER BY total DESC;",
          validate: validateAnyAllReto3,
        },
      ],
    },
  },
];

export function getSubqueriesLesson(key: SubqueriesLessonKey): SubqueriesLessonMeta {
  const found = SUBQUERIES_LESSONS.find((l) => l.key === key);
  if (!found) {
    throw new Error(`Subqueries lesson not found: ${key}`);
  }
  return found;
}
