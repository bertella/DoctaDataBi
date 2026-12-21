import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateInnerJoinReto1,
  validateInnerJoinReto2,
  validateInnerJoinReto3,
  validateLeftJoinReto1,
  validateLeftJoinReto2,
  validateLeftJoinReto3,
  validateRightJoinReto1,
  validateRightJoinReto2,
  validateRightJoinReto3,
  validateUnionReto1,
  validateUnionReto2,
  validateUnionReto3,
} from './joinsValidators';

export type JoinsLessonKey = 'inner-join' | 'left-join' | 'right-join' | 'union';

export interface JoinsLessonMeta {
  key: JoinsLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const JOINS_LESSONS: JoinsLessonMeta[] = [
  {
    key: 'inner-join',
    path: '/campus/leccion-7-1',
    aliasPath: '/leccion-7-1',
    code: '7.1',
    title: 'Lección 7.1 · INNER JOIN',
    subtitle: 'Combinar filas que coinciden en ambas tablas',
    headerBadge: 'JOINS · Lección 7.1',
    config: {
      lessonHeaderLabel: 'Lección 7.1 · INNER JOIN',
      moduleSubtitle: 'JOINS',
      completedTitle: 'Lección 7.1 completada',
      defaultQuery: '-- Escribí tu consulta con INNER JOIN acá\n',
      stepShortLabels: [
        'Cómo funciona',
        '2 tablas + WHERE',
        '3 tablas',
        'Con GROUP BY',
        'Implícito vs explícito',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_7_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_7_1_completed',
      nextLesson: {
        label: 'Ir a Lección 7.2 · LEFT JOIN',
        to: '/campus/leccion-7-2',
      },
      sections: [
        {
          id: 'como-funciona-inner-join',
          number: '01',
          title: '¿Cómo funciona INNER JOIN?',
          summary: 'Devuelve únicamente las filas que tienen coincidencia en ambas tablas.',
          paragraphs: [
            'En una base relacional los datos viven separados en tablas conectadas por claves foráneas. INNER JOIN (o simplemente JOIN) los combina usando una condición en ON.',
            'Si una fila de la tabla izquierda no encuentra pareja en la derecha (o viceversa), se descarta del resultado.',
          ],
          examples: [
            {
              label: 'Sintaxis general',
              sql: 'SELECT columnas\nFROM tabla1\nINNER JOIN tabla2 ON tabla1.columna = tabla2.columna;',
            },
            {
              label: 'Productos con su categoría',
              sql: 'SELECT\n  p.nombre AS producto,\n  p.precio,\n  c.nombre AS categoria\nFROM productos p\nINNER JOIN categorias c ON p.categoria_id = c.id\nORDER BY c.nombre, p.nombre\nLIMIT 10;',
            },
          ],
        },
        {
          id: 'inner-join-where',
          number: '02',
          title: 'INNER JOIN con filtro WHERE',
          summary: 'Primero MySQL une las tablas y después filtra con WHERE.',
          paragraphs: [
            'Usás JOIN para acceder a los datos de otra tabla (por ejemplo, c.nombre) y WHERE para filtrar según esos valores. Las 5 categorías raíz (Electrónica, Ropa, Hogar, Deportes, Libros) no aparecen porque ningún producto las apunta directamente.',
          ],
          examples: [
            {
              label: 'Solo productos de Smartphones',
              sql: "SELECT\n  p.nombre AS producto,\n  p.precio,\n  p.stock\nFROM productos p\nINNER JOIN categorias c ON p.categoria_id = c.id\nWHERE c.nombre = 'Smartphones'\nORDER BY p.precio DESC;",
            },
          ],
        },
        {
          id: 'inner-join-tres-tablas',
          number: '03',
          title: 'Encadenar 3 o más tablas',
          summary: 'Cada INNER JOIN suma una tabla adicional a la consulta.',
          paragraphs: [
            'Pedidos se relaciona con clientes (quién compró) y con empleados (quién gestionó). Encadenar JOINs te permite ver todo junto en una sola tabla de resultados.',
          ],
          examples: [
            {
              label: 'Pedidos entregados con cliente y vendedor',
              sql: "SELECT\n  p.id AS pedido,\n  cl.nombre AS cliente,\n  e.nombre AS empleado,\n  p.fecha_pedido,\n  p.estado,\n  p.total\nFROM pedidos p\nINNER JOIN clientes cl ON p.cliente_id = cl.id\nINNER JOIN empleados e ON p.empleado_id = e.id\nWHERE p.estado = 'entregado'\nORDER BY p.total DESC;",
            },
          ],
        },
        {
          id: 'inner-join-group-by',
          number: '04',
          title: 'INNER JOIN con GROUP BY',
          summary: 'Calculá métricas reales cruzando tablas.',
          paragraphs: [
            'Agrupar por e.id además de e.nombre y e.puesto evita mezclar a dos empleados si llegaran a compartir nombre.',
          ],
          examples: [
            {
              label: 'Ingresos gestionados por cada empleado',
              sql: 'SELECT\n  e.nombre AS empleado,\n  e.puesto,\n  COUNT(*) AS pedidos,\n  ROUND(SUM(p.total), 2) AS ingresos\nFROM pedidos p\nINNER JOIN empleados e ON p.empleado_id = e.id\nGROUP BY e.id, e.nombre, e.puesto\nORDER BY ingresos DESC;',
            },
          ],
        },
        {
          id: 'join-implicito-vs-explicito',
          number: '05',
          title: 'Sintaxis antigua (implícita) vs JOIN ... ON',
          summary: 'Preferí siempre JOIN ... ON para evitar productos cartesianos.',
          paragraphs: [
            'Antes se listaban las tablas separadas por comas en el FROM y se unían en el WHERE. Hoy se recomienda JOIN ... ON porque separa la unión (ON) de los filtros (WHERE) y hace la consulta mucho más legible.',
            'Si alguna fila no tiene pareja (ej. clientes sin pedidos), INNER JOIN la descarta. Para conservarla vas a usar LEFT JOIN en la próxima lección.',
          ],
          examples: [
            {
              label: 'Sintaxis antigua (JOIN implícito)',
              sql: 'SELECT p.nombre, c.nombre AS categoria\nFROM productos p, categorias c\nWHERE p.categoria_id = c.id;',
            },
            {
              label: 'Sintaxis moderna recomendada',
              sql: 'SELECT p.nombre, c.nombre AS categoria\nFROM productos p\nINNER JOIN categorias c ON p.categoria_id = c.id;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'inner-join-reto-1',
          number: 1,
          title: 'Reto 1: Productos con su categoría',
          description:
            'Uní productos p con categorias c para mostrar producto (p.nombre), precio y categoria (c.nombre) usando INNER JOIN ... ON.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Uní con ON p.categoria_id = c.id y asigná los alias producto y categoria.',
          structureSkeleton:
            'SELECT p.nombre AS producto, p.precio, c.nombre AS categoria\nFROM productos p\nINNER JOIN categorias c ON ___;',
          solutionSql:
            'SELECT p.nombre AS producto, p.precio, c.nombre AS categoria\nFROM productos p\nINNER JOIN categorias c ON p.categoria_id = c.id;',
          validate: validateInnerJoinReto1,
        },
        {
          id: 'inner-join-reto-2',
          number: 2,
          title: 'Reto 2: Pedidos entregados (3 tablas)',
          description:
            "Uní pedidos p, clientes cl y empleados e para mostrar pedido (p.id), cliente (cl.nombre), empleado (e.nombre) y total de los pedidos con estado 'entregado', ordenado por p.total DESC.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "Encadená dos INNER JOIN ... ON y filtrá con WHERE p.estado = 'entregado'.",
          structureSkeleton:
            "SELECT p.id AS pedido, cl.nombre AS cliente, e.nombre AS empleado, p.total\nFROM pedidos p\nINNER JOIN clientes cl ON ___\nINNER JOIN empleados e ON ___\nWHERE ___\nORDER BY p.total DESC;",
          solutionSql:
            "SELECT p.id AS pedido, cl.nombre AS cliente, e.nombre AS empleado, p.total\nFROM pedidos p\nINNER JOIN clientes cl ON p.cliente_id = cl.id\nINNER JOIN empleados e ON p.empleado_id = e.id\nWHERE p.estado = 'entregado'\nORDER BY p.total DESC;",
          validate: validateInnerJoinReto2,
        },
        {
          id: 'inner-join-reto-3',
          number: 3,
          title: 'Reto 3: Ingresos por empleado',
          description:
            'Uní pedidos p y empleados e para mostrar empleado (e.nombre), puesto (e.puesto), pedidos (COUNT(*)) e ingresos (ROUND(SUM(p.total), 2)), agrupando por e.id, e.nombre, e.puesto y ordenando por ingresos DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Combiná INNER JOIN con GROUP BY e.id, e.nombre, e.puesto.',
          structureSkeleton:
            'SELECT e.nombre AS empleado, e.puesto, COUNT(*) AS pedidos, ROUND(SUM(p.total), 2) AS ingresos\nFROM pedidos p\nINNER JOIN empleados e ON ___\nGROUP BY e.id, e.nombre, e.puesto\nORDER BY ingresos DESC;',
          solutionSql:
            'SELECT e.nombre AS empleado, e.puesto, COUNT(*) AS pedidos, ROUND(SUM(p.total), 2) AS ingresos\nFROM pedidos p\nINNER JOIN empleados e ON p.empleado_id = e.id\nGROUP BY e.id, e.nombre, e.puesto\nORDER BY ingresos DESC;',
          validate: validateInnerJoinReto3,
        },
      ],
    },
  },
  {
    key: 'left-join',
    path: '/campus/leccion-7-2',
    aliasPath: '/leccion-7-2',
    code: '7.2',
    title: 'Lección 7.2 · LEFT JOIN',
    subtitle: 'Preservar toda la tabla izquierda (con NULLs)',
    headerBadge: 'JOINS · Lección 7.2',
    config: {
      lessonHeaderLabel: 'Lección 7.2 · LEFT JOIN',
      moduleSubtitle: 'JOINS',
      completedTitle: 'Lección 7.2 completada',
      defaultQuery: '-- Escribí tu consulta con LEFT JOIN acá\n',
      stepShortLabels: [
        'Qué hace',
        'Sin coincidencia',
        'COALESCE',
        'Filtro en ON',
        'LEFT vs INNER',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_7_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_7_2_completed',
      nextLesson: {
        label: 'Ir a Lección 7.3 · RIGHT JOIN',
        to: '/campus/leccion-7-3',
      },
      sections: [
        {
          id: 'que-hace-left-join',
          number: '01',
          title: 'LEFT JOIN básico',
          summary: 'Devuelve todas las filas de la tabla izquierda, tengan o no pareja.',
          paragraphs: [
            'Cuando una fila de la tabla izquierda no coincide con nada en la derecha, igual aparece en el resultado con NULL en las columnas de la tabla derecha.',
            'Atención: para contar pedidos usá COUNT(p.id) y nunca COUNT(*), porque COUNT(*) devolvería 1 para un cliente sin compras.',
          ],
          examples: [
            {
              label: 'Todos los clientes y su cantidad de pedidos',
              sql: 'SELECT\n  cl.nombre,\n  cl.apellidos,\n  COUNT(p.id) AS total_pedidos\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY cl.id, cl.nombre, cl.apellidos\nORDER BY total_pedidos, cl.nombre;',
            },
          ],
        },
        {
          id: 'sin-correspondencia',
          number: '02',
          title: 'Encontrar registros sin correspondencia',
          summary: 'El patrón estrella: LEFT JOIN + WHERE derecha.id IS NULL.',
          paragraphs: [
            'Es la forma más clara de responder preguntas como "¿qué clientes nunca compraron?" o "¿qué categorías no tienen productos directos?".',
          ],
          examples: [
            {
              label: 'Clientes sin ningún pedido',
              sql: 'SELECT cl.nombre, cl.apellidos, cl.email\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\nWHERE p.id IS NULL;',
            },
            {
              label: 'Categorías sin productos directos',
              sql: 'SELECT c.nombre AS categoria, c.descripcion\nFROM categorias c\nLEFT JOIN productos p ON c.id = p.categoria_id\nWHERE p.id IS NULL\nORDER BY c.nombre;',
            },
          ],
        },
        {
          id: 'left-join-coalesce',
          number: '03',
          title: 'LEFT JOIN con agregaciones y COALESCE',
          summary: 'Convertí los NULL de SUM() en 0 para informes prolijos.',
          paragraphs: [
            'Para clientes sin pedidos, SUM(p.total) devuelve NULL. Envolverlo en COALESCE(SUM(p.total), 0) garantiza que se muestre 0.',
          ],
          examples: [
            {
              label: 'Gasto total de cada cliente (0 si no compró)',
              sql: 'SELECT\n  cl.nombre,\n  cl.apellidos,\n  COUNT(p.id) AS total_pedidos,\n  ROUND(COALESCE(SUM(p.total), 0), 2) AS gasto_total\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY cl.id, cl.nombre, cl.apellidos\nORDER BY gasto_total DESC;',
            },
          ],
        },
        {
          id: 'left-join-condicion-on',
          number: '04',
          title: 'La trampa de ON vs WHERE en LEFT JOIN',
          summary: 'Filtrá la tabla derecha dentro del ON si querés conservar los 0.',
          paragraphs: [
            'Si ponés AND p.estado = \'entregado\' en el ON, solo se emparejan pedidos entregados pero los demás clientes siguen apareciendo con 0.',
            'Si lo ponés en el WHERE, MySQL elimina después las filas con NULL y convertís sin querer tu LEFT JOIN en un INNER JOIN.',
          ],
          callout: {
            title: 'Trampa clásica en entrevistas',
            text: 'Con LEFT JOIN, los filtros sobre la tabla derecha van en el ON cuando querés mantener todas las filas de la tabla izquierda.',
            tone: 'warning',
          },
          examples: [
            {
              label: 'Pedidos entregados por cliente (incluye los 0)',
              sql: "SELECT\n  cl.nombre,\n  COUNT(p.id) AS pedidos_entregados\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\n  AND p.estado = 'entregado'\nGROUP BY cl.id, cl.nombre\nORDER BY pedidos_entregados DESC, cl.nombre;",
            },
          ],
        },
        {
          id: 'left-vs-inner',
          number: '05',
          title: 'LEFT JOIN vs INNER JOIN',
          summary: 'INNER descarta las filas sin pareja; LEFT las conserva con NULL.',
          paragraphs: [
            'Elegí INNER JOIN cuando solo te interesan los registros conectados en ambos lados. Elegí LEFT JOIN cuando querés la lista completa de la tabla principal enriquecida con datos opcionales.',
          ],
          examples: [
            {
              label: 'INNER JOIN: solo clientes con pedidos',
              sql: 'SELECT DISTINCT cl.nombre\nFROM clientes cl\nINNER JOIN pedidos p ON cl.id = p.cliente_id;',
            },
            {
              label: 'LEFT JOIN: todos los clientes (con pedido o NULL)',
              sql: 'SELECT cl.nombre, p.id AS pedido_id\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\nORDER BY cl.nombre;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'left-join-reto-1',
          number: 1,
          title: 'Reto 1: Clientes sin pedidos',
          description:
            'Mostrá nombre, apellidos y email de los clientes que nunca hicieron un pedido usando LEFT JOIN + WHERE p.id IS NULL.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Partí de clientes cl LEFT JOIN pedidos p ON cl.id = p.cliente_id.',
          structureSkeleton:
            'SELECT cl.nombre, cl.apellidos, cl.email\nFROM clientes cl\nLEFT JOIN pedidos p ON ___\nWHERE ___;',
          solutionSql:
            'SELECT cl.nombre, cl.apellidos, cl.email\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\nWHERE p.id IS NULL;',
          validate: validateLeftJoinReto1,
        },
        {
          id: 'left-join-reto-2',
          number: 2,
          title: 'Reto 2: Todos los clientes con COALESCE',
          description:
            'Mostrá nombre, total_pedidos (COUNT(p.id)) y gasto_total (ROUND(COALESCE(SUM(p.total), 0), 2)) para TODOS los clientes, ordenado por gasto_total DESC, cl.nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá COUNT(p.id) y COALESCE(SUM(p.total), 0) con GROUP BY cl.id, cl.nombre.',
          structureSkeleton:
            'SELECT cl.nombre, COUNT(___) AS total_pedidos, ROUND(COALESCE(SUM(___), 0), 2) AS gasto_total\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY cl.id, cl.nombre\nORDER BY gasto_total DESC, cl.nombre;',
          solutionSql:
            'SELECT cl.nombre, COUNT(p.id) AS total_pedidos, ROUND(COALESCE(SUM(p.total), 0), 2) AS gasto_total\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY cl.id, cl.nombre\nORDER BY gasto_total DESC, cl.nombre;',
          validate: validateLeftJoinReto2,
        },
        {
          id: 'left-join-reto-3',
          number: 3,
          title: 'Reto 3: Condición dentro del ON',
          description:
            "Mostrá nombre y pedidos_entregados (COUNT(p.id)) de TODOS los clientes poniendo AND p.estado = 'entregado' dentro del ON, ordenado por pedidos_entregados DESC, cl.nombre.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Agregá AND p.estado = 'entregado' en el ON, no en el WHERE.",
          structureSkeleton:
            "SELECT cl.nombre, COUNT(p.id) AS pedidos_entregados\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\n  AND ___\nGROUP BY cl.id, cl.nombre\nORDER BY pedidos_entregados DESC, cl.nombre;",
          solutionSql:
            "SELECT cl.nombre, COUNT(p.id) AS pedidos_entregados\nFROM clientes cl\nLEFT JOIN pedidos p ON cl.id = p.cliente_id\n  AND p.estado = 'entregado'\nGROUP BY cl.id, cl.nombre\nORDER BY pedidos_entregados DESC, cl.nombre;",
          validate: validateLeftJoinReto3,
        },
      ],
    },
  },
  {
    key: 'right-join',
    path: '/campus/leccion-7-3',
    aliasPath: '/leccion-7-3',
    code: '7.3',
    title: 'Lección 7.3 · RIGHT JOIN',
    subtitle: 'El espejo del LEFT JOIN',
    headerBadge: 'JOINS · Lección 7.3',
    config: {
      lessonHeaderLabel: 'Lección 7.3 · RIGHT JOIN',
      moduleSubtitle: 'JOINS',
      completedTitle: 'Lección 7.3 completada',
      defaultQuery: '-- Escribí tu consulta con RIGHT JOIN acá\n',
      stepShortLabels: [
        'Qué hace',
        'Equivalencia',
        'Sin pareja',
        'Encadenado',
        'Por qué LEFT',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_7_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_7_3_completed',
      nextLesson: {
        label: 'Ir a Lección 7.4 · UNION',
        to: '/campus/leccion-7-4',
      },
      sections: [
        {
          id: 'que-hace-right-join',
          number: '01',
          title: 'RIGHT JOIN básico',
          summary: 'Preserva todas las filas de la tabla derecha.',
          paragraphs: [
            'RIGHT JOIN es el espejo exacto de LEFT JOIN: conserva todas las filas de la tabla que va después de RIGHT JOIN y rellena con NULL las columnas de la tabla izquierda cuando no hay coincidencia.',
          ],
          examples: [
            {
              label: 'Todas las categorías con sus productos (si existen)',
              sql: 'SELECT\n  p.nombre AS producto,\n  c.nombre AS categoria\nFROM productos p\nRIGHT JOIN categorias c ON p.categoria_id = c.id\nORDER BY c.nombre, p.nombre;',
            },
          ],
        },
        {
          id: 'equivalencia-left-join',
          number: '02',
          title: 'Equivalencia con LEFT JOIN',
          summary: 'Cualquier RIGHT JOIN se reescribe invirtiendo el orden de las tablas.',
          paragraphs: [
            'Estas dos consultas devuelven exactamente los mismos datos. La única diferencia es qué tabla aparece primero en el FROM.',
          ],
          examples: [
            {
              label: 'Con RIGHT JOIN',
              sql: 'SELECT p.nombre AS producto, c.nombre AS categoria\nFROM productos p\nRIGHT JOIN categorias c ON p.categoria_id = c.id;',
            },
            {
              label: 'Equivalente con LEFT JOIN',
              sql: 'SELECT p.nombre AS producto, c.nombre AS categoria\nFROM categorias c\nLEFT JOIN productos p ON c.id = p.categoria_id;',
            },
          ],
        },
        {
          id: 'right-join-sin-pareja',
          number: '03',
          title: 'Encontrar categorías sin productos',
          summary: 'El mismo patrón WHERE izquierda.id IS NULL.',
          paragraphs: [
            'Filtrar por WHERE p.id IS NULL después de RIGHT JOIN categorias c devuelve las categorías que no tienen productos asignados directamente.',
          ],
          examples: [
            {
              label: 'Categorías sin productos directos',
              sql: 'SELECT c.nombre AS categoria\nFROM productos p\nRIGHT JOIN categorias c ON p.categoria_id = c.id\nWHERE p.id IS NULL\nORDER BY c.nombre;',
            },
          ],
        },
        {
          id: 'right-join-encadenado',
          number: '04',
          title: 'Cuándo puede ser práctico: JOINs encadenados',
          summary: 'Conservar completa la última tabla de una cadena.',
          paragraphs: [
            'Al encadenar INNER JOIN con pedidos y luego RIGHT JOIN con empleados, aparecen todos los empleados aunque no hayan gestionado ningún pedido (directivos, almacén y vendedor junior).',
          ],
          examples: [
            {
              label: 'INNER JOIN + RIGHT JOIN empleados',
              sql: 'SELECT\n  cl.nombre AS cliente,\n  p.id AS pedido,\n  e.nombre AS empleado,\n  e.puesto\nFROM clientes cl\nINNER JOIN pedidos p ON cl.id = p.cliente_id\nRIGHT JOIN empleados e ON p.empleado_id = e.id\nORDER BY e.nombre;',
            },
          ],
        },
        {
          id: 'por-que-se-prefiere-left',
          number: '05',
          title: 'Por qué en la industria se prefiere LEFT JOIN',
          summary: 'Leer de izquierda a derecha es más claro y consistente.',
          paragraphs: [
            'La mayoría de las guías de estilo SQL recomiendan poner la tabla principal en el FROM y siempre agregar tablas secundarias con LEFT JOIN. Así evitás mezclar direcciones en consultas largas.',
            'En la próxima lección vamos a combinar filas verticalmente (de distintas consultas) usando UNION y UNION ALL.',
          ],
          callout: {
            title: 'Buena práctica de equipo',
            text: 'Conviene conocer RIGHT JOIN para leer código existente, pero al escribir consultas nuevas casi siempre preferí LEFT JOIN.',
            tone: 'info',
          },
          examples: [],
        },
      ],
      challenges: [
        {
          id: 'right-join-reto-1',
          number: 1,
          title: 'Reto 1: Productos RIGHT JOIN categorias',
          description:
            'Partiendo de productos p, hacé RIGHT JOIN categorias c para mostrar producto (p.nombre) y categoria (c.nombre), ordenado por c.nombre, p.nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá FROM productos p RIGHT JOIN categorias c ON p.categoria_id = c.id.',
          structureSkeleton:
            'SELECT p.nombre AS producto, c.nombre AS categoria\nFROM productos p\nRIGHT JOIN categorias c ON ___\nORDER BY c.nombre, p.nombre;',
          solutionSql:
            'SELECT p.nombre AS producto, c.nombre AS categoria\nFROM productos p\nRIGHT JOIN categorias c ON p.categoria_id = c.id\nORDER BY c.nombre, p.nombre;',
          validate: validateRightJoinReto1,
        },
        {
          id: 'right-join-reto-2',
          number: 2,
          title: 'Reto 2: Categorías sin productos',
          description:
            'Usando FROM productos p RIGHT JOIN categorias c, mostrá únicamente la columna categoria (c.nombre) de las categorías sin productos directos, ordenado por c.nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Agregá WHERE p.id IS NULL después del RIGHT JOIN.',
          structureSkeleton:
            'SELECT c.nombre AS categoria\nFROM productos p\nRIGHT JOIN categorias c ON p.categoria_id = c.id\nWHERE ___\nORDER BY c.nombre;',
          solutionSql:
            'SELECT c.nombre AS categoria\nFROM productos p\nRIGHT JOIN categorias c ON p.categoria_id = c.id\nWHERE p.id IS NULL\nORDER BY c.nombre;',
          validate: validateRightJoinReto2,
        },
        {
          id: 'right-join-reto-3',
          number: 3,
          title: 'Reto 3: INNER JOIN + RIGHT JOIN empleados',
          description:
            'Partiendo de clientes cl INNER JOIN pedidos p, encadená RIGHT JOIN empleados e para mostrar cliente (cl.nombre), pedido (p.id), empleado (e.nombre) y puesto (e.puesto), ordenado por e.nombre.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Uní cl.id = p.cliente_id y luego RIGHT JOIN empleados e ON p.empleado_id = e.id.',
          structureSkeleton:
            'SELECT cl.nombre AS cliente, p.id AS pedido, e.nombre AS empleado, e.puesto\nFROM clientes cl\nINNER JOIN pedidos p ON ___\nRIGHT JOIN empleados e ON ___\nORDER BY e.nombre;',
          solutionSql:
            'SELECT cl.nombre AS cliente, p.id AS pedido, e.nombre AS empleado, e.puesto\nFROM clientes cl\nINNER JOIN pedidos p ON cl.id = p.cliente_id\nRIGHT JOIN empleados e ON p.empleado_id = e.id\nORDER BY e.nombre;',
          validate: validateRightJoinReto3,
        },
      ],
    },
  },
  {
    key: 'union',
    path: '/campus/leccion-7-4',
    aliasPath: '/leccion-7-4',
    code: '7.4',
    title: 'Lección 7.4 · UNION',
    subtitle: 'Apilar resultados de múltiples SELECT',
    headerBadge: 'JOINS · Lección 7.4',
    config: {
      lessonHeaderLabel: 'Lección 7.4 · UNION',
      moduleSubtitle: 'JOINS',
      completedTitle: 'Lección 7.4 completada',
      defaultQuery: '-- Escribí tu consulta con UNION acá\n',
      stepShortLabels: [
        'UNION básico',
        'ALL vs UNION',
        'Reglas (1222)',
        'ORDER BY/LIMIT',
        'Informes',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_7_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_7_4_completed',
      nextLesson: {
        label: 'Ir a Lección 8.1 · Subconsultas',
        to: '/campus/leccion-8-1',
      },
      sections: [
        {
          id: 'union-basico',
          number: '01',
          title: 'UNION básico',
          summary: 'Combina verticalmente los resultados de dos o más SELECT.',
          paragraphs: [
            'Mientras los JOIN combinan tablas de lado a lado (agregando columnas), UNION apila filas una debajo de otra.',
            'Los nombres de columna del resultado final siempre salen del primer SELECT.',
          ],
          examples: [
            {
              label: 'Directorio de clientes y empleados',
              sql: "SELECT nombre, email, 'cliente' AS tipo\nFROM clientes\nUNION\nSELECT nombre, email, 'empleado'\nFROM empleados\nORDER BY tipo, nombre;",
            },
          ],
        },
        {
          id: 'union-vs-union-all',
          number: '02',
          title: 'UNION vs UNION ALL',
          summary: 'UNION elimina duplicados; UNION ALL los conserva y es más rápido.',
          paragraphs: [
            'Si ambos SELECT pueden devolver una misma fila, UNION se queda solo con una copia. Cuando sabés que no hay repetidos (o querés conservarlos todos), usá UNION ALL para evitar trabajo extra de deduplicación.',
          ],
          examples: [
            {
              label: 'UNION ALL (conserva filas repetidas)',
              sql: "SELECT nombre, precio, 'destacado' AS etiqueta\nFROM productos\nWHERE precio > 1000\nUNION ALL\nSELECT nombre, precio, 'destacado'\nFROM productos\nWHERE stock < 50;",
            },
            {
              label: 'UNION (elimina filas duplicadas)',
              sql: "SELECT nombre, precio, 'destacado' AS etiqueta\nFROM productos\nWHERE precio > 1000\nUNION\nSELECT nombre, precio, 'destacado'\nFROM productos\nWHERE stock < 50;",
            },
          ],
        },
        {
          id: 'reglas-compatibilidad-union',
          number: '03',
          title: 'Reglas de compatibilidad (ERROR 1222)',
          summary: 'Todos los SELECT deben devolver la misma cantidad de columnas.',
          paragraphs: [
            'Si el primer SELECT pide 2 columnas y el segundo pide 1, MySQL lanza ERROR 1222 (different number of columns).',
          ],
          callout: {
            title: 'Error típico: ERROR 1222',
            text: 'Contá las columnas de cada SELECT antes de unirlas: deben coincidir exactamente en cantidad y orden.',
            tone: 'warning',
          },
          examples: [
            {
              label: 'Consulta inválida (ERROR 1222)',
              sql: 'SELECT nombre, precio FROM productos\nUNION\nSELECT nombre FROM categorias;',
            },
          ],
        },
        {
          id: 'union-order-limit',
          number: '04',
          title: 'ORDER BY y LIMIT en UNION',
          summary: 'Aplican al resultado combinado, salvo que uses paréntesis.',
          paragraphs: [
            'Un ORDER BY o LIMIT al final ordena y recorta todo el resultado unido. Si querés limitar cada rama por separado, envolvé cada SELECT entre paréntesis.',
          ],
          examples: [
            {
              label: 'ORDER BY y LIMIT global',
              sql: "SELECT nombre, precio, 'caro' AS rango\nFROM productos\nWHERE precio > 1000\nUNION ALL\nSELECT nombre, precio, 'barato'\nFROM productos\nWHERE precio < 50\nORDER BY precio DESC\nLIMIT 8;",
            },
            {
              label: 'Top 2 caros + Top 2 baratos con paréntesis',
              sql: '(SELECT nombre, precio FROM productos WHERE precio > 1000 ORDER BY precio DESC LIMIT 2)\nUNION ALL\n(SELECT nombre, precio FROM productos WHERE precio < 50 ORDER BY precio ASC LIMIT 2);',
            },
          ],
        },
        {
          id: 'union-informes',
          number: '05',
          title: 'Informes consolidados y cierre de JOINS',
          summary: 'Compará periodos o filtros distintos en una sola tabla.',
          paragraphs: [
            'UNION ALL es ideal para armar resúmenes por trimestre o mezclar registros de la misma tabla con etiquetas diferentes.',
          ],
          callout: {
            title: 'Sección JOINS completada',
            text: 'Ya sabés combinar tablas con INNER JOIN, LEFT JOIN, RIGHT JOIN y apilar resultados con UNION / UNION ALL.',
            tone: 'emerald',
          },
          examples: [
            {
              label: 'Comparativa Q4 2025 vs Q1 2026',
              sql: "SELECT 'Q4 2025' AS periodo, COUNT(*) AS pedidos, ROUND(COALESCE(SUM(total), 0), 2) AS ingresos\nFROM pedidos\nWHERE fecha_pedido BETWEEN '2025-10-01' AND '2025-12-31 23:59:59'\nUNION ALL\nSELECT 'Q1 2026', COUNT(*), ROUND(COALESCE(SUM(total), 0), 2)\nFROM pedidos\nWHERE fecha_pedido BETWEEN '2026-01-01' AND '2026-03-31 23:59:59';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'union-reto-1',
          number: 1,
          title: 'Reto 1: Directorio unificado',
          description:
            "Combiná clientes (con 'cliente' AS tipo) y empleados (con 'empleado') mostrando nombre, email y tipo usando UNION, ordenado por tipo, nombre.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "El primer SELECT define los nombres de columna: SELECT nombre, email, 'cliente' AS tipo.",
          structureSkeleton:
            "SELECT nombre, email, '___' AS tipo\nFROM clientes\n___\nSELECT nombre, email, '___'\nFROM empleados\nORDER BY tipo, nombre;",
          solutionSql:
            "SELECT nombre, email, 'cliente' AS tipo\nFROM clientes\nUNION\nSELECT nombre, email, 'empleado'\nFROM empleados\nORDER BY tipo, nombre;",
          validate: validateUnionReto1,
        },
        {
          id: 'union-reto-2',
          number: 2,
          title: 'Reto 2: Productos caros y baratos',
          description:
            "Uní con UNION ALL los productos con precio > 1000 ('caro' AS rango) y los productos con precio < 50 ('barato'), mostrando nombre, precio y rango, ordenado por precio DESC.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá UNION ALL y ORDER BY precio DESC al final.',
          structureSkeleton:
            "SELECT nombre, precio, '___' AS rango\nFROM productos\nWHERE precio > ___\n___\nSELECT nombre, precio, '___'\nFROM productos\nWHERE precio < ___\nORDER BY precio DESC;",
          solutionSql:
            "SELECT nombre, precio, 'caro' AS rango\nFROM productos\nWHERE precio > 1000\nUNION ALL\nSELECT nombre, precio, 'barato'\nFROM productos\nWHERE precio < 50\nORDER BY precio DESC;",
          validate: validateUnionReto2,
        },
        {
          id: 'union-reto-3',
          number: 3,
          title: 'Reto 3: Informe consolidado Q4 vs Q1',
          description:
            "Mostrá periodo, pedidos (COUNT(*)) e ingresos (ROUND(COALESCE(SUM(total), 0), 2)) uniendo con UNION ALL 'Q4 2025' (2025-10-01 a 2025-12-31 23:59:59) y 'Q1 2026' (2026-01-01 a 2026-03-31 23:59:59).",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Usá BETWEEN con las fechas completas y COALESCE(SUM(total), 0) para que Q1 muestre 0 en lugar de NULL.',
          structureSkeleton:
            "SELECT 'Q4 2025' AS periodo, COUNT(*) AS pedidos, ROUND(COALESCE(SUM(total), 0), 2) AS ingresos\nFROM pedidos\nWHERE fecha_pedido BETWEEN '___' AND '___'\n___\nSELECT 'Q1 2026', COUNT(*), ROUND(COALESCE(SUM(total), 0), 2)\nFROM pedidos\nWHERE fecha_pedido BETWEEN '___' AND '___';",
          solutionSql:
            "SELECT 'Q4 2025' AS periodo, COUNT(*) AS pedidos, ROUND(COALESCE(SUM(total), 0), 2) AS ingresos\nFROM pedidos\nWHERE fecha_pedido BETWEEN '2025-10-01' AND '2025-12-31 23:59:59'\nUNION ALL\nSELECT 'Q1 2026', COUNT(*), ROUND(COALESCE(SUM(total), 0), 2)\nFROM pedidos\nWHERE fecha_pedido BETWEEN '2026-01-01' AND '2026-03-31 23:59:59';",
          validate: validateUnionReto3,
        },
      ],
    },
  },
];

export function getJoinsLesson(key: JoinsLessonKey): JoinsLessonMeta {
  const found = JOINS_LESSONS.find((l) => l.key === key);
  if (!found) {
    throw new Error(`JOINS lesson not found: ${key}`);
  }
  return found;
}
