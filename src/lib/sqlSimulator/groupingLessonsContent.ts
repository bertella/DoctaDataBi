import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateGroupByReto1,
  validateGroupByReto2,
  validateGroupByReto3,
  validateHavingCountReto1,
  validateHavingCountReto2,
  validateHavingCountReto3,
  validateHavingReto1,
  validateHavingReto2,
  validateHavingReto3,
  validateRollupReto1,
  validateRollupReto2,
  validateRollupReto3,
} from './groupingValidators';

export type GroupingLessonKey = 'group-by' | 'having' | 'having-count' | 'rollup';

export interface GroupingLessonMeta {
  key: GroupingLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const GROUPING_LESSONS: GroupingLessonMeta[] = [
  {
    key: 'group-by',
    path: '/campus/leccion-6-1',
    aliasPath: '/leccion-6-1',
    code: '6.1',
    title: 'Lección 6.1 · GROUP BY',
    subtitle: 'Agrupar filas y calcular métricas',
    headerBadge: 'Agrupación · Lección 6.1',
    config: {
      lessonHeaderLabel: 'Lección 6.1 · GROUP BY',
      moduleSubtitle: 'Agrupación',
      completedTitle: 'Lección 6.1 completada',
      defaultQuery: '-- Escribí tu consulta con GROUP BY acá\n',
      stepShortLabels: [
        'Qué hace',
        'Agregaciones',
        'JOIN y columnas',
        'WHERE y fechas',
        'Regla y orden',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_6_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_6_1_completed',
      nextLesson: {
        label: 'Ir a Lección 6.2 · HAVING',
        to: '/campus/leccion-6-2',
      },
      sections: [
        {
          id: 'que-hace-group-by',
          number: '01',
          title: '¿Qué hace GROUP BY?',
          summary: 'Agrupa filas con el mismo valor para calcular estadísticas por grupo.',
          paragraphs: [
            'Sin GROUP BY, funciones como COUNT, SUM o AVG operan sobre toda la tabla a la vez. Con GROUP BY, MySQL arma grupos por una o varias columnas y calcula cada función por separado.',
            'Se escribe después de WHERE y antes de ORDER BY. Nota: este simulador usa una muestra reducida de tienda_mysql (11 productos, 10 pedidos, 9 clientes, 10 empleados y 10 categorías) para que veas todo en una sola pantalla.',
          ],
          examples: [
            {
              label: 'Sintaxis general',
              sql: 'SELECT columnas, funcion_agregacion(columna)\nFROM tabla\nWHERE condicion\nGROUP BY columna1, columna2\nORDER BY columna;',
            },
            {
              label: 'Contar productos por categoría',
              sql: 'SELECT categoria_id, COUNT(*) AS total_productos\nFROM productos\nGROUP BY categoria_id\nORDER BY categoria_id;',
            },
          ],
        },
        {
          id: 'funciones-agregacion',
          number: '02',
          title: 'Funciones de agregación principales',
          summary: 'Las 6 funciones esenciales que acompañan a GROUP BY.',
          paragraphs: [
            'Todas las funciones de agregación ignoran valores NULL excepto COUNT(*), que cuenta todas las filas del grupo.',
          ],
          table: {
            headers: ['Función', 'Descripción'],
            rows: [
              ['COUNT(*)', 'Cuenta el número de filas'],
              ['COUNT(col)', 'Cuenta filas donde col no es NULL'],
              ['SUM(col)', 'Suma los valores de la columna'],
              ['AVG(col)', 'Calcula la media aritmética'],
              ['MIN(col)', 'Devuelve el valor mínimo'],
              ['MAX(col)', 'Devuelve el valor máximo'],
            ],
          },
          examples: [
            {
              label: 'Resumen global sin GROUP BY',
              sql: 'SELECT\n  COUNT(*) AS total_productos,\n  ROUND(AVG(precio), 2) AS precio_medio,\n  MIN(precio) AS precio_minimo,\n  MAX(precio) AS precio_maximo,\n  SUM(stock) AS stock_total\nFROM productos;',
            },
            {
              label: 'Múltiples agregaciones por categoría',
              sql: 'SELECT\n  categoria_id,\n  COUNT(*) AS total,\n  ROUND(AVG(precio), 2) AS precio_medio,\n  MIN(precio) AS mas_barato,\n  MAX(precio) AS mas_caro,\n  SUM(stock) AS stock_total\nFROM productos\nGROUP BY categoria_id\nORDER BY precio_medio DESC;',
            },
          ],
        },
        {
          id: 'group-by-join-multiples',
          number: '03',
          title: 'GROUP BY con JOIN y múltiples columnas',
          summary: 'Mostrá nombres reales y combiná más de una columna de agrupación.',
          paragraphs: [
            'Unir productos con categorias te permite mostrar "Smartphones" o "Portátiles" en vez de solo un ID.',
            'Si ponés varias columnas en GROUP BY (por ejemplo, estado y empleado_id), MySQL crea un grupo distinto por cada combinación única.',
          ],
          examples: [
            {
              label: 'GROUP BY con INNER JOIN',
              sql: 'SELECT\n  c.nombre AS categoria,\n  COUNT(*) AS total,\n  ROUND(AVG(p.precio), 2) AS precio_medio,\n  SUM(p.stock) AS stock_total\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nORDER BY total DESC;',
            },
            {
              label: 'GROUP BY con dos columnas',
              sql: 'SELECT\n  estado,\n  empleado_id,\n  COUNT(*) AS total_pedidos,\n  SUM(total) AS importe_total\nFROM pedidos\nGROUP BY estado, empleado_id\nORDER BY estado, empleado_id;',
            },
          ],
        },
        {
          id: 'group-by-where-expresiones',
          number: '04',
          title: 'WHERE antes de agrupar y expresiones de fecha',
          summary: 'Filtrá filas antes de armar los grupos o agrupá por año y mes.',
          paragraphs: [
            'WHERE actúa antes de GROUP BY: primero descarta filas individuales y después agrupa las que quedaron.',
            'También podés agrupar por el resultado de una función como YEAR(fecha_pedido) y MONTH(fecha_pedido), o usar SUM condicional (SUM(estado = \'entregado\')) aprovechando que TRUE vale 1 y FALSE vale 0.',
          ],
          examples: [
            {
              label: 'WHERE + GROUP BY en diciembre 2025',
              sql: "SELECT\n  estado,\n  COUNT(*) AS total,\n  ROUND(AVG(total), 2) AS media_total\nFROM pedidos\nWHERE fecha_pedido >= '2025-12-01'\nGROUP BY estado\nORDER BY total DESC;",
            },
            {
              label: 'Agrupar por año y mes',
              sql: 'SELECT\n  YEAR(fecha_pedido) AS anio,\n  MONTH(fecha_pedido) AS mes,\n  COUNT(*) AS total_pedidos,\n  ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY YEAR(fecha_pedido), MONTH(fecha_pedido)\nORDER BY anio, mes;',
            },
            {
              label: 'SUM condicional por empleado',
              sql: "SELECT\n  empleado_id,\n  COUNT(*) AS total,\n  SUM(estado = 'entregado') AS entregados,\n  SUM(estado = 'cancelado') AS cancelados,\n  SUM(estado IN ('pendiente', 'procesando', 'enviado')) AS activos\nFROM pedidos\nGROUP BY empleado_id;",
            },
          ],
        },
        {
          id: 'only-full-group-by',
          number: '05',
          title: 'ONLY_FULL_GROUP_BY y orden de ejecución',
          summary: 'Toda columna suelta en SELECT debe estar en el GROUP BY.',
          paragraphs: [
            'En MySQL moderno, si pedís una columna como nombre en SELECT sin incluirla en GROUP BY ni en una función de agregación, MySQL lanza ERROR 1055 (ONLY_FULL_GROUP_BY) porque no sabe qué nombre mostrar de todo el grupo.',
            'Orden de procesamiento hasta acá: 1) FROM / JOIN → 2) WHERE (filas) → 3) GROUP BY → 4) SELECT → 5) ORDER BY → 6) LIMIT. Para filtrar después de agrupar necesitarás HAVING (próxima lección).',
          ],
          callout: {
            title: 'Error clásico: ERROR 1055',
            text: 'Si aparece una columna fuera de COUNT/SUM/AVG/MIN/MAX, agregala también a GROUP BY o quitala del SELECT.',
            tone: 'warning',
          },
          examples: [
            {
              label: 'Ejemplo que dispara ERROR 1055',
              sql: 'SELECT nombre, categoria_id, AVG(precio)\nFROM productos\nGROUP BY categoria_id;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'group-by-reto-1',
          number: 1,
          title: 'Reto 1: Productos por categoría',
          description:
            'Mostrá categoria_id y la cantidad de productos (AS total_productos) de cada categoría en la tabla productos.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá COUNT(*) AS total_productos y agrupá con GROUP BY categoria_id.',
          structureSkeleton:
            'SELECT categoria_id, COUNT(*) AS total_productos\nFROM ___\nGROUP BY ___;',
          solutionSql:
            'SELECT categoria_id, COUNT(*) AS total_productos\nFROM productos\nGROUP BY categoria_id;',
          validate: validateGroupByReto1,
        },
        {
          id: 'group-by-reto-2',
          number: 2,
          title: 'Reto 2: Resumen con JOIN',
          description:
            'Uní productos p y categorias c para mostrar categoria (c.nombre), total (COUNT(*)) y precio_medio (ROUND(AVG(p.precio), 2)), ordenado por total DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá JOIN categorias c ON p.categoria_id = c.id, agrupá por c.nombre y ordená por total DESC.',
          structureSkeleton:
            'SELECT\n  c.nombre AS categoria,\n  COUNT(*) AS total,\n  ROUND(AVG(p.precio), 2) AS precio_medio\nFROM productos p\nJOIN categorias c ON ___\nGROUP BY ___\nORDER BY total DESC;',
          solutionSql:
            'SELECT c.nombre AS categoria, COUNT(*) AS total, ROUND(AVG(p.precio), 2) AS precio_medio\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nORDER BY total DESC;',
          validate: validateGroupByReto2,
        },
        {
          id: 'group-by-reto-3',
          number: 3,
          title: 'Reto 3: Pedidos e ingresos por año y mes',
          description:
            'Mostrá anio (YEAR(fecha_pedido)), mes (MONTH(fecha_pedido)), total_pedidos (COUNT(*)) e ingresos (ROUND(SUM(total), 2)) desde pedidos, ordenado por anio, mes.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Agrupá por YEAR(fecha_pedido), MONTH(fecha_pedido) y ordená por anio, mes.',
          structureSkeleton:
            'SELECT\n  YEAR(fecha_pedido) AS anio,\n  MONTH(fecha_pedido) AS mes,\n  COUNT(*) AS total_pedidos,\n  ROUND(SUM(total), 2) AS ingresos\nFROM ___\nGROUP BY ___, ___\nORDER BY anio, mes;',
          solutionSql:
            'SELECT YEAR(fecha_pedido) AS anio, MONTH(fecha_pedido) AS mes, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY YEAR(fecha_pedido), MONTH(fecha_pedido)\nORDER BY anio, mes;',
          validate: validateGroupByReto3,
        },
      ],
    },
  },
  {
    key: 'having',
    path: '/campus/leccion-6-2',
    aliasPath: '/leccion-6-2',
    code: '6.2',
    title: 'Lección 6.2 · HAVING',
    subtitle: 'Filtrar grupos ya agregados',
    headerBadge: 'Agrupación · Lección 6.2',
    config: {
      lessonHeaderLabel: 'Lección 6.2 · HAVING',
      moduleSubtitle: 'Agrupación',
      completedTitle: 'Lección 6.2 completada',
      defaultQuery: '-- Escribí tu consulta con HAVING acá\n',
      stepShortLabels: [
        'Qué hace',
        'SUM y AVG',
        'WHERE vs HAVING',
        'Sin GROUP BY',
        'Múltiples filtros',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_6_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_6_2_completed',
      nextLesson: {
        label: 'Ir a Lección 6.3 · HAVING COUNT',
        to: '/campus/leccion-6-3',
      },
      sections: [
        {
          id: 'que-hace-having',
          number: '01',
          title: '¿Qué hace HAVING?',
          summary: 'Filtra grupos creados por GROUP BY usando agregaciones.',
          paragraphs: [
            'Igual que WHERE filtra filas individuales, HAVING filtra grupos ya armados. Como corre después de GROUP BY, sí podés usar COUNT, SUM, AVG, MIN, MAX y también los alias del SELECT.',
          ],
          examples: [
            {
              label: 'Categorías con más de 2 productos',
              sql: 'SELECT\n  c.nombre AS categoria,\n  COUNT(*) AS total_productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING total_productos > 2\nORDER BY total_productos DESC;',
            },
          ],
        },
        {
          id: 'having-sum-avg',
          number: '02',
          title: 'HAVING con SUM y AVG',
          summary: 'Encontrá clientes de alto gasto o categorías de ticket alto.',
          paragraphs: [
            'Al usar SUM o AVG dentro de HAVING respondés preguntas clave de negocio: qué clientes gastaron más de 500 o qué categorías tienen un precio promedio mayor a 100.',
          ],
          examples: [
            {
              label: 'Clientes con gasto total mayor a 500',
              sql: 'SELECT\n  cl.nombre,\n  cl.apellidos,\n  COUNT(p.id) AS pedidos,\n  ROUND(SUM(p.total), 2) AS gasto_total\nFROM clientes cl\nJOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY cl.id, cl.nombre, cl.apellidos\nHAVING gasto_total > 500\nORDER BY gasto_total DESC;',
            },
            {
              label: 'Categorías con precio medio mayor a 100',
              sql: 'SELECT\n  c.nombre AS categoria,\n  ROUND(AVG(p.precio), 2) AS precio_medio,\n  COUNT(*) AS productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING precio_medio > 100\nORDER BY precio_medio DESC;',
            },
          ],
        },
        {
          id: 'where-vs-having',
          number: '03',
          title: 'WHERE vs HAVING',
          summary: 'WHERE filtra filas antes de agrupar; HAVING filtra grupos después.',
          paragraphs: [
            'Podés usar ambos en la misma consulta: primero WHERE descarta las filas que no sirven (ej. pedidos cancelados), luego GROUP BY agrupa, y por último HAVING descarta los grupos chicos.',
            'Si intentás usar COUNT(*) dentro de WHERE, MySQL devuelve ERROR 1111 (Invalid use of group function).',
          ],
          callout: {
            title: 'Error frecuente: ERROR 1111',
            text: 'Nunca escribas WHERE COUNT(*) > 2. Mové esa condición a HAVING.',
            tone: 'warning',
          },
          examples: [
            {
              label: 'WHERE y HAVING trabajando juntos',
              sql: "SELECT\n  estado,\n  COUNT(*) AS total,\n  ROUND(AVG(total), 2) AS media\nFROM pedidos\nWHERE estado != 'cancelado'\nGROUP BY estado\nHAVING total >= 2\nORDER BY total DESC;",
            },
            {
              label: 'Consulta incorrecta (ERROR 1111)',
              sql: 'SELECT estado, COUNT(*) AS total\nFROM pedidos\nWHERE COUNT(*) > 2\nGROUP BY estado;',
            },
          ],
        },
        {
          id: 'having-sin-group-by',
          number: '04',
          title: 'HAVING sin GROUP BY',
          summary: 'Toda la tabla se evalúa como un único grupo.',
          paragraphs: [
            'Aunque no es habitual, MySQL permite usar HAVING sin GROUP BY: trata toda la tabla como un solo grupo y muestra la fila resumen solo si cumple la condición.',
          ],
          examples: [
            {
              label: 'Resumen condicional de toda la tabla',
              sql: 'SELECT\n  COUNT(*) AS total_productos,\n  ROUND(AVG(precio), 2) AS precio_medio\nFROM productos\nHAVING total_productos > 5;',
            },
          ],
        },
        {
          id: 'having-multiples-orden',
          number: '05',
          title: 'Múltiples condiciones y orden completo',
          summary: 'Combiná filtros de grupo con AND y OR.',
          paragraphs: [
            'Orden completo de procesamiento en MySQL: 1) FROM / JOIN → 2) WHERE → 3) GROUP BY → 4) HAVING → 5) SELECT → 6) ORDER BY → 7) LIMIT.',
            'Tip: MySQL permite usar alias de SELECT dentro de HAVING como extensión práctica.',
          ],
          examples: [
            {
              label: 'Categorías con >= 3 productos y precio medio < 100',
              sql: 'SELECT\n  c.nombre AS categoria,\n  COUNT(*) AS total,\n  ROUND(AVG(p.precio), 2) AS precio_medio,\n  SUM(p.stock) AS stock\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING total >= 3\n   AND precio_medio < 100\nORDER BY stock DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'having-reto-1',
          number: 1,
          title: 'Reto 1: Categorías con más de 2 productos',
          description:
            'Uní productos p y categorias c, agrupá por c.nombre y mostrá categoria y total_productos solo para las categorías con más de 2 productos, ordenado por total_productos DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá HAVING total_productos > 2 (o COUNT(*) > 2) después del GROUP BY.',
          structureSkeleton:
            'SELECT c.nombre AS categoria, COUNT(*) AS total_productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY ___\nHAVING ___\nORDER BY total_productos DESC;',
          solutionSql:
            'SELECT c.nombre AS categoria, COUNT(*) AS total_productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING total_productos > 2\nORDER BY total_productos DESC;',
          validate: validateHavingReto1,
        },
        {
          id: 'having-reto-2',
          number: 2,
          title: 'Reto 2: Clientes que gastaron más de 500',
          description:
            'Uní clientes cl y pedidos p para mostrar nombre, apellidos, pedidos (COUNT(p.id)) y gasto_total (ROUND(SUM(p.total), 2)) solo de quienes superen 500, ordenado por gasto_total DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Agrupá por cl.id, cl.nombre, cl.apellidos y filtrá los grupos con HAVING gasto_total > 500.',
          structureSkeleton:
            'SELECT cl.nombre, cl.apellidos, COUNT(p.id) AS pedidos, ROUND(SUM(p.total), 2) AS gasto_total\nFROM clientes cl\nJOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY ___, ___, ___\nHAVING ___\nORDER BY gasto_total DESC;',
          solutionSql:
            'SELECT cl.nombre, cl.apellidos, COUNT(p.id) AS pedidos, ROUND(SUM(p.total), 2) AS gasto_total\nFROM clientes cl\nJOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY cl.id, cl.nombre, cl.apellidos\nHAVING gasto_total > 500\nORDER BY gasto_total DESC;',
          validate: validateHavingReto2,
        },
        {
          id: 'having-reto-3',
          number: 3,
          title: 'Reto 3: WHERE + HAVING en pedidos',
          description:
            "Desde pedidos, excluí estado 'cancelado' con WHERE, agrupá por estado, mostrá estado, total (COUNT(*)) y media (ROUND(AVG(total), 2)) solo para grupos con total >= 2, ordenado por total DESC.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "WHERE estado != 'cancelado' va antes de GROUP BY estado; HAVING total >= 2 va después.",
          structureSkeleton:
            "SELECT estado, COUNT(*) AS total, ROUND(AVG(total), 2) AS media\nFROM pedidos\nWHERE ___\nGROUP BY ___\nHAVING ___\nORDER BY total DESC;",
          solutionSql:
            "SELECT estado, COUNT(*) AS total, ROUND(AVG(total), 2) AS media\nFROM pedidos\nWHERE estado != 'cancelado'\nGROUP BY estado\nHAVING total >= 2\nORDER BY total DESC;",
          validate: validateHavingReto3,
        },
      ],
    },
  },
  {
    key: 'having-count',
    path: '/campus/leccion-6-3',
    aliasPath: '/leccion-6-3',
    code: '6.3',
    title: 'Lección 6.3 · HAVING COUNT',
    subtitle: 'Duplicados, únicos y rangos',
    headerBadge: 'Agrupación · Lección 6.3',
    config: {
      lessonHeaderLabel: 'Lección 6.3 · HAVING COUNT',
      moduleSubtitle: 'Agrupación',
      completedTitle: 'Lección 6.3 completada',
      defaultQuery: '-- Escribí tu consulta con HAVING COUNT acá\n',
      stepShortLabels: [
        'Duplicados',
        'Valores únicos',
        'LEFT JOIN + COUNT',
        'COUNT DISTINCT',
        'Comparaciones',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_6_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_6_3_completed',
      nextLesson: {
        label: 'Ir a Lección 6.4 · ROLLUP',
        to: '/campus/leccion-6-4',
      },
      sections: [
        {
          id: 'encontrar-duplicados',
          number: '01',
          title: 'Encontrar duplicados con HAVING COUNT',
          summary: 'Uno de los patrones más usados en limpieza y auditoría de datos.',
          paragraphs: [
            'Agrupar por una columna y filtrar HAVING COUNT(*) > 1 te muestra al instante qué valores están repetidos (ideal antes de agregar una restricción UNIQUE).',
          ],
          examples: [
            {
              label: 'Ciudades con más de un cliente',
              sql: 'SELECT ciudad, COUNT(*) AS total_clientes\nFROM clientes\nGROUP BY ciudad\nHAVING total_clientes > 1\nORDER BY total_clientes DESC;',
            },
          ],
        },
        {
          id: 'valores-unicos-exactos',
          number: '02',
          title: 'Valores que aparecen exactamente una vez',
          summary: 'Cambiá > 1 por = 1 para detectar registros sin repetición.',
          paragraphs: [
            'El patrón inverso (HAVING COUNT(*) = 1) te sirve para detectar valores únicos o categorías con un único artículo en catálogo.',
          ],
          examples: [
            {
              label: 'Categorías con exactamente 1 producto',
              sql: 'SELECT c.nombre AS categoria, COUNT(*) AS total_productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING total_productos = 1;',
            },
          ],
        },
        {
          id: 'left-join-count',
          number: '03',
          title: 'Contar incluidos los que tienen 0 (LEFT JOIN)',
          summary: 'Usá COUNT(p.id), nunca COUNT(*), con LEFT JOIN.',
          paragraphs: [
            'Si hacés LEFT JOIN entre empleados y pedidos, un empleado sin pedidos en diciembre igual aparece en la fila con p.id = NULL. COUNT(p.id) devuelve 0 para él (mientras COUNT(*) devolvería 1 por error).',
          ],
          callout: {
            title: 'Detalle clave con LEFT JOIN',
            text: 'Siempre que quieras ver los grupos con 0 coincidencias, contá la clave de la tabla derecha: COUNT(p.id).',
            tone: 'info',
          },
          examples: [
            {
              label: 'Empleados con menos de 2 pedidos en diciembre',
              sql: "SELECT\n  e.nombre,\n  e.puesto,\n  COUNT(p.id) AS pedidos_gestionados\nFROM empleados e\nLEFT JOIN pedidos p ON e.id = p.empleado_id\n  AND p.fecha_pedido >= '2025-12-01'\nGROUP BY e.id, e.nombre, e.puesto\nHAVING pedidos_gestionados < 2\nORDER BY pedidos_gestionados;",
            },
          ],
        },
        {
          id: 'having-count-distinct',
          number: '04',
          title: 'HAVING COUNT(DISTINCT ...)',
          summary: 'Contá valores únicos dentro de cada grupo.',
          paragraphs: [
            'Si un mismo cliente compró varias veces con el mismo vendedor, COUNT(p.cliente_id) lo cuenta repetido. COUNT(DISTINCT p.cliente_id) cuenta clientes diferentes.',
          ],
          examples: [
            {
              label: 'Vendedores por clientes únicos atendidos',
              sql: 'SELECT\n  e.nombre AS empleado,\n  COUNT(DISTINCT p.cliente_id) AS clientes_atendidos\nFROM pedidos p\nJOIN empleados e ON p.empleado_id = e.id\nGROUP BY e.id, e.nombre\nHAVING clientes_atendidos >= 2\nORDER BY clientes_atendidos DESC;',
            },
          ],
        },
        {
          id: 'having-comparacion-agregaciones',
          number: '05',
          title: 'Comparaciones entre agregaciones (MAX - MIN)',
          summary: 'HAVING también acepta fórmulas calculadas sobre funciones de grupo.',
          paragraphs: [
            'Podés medir la dispersión de precios dentro de cada categoría restando MIN(p.precio) a MAX(p.precio) y quedarte solo con las que superan un umbral.',
          ],
          examples: [
            {
              label: 'Categorías con rango de precios > 100',
              sql: 'SELECT\n  c.nombre AS categoria,\n  MIN(p.precio) AS precio_min,\n  MAX(p.precio) AS precio_max,\n  ROUND(MAX(p.precio) - MIN(p.precio), 2) AS rango_precios\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING rango_precios > 100\nORDER BY rango_precios DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'having-count-reto-1',
          number: 1,
          title: 'Reto 1: Ciudades duplicadas',
          description:
            'Mostrá ciudad y total_clientes (COUNT(*)) de la tabla clientes únicamente para las ciudades con más de 1 cliente.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Agrupá por ciudad y filtrá con HAVING total_clientes > 1.',
          structureSkeleton:
            'SELECT ciudad, COUNT(*) AS total_clientes\nFROM ___\nGROUP BY ___\nHAVING ___\nORDER BY total_clientes DESC;',
          solutionSql:
            'SELECT ciudad, COUNT(*) AS total_clientes\nFROM clientes\nGROUP BY ciudad\nHAVING total_clientes > 1\nORDER BY total_clientes DESC;',
          validate: validateHavingCountReto1,
        },
        {
          id: 'having-count-reto-2',
          number: 2,
          title: 'Reto 2: Empleados con >= 3 clientes únicos',
          description:
            'Uní pedidos p y empleados e para mostrar empleado (e.nombre) y clientes_atendidos (COUNT(DISTINCT p.cliente_id)) solo para empleados con 3 o más clientes diferentes, ordenado por clientes_atendidos DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá COUNT(DISTINCT p.cliente_id) y HAVING clientes_atendidos >= 3.',
          structureSkeleton:
            'SELECT e.nombre AS empleado, COUNT(DISTINCT p.cliente_id) AS clientes_atendidos\nFROM pedidos p\nJOIN empleados e ON p.empleado_id = e.id\nGROUP BY e.id, e.nombre\nHAVING ___\nORDER BY clientes_atendidos DESC;',
          solutionSql:
            'SELECT e.nombre AS empleado, COUNT(DISTINCT p.cliente_id) AS clientes_atendidos\nFROM pedidos p\nJOIN empleados e ON p.empleado_id = e.id\nGROUP BY e.id, e.nombre\nHAVING clientes_atendidos >= 3\nORDER BY clientes_atendidos DESC;',
          validate: validateHavingCountReto2,
        },
        {
          id: 'having-count-reto-3',
          number: 3,
          title: 'Reto 3: Rango de precios por categoría',
          description:
            'Uní productos p y categorias c para mostrar categoria (c.nombre), precio_min (MIN(p.precio)), precio_max (MAX(p.precio)) y rango_precios (ROUND(MAX(p.precio) - MIN(p.precio), 2)) solo cuando rango_precios > 100, ordenado por rango_precios DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Calculá MIN y MAX de p.precio, restalos en rango_precios y filtrá con HAVING rango_precios > 100.',
          structureSkeleton:
            'SELECT\n  c.nombre AS categoria,\n  MIN(p.precio) AS precio_min,\n  MAX(p.precio) AS precio_max,\n  ROUND(MAX(p.precio) - MIN(p.precio), 2) AS rango_precios\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY ___\nHAVING ___\nORDER BY rango_precios DESC;',
          solutionSql:
            'SELECT c.nombre AS categoria, MIN(p.precio) AS precio_min, MAX(p.precio) AS precio_max, ROUND(MAX(p.precio) - MIN(p.precio), 2) AS rango_precios\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING rango_precios > 100\nORDER BY rango_precios DESC;',
          validate: validateHavingCountReto3,
        },
      ],
    },
  },
  {
    key: 'rollup',
    path: '/campus/leccion-6-4',
    aliasPath: '/leccion-6-4',
    code: '6.4',
    title: 'Lección 6.4 · ROLLUP',
    subtitle: 'Subtotales y total general automáticos',
    headerBadge: 'Agrupación · Lección 6.4',
    config: {
      lessonHeaderLabel: 'Lección 6.4 · ROLLUP',
      moduleSubtitle: 'Agrupación',
      completedTitle: 'Lección 6.4 completada',
      defaultQuery: '-- Escribí tu consulta con WITH ROLLUP acá\n',
      stepShortLabels: [
        'Qué hace',
        'IFNULL',
        'Varios niveles',
        'GROUPING()',
        'ORDER BY y cierre',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_6_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_6_4_completed',
      nextLesson: {
        label: 'Ir a JOINS: 7.1 · INNER JOIN',
        to: '/campus/leccion-7-1',
      },
      sections: [
        {
          id: 'rollup-basico',
          number: '01',
          title: 'ROLLUP básico',
          summary: 'Genera automáticamente una fila de total general al final.',
          paragraphs: [
            'WITH ROLLUP se agrega al final de GROUP BY. MySQL devuelve todos los grupos normales y suma filas adicionales de subtotal y un total general donde la columna agrupada aparece como NULL.',
          ],
          examples: [
            {
              label: 'Pedidos e ingresos con total general',
              sql: 'SELECT\n  estado,\n  COUNT(*) AS total_pedidos,\n  ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP;',
            },
          ],
        },
        {
          id: 'rollup-ifnull',
          number: '02',
          title: 'Mejorar la presentación con IFNULL',
          summary: 'Reemplazá el NULL del total por una etiqueta clara como TOTAL.',
          paragraphs: [
            'IFNULL o COALESCE convierten el NULL generado por ROLLUP en un texto fácil de leer en informes ejecutivos.',
          ],
          examples: [
            {
              label: 'Mostrar "TOTAL" en lugar de NULL',
              sql: "SELECT\n  IFNULL(estado, 'TOTAL') AS estado,\n  COUNT(*) AS total_pedidos,\n  ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP;",
            },
          ],
        },
        {
          id: 'rollup-multiples-columnas',
          number: '03',
          title: 'ROLLUP con múltiples columnas',
          summary: 'Subtotales jerárquicos de derecha a izquierda.',
          paragraphs: [
            'Si agrupás por estado y empleado_id WITH ROLLUP, MySQL genera primero el detalle, luego un subtotal por cada estado (empleado_id = NULL) y al final el total general (ambos en NULL).',
            'Usamos CAST(empleado_id AS CHAR) para mezclar el número con el texto "> Subtotal".',
          ],
          examples: [
            {
              label: 'Informe de 3 niveles con subtotales',
              sql: "SELECT\n  IFNULL(estado, '>> TOTAL') AS estado,\n  IFNULL(CAST(empleado_id AS CHAR), '> Subtotal') AS empleado,\n  COUNT(*) AS pedidos,\n  ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado, empleado_id WITH ROLLUP;",
            },
          ],
        },
        {
          id: 'funcion-grouping',
          number: '04',
          title: 'La función GROUPING()',
          summary: 'Distingue un NULL real de un NULL generado por ROLLUP.',
          paragraphs: [
            'Si una columna tiene valores NULL legítimos, IFNULL también los convertiría en "TOTAL". GROUPING(col) resuelve eso devolviendo 1 solo en las filas de subtotal/total generadas por ROLLUP y 0 en las filas normales.',
          ],
          examples: [
            {
              label: 'IF(GROUPING(estado), ...)',
              sql: "SELECT\n  IF(GROUPING(estado), 'TOTAL', estado) AS estado,\n  COUNT(*) AS pedidos,\n  ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP;",
            },
          ],
        },
        {
          id: 'rollup-order-by',
          number: '05',
          title: 'ROLLUP con ORDER BY (y cierre de Agrupación)',
          summary: 'Mantené el total siempre al final usando ORDER BY GROUPING().',
          paragraphs: [
            'Un ORDER BY común puede mover la fila de total al principio o al medio. Al poner GROUPING(estado) primero en ORDER BY, los grupos normales (0) se ordenan arriba y el total (1) queda siempre último.',
            'Además, WITH ROLLUP reemplaza consultas largas con UNION ALL y recorre la tabla una sola vez. ¡Con esto completaste la sección de Agrupación!',
          ],
          callout: {
            title: 'Sección Agrupación completada',
            text: 'Ya dominás GROUP BY, funciones de agregación, HAVING, HAVING COUNT y subtotales jerárquicos con WITH ROLLUP y GROUPING().',
            tone: 'emerald',
          },
          examples: [
            {
              label: 'Ordenar grupos dejando TOTAL al final',
              sql: "SELECT\n  IF(GROUPING(estado), 'TOTAL', estado) AS estado,\n  COUNT(*) AS pedidos,\n  ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP\nORDER BY GROUPING(estado), estado;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'rollup-reto-1',
          number: 1,
          title: 'Reto 1: Total general con WITH ROLLUP',
          description:
            'Mostrá estado, total_pedidos (COUNT(*)) e ingresos (ROUND(SUM(total), 2)) desde pedidos agregando WITH ROLLUP al GROUP BY.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Escribí GROUP BY estado WITH ROLLUP al final de la consulta.',
          structureSkeleton:
            'SELECT estado, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos\nFROM ___\nGROUP BY ___ WITH ROLLUP;',
          solutionSql:
            'SELECT estado, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP;',
          validate: validateRollupReto1,
        },
        {
          id: 'rollup-reto-2',
          number: 2,
          title: 'Reto 2: Etiquetar el total con IFNULL',
          description:
            "Repetí el informe mostrando 'TOTAL' en lugar de NULL usando IFNULL(estado, 'TOTAL') AS estado (o COALESCE), junto con total_pedidos e ingresos.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "Envolvé estado en IFNULL(estado, 'TOTAL') AS estado y mantené GROUP BY estado WITH ROLLUP.",
          structureSkeleton:
            "SELECT IFNULL(estado, 'TOTAL') AS estado, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos\nFROM ___\nGROUP BY ___ WITH ROLLUP;",
          solutionSql:
            "SELECT IFNULL(estado, 'TOTAL') AS estado, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP;",
          validate: validateRollupReto2,
        },
        {
          id: 'rollup-reto-3',
          number: 3,
          title: 'Reto 3: GROUPING() y ORDER BY',
          description:
            "Mostrá estado (IF(GROUPING(estado), 'TOTAL', estado)), pedidos (COUNT(*)) e ingresos (ROUND(SUM(total), 2)) desde pedidos usando WITH ROLLUP y ORDER BY GROUPING(estado), estado.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá IF(GROUPING(estado), \'TOTAL\', estado) AS estado y ordená con ORDER BY GROUPING(estado), estado.',
          structureSkeleton:
            "SELECT IF(GROUPING(estado), 'TOTAL', estado) AS estado, COUNT(*) AS pedidos, ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP\nORDER BY ___, estado;",
          solutionSql:
            "SELECT IF(GROUPING(estado), 'TOTAL', estado) AS estado, COUNT(*) AS pedidos, ROUND(SUM(total), 2) AS ingresos\nFROM pedidos\nGROUP BY estado WITH ROLLUP\nORDER BY GROUPING(estado), estado;",
          validate: validateRollupReto3,
        },
      ],
    },
  },
];

export function getGroupingLesson(key: GroupingLessonKey): GroupingLessonMeta {
  const found = GROUPING_LESSONS.find((l) => l.key === key);
  if (!found) {
    throw new Error(`Grouping lesson not found: ${key}`);
  }
  return found;
}
