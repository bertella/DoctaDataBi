import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAvgReto1,
  validateAvgReto2,
  validateAvgReto3,
  validateCountReto1,
  validateCountReto2,
  validateCountReto3,
  validateDateDiffReto1,
  validateDateDiffReto2,
  validateDateDiffReto3,
  validateGroupConcatReto1,
  validateGroupConcatReto2,
  validateGroupConcatReto3,
  validateMaxReto1,
  validateMaxReto2,
  validateMaxReto3,
  validateMinReto1,
  validateMinReto2,
  validateMinReto3,
  validateNowCurdateReto1,
  validateNowCurdateReto2,
  validateNowCurdateReto3,
  validateSumReto1,
  validateSumReto2,
  validateSumReto3,
  validateYmdReto1,
  validateYmdReto2,
  validateYmdReto3,
} from './functionsValidators';
import {
  FUNCTIONS_STRING_AND_NUMERIC_LESSONS,
  type FunctionsExtraLessonKey,
} from './functionsExtraLessonsContent';
import { FUNCTIONS_INTRO_LESSON } from './functionsIntroLesson';

export type FunctionsLessonKey =
  | 'intro'
  | 'count'
  | 'sum'
  | 'avg'
  | 'min'
  | 'max'
  | 'group-concat'
  | 'now-curdate'
  | 'date-datediff'
  | 'year-month-day'
  | FunctionsExtraLessonKey;

export type FunctionsCategoryKey =
  | 'agregacion'
  | 'fecha'
  | 'cadena'
  | 'numericas';

export interface FunctionsCategoryMeta {
  key: FunctionsCategoryKey;
  title: string;
  lessonKeys: FunctionsLessonKey[];
}

export const FUNCTIONS_CATEGORIES: FunctionsCategoryMeta[] = [
  {
    key: 'agregacion',
    title: 'Funciones de agregación',
    lessonKeys: ['count', 'sum', 'avg', 'min', 'max', 'group-concat'],
  },
  {
    key: 'fecha',
    title: 'Funciones de fecha y hora',
    lessonKeys: ['now-curdate', 'date-datediff', 'year-month-day'],
  },
  {
    key: 'cadena',
    title: 'Funciones de cadena',
    lessonKeys: [
      'concat',
      'length',
      'char-length',
      'left',
      'right',
      'lower',
      'upper',
      'trim',
    ],
  },
  {
    key: 'numericas',
    title: 'Funciones numéricas',
    lessonKeys: [
      'abs',
      'ceil',
      'floor',
      'round',
      'truncate-fn',
      'mod',
      'rand',
    ],
  },
];

export interface FunctionsLessonMeta {
  key: FunctionsLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const FUNCTIONS_LESSONS: FunctionsLessonMeta[] = [
  FUNCTIONS_INTRO_LESSON,
  {
    key: 'count',
    path: '/campus/leccion-11-1',
    aliasPath: '/leccion-11-1',
    code: '11.1',
    title: 'Lección 11.1 · Intro y COUNT',
    subtitle: 'Tipos de funciones, COUNT(*), COUNT(col), DISTINCT y COUNT IF',
    headerBadge: 'Funciones · Lección 11.1',
    config: {
      lessonHeaderLabel: 'Lección 11.1 · Intro y COUNT',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.1 completada',
      defaultQuery: '-- Probá COUNT(*), COUNT(columna) y COUNT(DISTINCT ...)\n',
      stepShortLabels: [
        'Tipos de funciones',
        'COUNT(*) vs col',
        'COUNT DISTINCT',
        'COUNT IF',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_11_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_1_completed',
      nextLesson: {
        label: 'Ir a Lección 11.2 · SUM y SUM IF',
        to: '/campus/leccion-11-2',
      },
      sections: [
        {
          id: 'tipos-funciones',
          number: '01',
          title: 'Qué es una función y tipos principales',
          summary: 'Ejecutan una operación y devuelven un resultado para transformar o resumir datos.',
          paragraphs: [
            'Escalares: devuelven un único valor por fila (texto, números, fechas). De agregación: resumen varias filas en un solo resultado (COUNT, SUM, AVG, MIN, MAX, GROUP_CONCAT). Analíticas / de ventana: calculan métricas sin colapsar filas. De tabla: devuelven una tabla virtual.',
            'Las integradas vienen incorporadas en MySQL para las tareas cotidianas.',
          ],
          examples: [
            {
              label: 'Sintaxis COUNT',
              sql: 'COUNT(*)\nCOUNT(expresion)\nCOUNT(DISTINCT expresion)',
            },
          ],
        },
        {
          id: 'count-null',
          number: '02',
          title: 'COUNT(*) vs COUNT(columna)',
          summary: 'COUNT(*) cuenta todas las filas; COUNT(col) ignora los NULL.',
          paragraphs: [
            'En clientes hay 9 filas en total, pero 2 no tienen teléfono cargado (NULL).',
          ],
          examples: [
            {
              label: 'Comparar conteos en clientes',
              sql: 'SELECT\n    COUNT(*) AS total_clientes,\n    COUNT(telefono) AS con_telefono,\n    COUNT(*) - COUNT(telefono) AS sin_telefono\nFROM clientes;',
            },
          ],
        },
        {
          id: 'count-distinct',
          number: '03',
          title: 'COUNT(DISTINCT): valores únicos',
          summary: 'Elimina duplicados y NULL antes de contar.',
          paragraphs: [
            'Es clave para saber cuántos clientes distintos compraron o cuántas ciudades únicas existen.',
          ],
          examples: [
            {
              label: 'Clientes únicos en pedidos',
              sql: 'SELECT\n    COUNT(*) AS total_pedidos,\n    COUNT(DISTINCT cliente_id) AS clientes_distintos\nFROM pedidos;',
            },
          ],
        },
        {
          id: 'count-if',
          number: '04',
          title: 'COUNT IF: conteo condicional en columnas',
          summary: 'MySQL no tiene COUNT_IF, pero se logra con COUNT(IF(...)) o SUM(cond).',
          paragraphs: [
            'COUNT(IF(cond, 1, NULL)) cuenta solo cuando la condición es verdadera porque ignora NULL. SUM(cond) aprovecha que TRUE=1 y FALSE=0.',
          ],
          examples: [
            {
              label: 'Desglose de estados de pedidos',
              sql: "SELECT\n    COUNT(*) AS total_pedidos,\n    SUM(estado = 'entregado') AS entregados,\n    SUM(estado = 'pendiente') AS pendientes,\n    COUNT(IF(estado = 'cancelado', 1, NULL)) AS cancelados\nFROM pedidos;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'cnt-reto-1',
          number: 1,
          title: 'Reto 1: Contar clientes y teléfonos no nulos',
          description:
            'Mostrá COUNT(*) AS total_clientes y COUNT(telefono) AS con_telefono desde clientes.',
          starterSql: '-- Escribí tu SELECT con ambos COUNT\n',
          conceptualHint: 'COUNT(telefono) excluye automáticamente los valores NULL.',
          structureSkeleton:
            'SELECT\n    COUNT(___) AS total_clientes,\n    COUNT(___) AS con_telefono\nFROM clientes;',
          solutionSql:
            'SELECT\n    COUNT(*) AS total_clientes,\n    COUNT(telefono) AS con_telefono\nFROM clientes;',
          validate: validateCountReto1,
        },
        {
          id: 'cnt-reto-2',
          number: 2,
          title: 'Reto 2: Ciudades distintas de clientes',
          description:
            'Contá cuántas ciudades únicas existen en la tabla clientes.',
          starterSql: '-- Usá COUNT(DISTINCT ...)\n',
          conceptualHint: 'Colocá DISTINCT antes del nombre de la columna.',
          structureSkeleton:
            'SELECT COUNT(DISTINCT ___) AS ciudades_unicas\nFROM clientes;',
          solutionSql:
            'SELECT COUNT(DISTINCT ciudad) AS ciudades_unicas\nFROM clientes;',
          validate: validateCountReto2,
        },
        {
          id: 'cnt-reto-3',
          number: 3,
          title: 'Reto 3: Conteo condicional de productos premium',
          description:
            'Mostrá el total de productos y cuántos tienen precio > 1000 usando COUNT(IF(...)) o SUM(condición).',
          starterSql: '-- Dos columnas en el mismo SELECT\n',
          conceptualHint: 'Usá COUNT(IF(precio > 1000, 1, NULL)) o SUM(precio > 1000).',
          structureSkeleton:
            'SELECT\n    COUNT(*) AS total,\n    COUNT(IF(___ > 1000, 1, NULL)) AS premium\nFROM productos;',
          solutionSql:
            'SELECT\n    COUNT(*) AS total,\n    COUNT(IF(precio > 1000, 1, NULL)) AS premium\nFROM productos;',
          validate: validateCountReto3,
        },
      ],
    },
  },
  {
    key: 'sum',
    path: '/campus/leccion-11-2',
    aliasPath: '/leccion-11-2',
    code: '11.2',
    title: 'Lección 11.2 · SUM y SUM IF',
    subtitle: 'Totales numéricos, expresiones, COALESCE y sumas condicionales',
    headerBadge: 'Funciones · Lección 11.2',
    config: {
      lessonHeaderLabel: 'Lección 11.2 · SUM y SUM IF',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.2 completada',
      defaultQuery: '-- Calculá totales y sumas condicionales\n',
      stepShortLabels: ['SUM básico', 'SUM IF / CASE', 'COALESCE y HAVING', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_2_completed',
      nextLesson: {
        label: 'Ir a Lección 11.3 · AVG',
        to: '/campus/leccion-11-3',
      },
      sections: [
        {
          id: 'sum-basico',
          number: '01',
          title: 'SUM sobre columnas y expresiones',
          summary: 'Ignora valores NULL y devuelve NULL si no hay datos.',
          paragraphs: [
            'Podés sumar una columna directa como stock o una expresión calculada fila por fila como precio * stock.',
          ],
          examples: [
            {
              label: 'Stock y valor total del inventario',
              sql: 'SELECT\n    SUM(stock) AS stock_total,\n    SUM(precio * stock) AS valor_inventario\nFROM productos;',
            },
          ],
        },
        {
          id: 'sum-if',
          number: '02',
          title: 'SUM IF: sumas condicionales y pivotes',
          summary: 'Segmentá ingresos en columnas dentro de una misma consulta.',
          paragraphs: [
            'SUM(IF(cond, valor, 0)) es más corto en MySQL; SUM(CASE WHEN cond THEN valor ELSE 0 END) es estándar SQL y portable.',
          ],
          examples: [
            {
              label: 'Ingresos por estado de pedido',
              sql: "SELECT\n    SUM(IF(estado = 'entregado', total, 0)) AS entregados,\n    SUM(CASE WHEN estado = 'cancelado' THEN total ELSE 0 END) AS cancelados,\n    SUM(total) AS brutos\nFROM pedidos;",
            },
          ],
        },
        {
          id: 'sum-null-having',
          number: '03',
          title: 'COALESCE y filtrado con HAVING',
          summary: 'Usá COALESCE(SUM(...), 0) cuando el grupo puede quedar vacío.',
          paragraphs: [
            'HAVING permite filtrar grupos según el total acumulado, por ejemplo clientes VIP.',
          ],
          examples: [
            {
              label: 'Clientes que gastaron más de 1000',
              sql: 'SELECT cl.nombre, cl.apellidos, SUM(p.total) AS gasto_total\nFROM clientes cl\nJOIN pedidos p ON cl.id = p.cliente_id\nGROUP BY cl.id, cl.nombre, cl.apellidos\nHAVING SUM(p.total) > 1000\nORDER BY gasto_total DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'sum-reto-1',
          number: 1,
          title: 'Reto 1: Valor total del inventario',
          description:
            'Calculá el valor total del inventario multiplicando precio * stock en productos.',
          starterSql: '-- Usá SUM(precio * stock)\n',
          conceptualHint: 'La expresión va dentro de los paréntesis de SUM().',
          structureSkeleton: 'SELECT SUM(___ * ___) AS valor_inventario\nFROM productos;',
          solutionSql: 'SELECT SUM(precio * stock) AS valor_inventario\nFROM productos;',
          validate: validateSumReto1,
        },
        {
          id: 'sum-reto-2',
          number: 2,
          title: 'Reto 2: Ingresos entregados vs cancelados',
          description:
            "Calculá en columnas separadas los ingresos de pedidos con estado = 'entregado' y 'cancelado' usando SUM con IF o CASE.",
          starterSql: '-- Dos columnas con sumas condicionales\n',
          conceptualHint: "Usá SUM(IF(estado = 'entregado', total, 0)) y lo mismo para 'cancelado'.",
          structureSkeleton:
            "SELECT\n    SUM(IF(estado = '___', total, 0)) AS entregados,\n    SUM(IF(estado = '___', total, 0)) AS cancelados\nFROM pedidos;",
          solutionSql:
            "SELECT\n    SUM(IF(estado = 'entregado', total, 0)) AS entregados,\n    SUM(IF(estado = 'cancelado', total, 0)) AS cancelados\nFROM pedidos;",
          validate: validateSumReto2,
        },
        {
          id: 'sum-reto-3',
          number: 3,
          title: 'Reto 3: Clientes VIP con HAVING SUM',
          description:
            'Mostrá cliente_id y SUM(total) AS gasto_total de los clientes cuya suma supere 1000.',
          starterSql: '-- GROUP BY cliente_id + HAVING SUM(total) > 1000\n',
          conceptualHint: 'Recordá que HAVING filtra después de agrupar.',
          structureSkeleton:
            'SELECT cliente_id, SUM(total) AS gasto_total\nFROM pedidos\nGROUP BY cliente_id\nHAVING ___ > 1000;',
          solutionSql:
            'SELECT cliente_id, SUM(total) AS gasto_total\nFROM pedidos\nGROUP BY cliente_id\nHAVING SUM(total) > 1000;',
          validate: validateSumReto3,
        },
      ],
    },
  },
  {
    key: 'avg',
    path: '/campus/leccion-11-3',
    aliasPath: '/leccion-11-3',
    code: '11.3',
    title: 'Lección 11.3 · AVG',
    subtitle: 'Promedios, redondeo, trampa de los NULL y HAVING AVG',
    headerBadge: 'Funciones · Lección 11.3',
    config: {
      lessonHeaderLabel: 'Lección 11.3 · AVG',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.3 completada',
      defaultQuery: '-- Calculá promedios con ROUND(AVG(...), 2)\n',
      stepShortLabels: ['AVG básico', 'Trampa de NULL', 'HAVING AVG', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_3_completed',
      nextLesson: {
        label: 'Ir a Lección 11.4 · MIN',
        to: '/campus/leccion-11-4',
      },
      sections: [
        {
          id: 'avg-basico',
          number: '01',
          title: 'Promedio aritmético con ROUND',
          summary: 'AVG equivale a SUM(col) / COUNT(col).',
          paragraphs: [
            'En la práctica casi siempre se envuelve con ROUND(..., 2) para evitar demasiados decimales.',
          ],
          examples: [
            {
              label: 'Resumen de precios',
              sql: 'SELECT\n    ROUND(AVG(precio), 2) AS precio_medio,\n    MIN(precio) AS precio_minimo,\n    MAX(precio) AS precio_maximo\nFROM productos;',
            },
          ],
        },
        {
          id: 'avg-null',
          number: '02',
          title: 'Por qué importa que AVG ignore NULL',
          summary: 'Si el NULL debería valer cero, usá AVG(IFNULL(col, 0)).',
          paragraphs: [
            'La diferencia entre ignorar NULL y convertirlos en cero cambia por completo el promedio cuando faltan datos.',
          ],
          examples: [
            {
              label: 'Comparar con y sin IFNULL en empleados',
              sql: 'SELECT\n    ROUND(AVG(supervisor_id), 2) AS ignorando_null,\n    ROUND(AVG(IFNULL(supervisor_id, 0)), 2) AS null_como_cero\nFROM empleados;',
            },
          ],
        },
        {
          id: 'avg-having',
          number: '03',
          title: 'Filtrar grupos por su promedio',
          summary: 'Usá HAVING AVG(...) > valor después de GROUP BY.',
          paragraphs: [
            'También podés calcular promedios ponderados usando SUM(precio * stock) / SUM(stock).',
          ],
          examples: [
            {
              label: 'Categorías con precio medio > 500',
              sql: 'SELECT c.nombre, ROUND(AVG(p.precio), 2) AS precio_medio\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING AVG(p.precio) > 500\nORDER BY precio_medio DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'avg-reto-1',
          number: 1,
          title: 'Reto 1: Precio medio redondeado',
          description:
            'Calculá el precio promedio de todos los productos redondeado a 2 decimales.',
          starterSql: '-- Usá ROUND(AVG(precio), 2)\n',
          conceptualHint: 'SELECT ROUND(AVG(precio), 2) AS precio_medio FROM productos;',
          structureSkeleton: 'SELECT ROUND(AVG(___), ___) AS precio_medio\nFROM productos;',
          solutionSql: 'SELECT ROUND(AVG(precio), 2) AS precio_medio\nFROM productos;',
          validate: validateAvgReto1,
        },
        {
          id: 'avg-reto-2',
          number: 2,
          title: 'Reto 2: Categorías con promedio > 500',
          description:
            'Mostrá el nombre de cada categoría y su precio promedio redondeado solo si AVG(p.precio) > 500.',
          starterSql: '-- Uní productos con categorias y usá HAVING AVG\n',
          conceptualHint: 'Agrupá por c.nombre y filtrá HAVING AVG(p.precio) > 500.',
          structureSkeleton:
            'SELECT c.nombre, ROUND(AVG(p.precio), 2) AS precio_medio\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING ___ > 500;',
          solutionSql:
            'SELECT c.nombre, ROUND(AVG(p.precio), 2) AS precio_medio\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING AVG(p.precio) > 500;',
          validate: validateAvgReto2,
        },
        {
          id: 'avg-reto-3',
          number: 3,
          title: 'Reto 3: AVG ignorando NULL vs con IFNULL',
          description:
            'Compará AVG(supervisor_id) y AVG(IFNULL(supervisor_id, 0)) redondeados a 2 decimales en empleados.',
          starterSql: '-- Dos columnas en empleados\n',
          conceptualHint: 'Usá IFNULL(supervisor_id, 0) dentro del segundo AVG.',
          structureSkeleton:
            'SELECT\n    ROUND(AVG(supervisor_id), 2) AS sin_null,\n    ROUND(AVG(IFNULL(supervisor_id, ___)), 2) AS con_ceros\nFROM empleados;',
          solutionSql:
            'SELECT\n    ROUND(AVG(supervisor_id), 2) AS sin_null,\n    ROUND(AVG(IFNULL(supervisor_id, 0)), 2) AS con_ceros\nFROM empleados;',
          validate: validateAvgReto3,
        },
      ],
    },
  },
  {
    key: 'min',
    path: '/campus/leccion-11-4',
    aliasPath: '/leccion-11-4',
    code: '11.4',
    title: 'Lección 11.4 · MIN',
    subtitle: 'Valores mínimos en números, fechas, texto y fila completa',
    headerBadge: 'Funciones · Lección 11.4',
    config: {
      lessonHeaderLabel: 'Lección 11.4 · MIN',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.4 completada',
      defaultQuery: '-- Encontrá valores mínimos con MIN()\n',
      stepShortLabels: ['MIN y rango', 'Fila completa', 'Texto y grupos', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_4_completed',
      nextLesson: {
        label: 'Ir a Lección 11.5 · MAX',
        to: '/campus/leccion-11-5',
      },
      sections: [
        {
          id: 'min-rango',
          number: '01',
          title: 'MIN en números y fechas',
          summary: 'Funciona con cualquier tipo comparable e ignora NULL.',
          paragraphs: [
            'Restar MAX - MIN da el rango de dispersión de los datos.',
          ],
          examples: [
            {
              label: 'Rango de precios del catálogo',
              sql: 'SELECT\n    MIN(precio) AS minimo,\n    MAX(precio) AS maximo,\n    MAX(precio) - MIN(precio) AS rango\nFROM productos;',
            },
          ],
        },
        {
          id: 'min-fila',
          number: '02',
          title: 'Obtener la fila completa del valor mínimo',
          summary: 'MIN solo devuelve el valor; usá una subconsulta para traer el registro.',
          paragraphs: [
            'WHERE precio = (SELECT MIN(precio) FROM productos) devuelve el producto completo más barato.',
          ],
          examples: [
            {
              label: 'Producto más barato',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio = (SELECT MIN(precio) FROM productos);',
            },
          ],
        },
        {
          id: 'min-texto',
          number: '03',
          title: 'MIN con texto y por grupo',
          summary: 'En cadenas devuelve el primer valor alfabéticamente.',
          paragraphs: [
            'Combinado con GROUP BY devuelve el mínimo de cada categoría.',
          ],
          examples: [
            {
              label: 'Mínimo por categoría y orden alfabético',
              sql: 'SELECT c.nombre AS categoria, MIN(p.precio) AS precio_minimo\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nORDER BY precio_minimo ASC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'min-reto-1',
          number: 1,
          title: 'Reto 1: Mínimo, máximo y rango',
          description:
            'Mostrá MIN(precio), MAX(precio) y MAX(precio) - MIN(precio) AS rango en productos.',
          starterSql: '-- Tres columnas sobre productos\n',
          conceptualHint: 'Restá MIN(precio) de MAX(precio).',
          structureSkeleton:
            'SELECT MIN(precio) AS min_p, MAX(precio) AS max_p, ___ - ___ AS rango\nFROM productos;',
          solutionSql:
            'SELECT MIN(precio) AS min_p, MAX(precio) AS max_p, MAX(precio) - MIN(precio) AS rango\nFROM productos;',
          validate: validateMinReto1,
        },
        {
          id: 'min-reto-2',
          number: 2,
          title: 'Reto 2: Fila completa del más barato',
          description:
            'Usá una subconsulta escalar con MIN(precio) para mostrar nombre y precio del producto más económico.',
          starterSql: '-- WHERE precio = (SELECT MIN(precio) FROM productos)\n',
          conceptualHint: 'La subconsulta devuelve 19.99 y la consulta exterior trae la fila.',
          structureSkeleton:
            'SELECT nombre, precio\nFROM productos\nWHERE precio = (SELECT ___(precio) FROM productos);',
          solutionSql:
            'SELECT nombre, precio\nFROM productos\nWHERE precio = (SELECT MIN(precio) FROM productos);',
          validate: validateMinReto2,
        },
        {
          id: 'min-reto-3',
          number: 3,
          title: 'Reto 3: Precio mínimo por categoría',
          description:
            'Mostrá el nombre de cada categoría y su precio mínimo usando JOIN y GROUP BY.',
          starterSql: '-- Uní productos y categorias\n',
          conceptualHint: 'GROUP BY c.nombre con MIN(p.precio).',
          structureSkeleton:
            'SELECT c.nombre, MIN(p.precio) AS precio_minimo\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY ___;',
          solutionSql:
            'SELECT c.nombre, MIN(p.precio) AS precio_minimo\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre;',
          validate: validateMinReto3,
        },
      ],
    },
  },
  {
    key: 'max',
    path: '/campus/leccion-11-5',
    aliasPath: '/leccion-11-5',
    code: '11.5',
    title: 'Lección 11.5 · MAX',
    subtitle: 'Valores máximos, última actividad, porcentaje vs máximo y HAVING',
    headerBadge: 'Funciones · Lección 11.5',
    config: {
      lessonHeaderLabel: 'Lección 11.5 · MAX',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.5 completada',
      defaultQuery: '-- Encontrá valores máximos con MAX()\n',
      stepShortLabels: ['MAX y fechas', '% del máximo', 'HAVING MAX', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_5_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_5_completed',
      nextLesson: {
        label: 'Ir a Lección 11.6 · GROUP_CONCAT',
        to: '/campus/leccion-11-6',
      },
      sections: [
        {
          id: 'max-fechas',
          number: '01',
          title: 'MAX con fechas y números',
          summary: 'Contraparte de MIN: devuelve el valor más grande o la fecha más reciente.',
          paragraphs: [
            'En pedidos, MAX(fecha_pedido) te indica cuándo ocurrió la última compra registrada.',
          ],
          examples: [
            {
              label: 'Primer y último pedido',
              sql: 'SELECT\n    MIN(fecha_pedido) AS primer_pedido,\n    MAX(fecha_pedido) AS ultimo_pedido\nFROM pedidos;',
            },
          ],
        },
        {
          id: 'max-pct',
          number: '02',
          title: 'Comparar cada fila contra el máximo global',
          summary: 'Dividí por (SELECT MAX(col) FROM tabla) * 100.',
          paragraphs: [
            'Así ves qué porcentaje del valor tope representa cada producto.',
          ],
          examples: [
            {
              label: 'Porcentaje del precio máximo',
              sql: 'SELECT\n    nombre,\n    precio,\n    ROUND(precio / (SELECT MAX(precio) FROM productos) * 100, 1) AS pct_del_maximo\nFROM productos\nORDER BY precio DESC\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'max-having',
          number: '03',
          title: 'Filtrar grupos con HAVING MAX',
          summary: 'Aislá los grupos cuyo tope supera un umbral.',
          paragraphs: [
            'También funciona con cadenas de texto devolviendo el último valor alfabético.',
          ],
          examples: [
            {
              label: 'Categorías con algún producto > 500',
              sql: 'SELECT c.nombre AS categoria, MAX(p.precio) AS precio_maximo\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING MAX(p.precio) > 500\nORDER BY precio_maximo DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'max-reto-1',
          number: 1,
          title: 'Reto 1: Primer y último pedido',
          description:
            'Mostrá MIN(fecha_pedido) AS primer_pedido y MAX(fecha_pedido) AS ultimo_pedido de la tabla pedidos.',
          starterSql: '-- Dos columnas sobre pedidos\n',
          conceptualHint: 'Usá MIN y MAX sobre la columna fecha_pedido.',
          structureSkeleton:
            'SELECT MIN(___) AS primer_pedido, MAX(___) AS ultimo_pedido\nFROM pedidos;',
          solutionSql:
            'SELECT MIN(fecha_pedido) AS primer_pedido, MAX(fecha_pedido) AS ultimo_pedido\nFROM pedidos;',
          validate: validateMaxReto1,
        },
        {
          id: 'max-reto-2',
          number: 2,
          title: 'Reto 2: Top 3 como % del máximo',
          description:
            'Mostrá nombre, precio y ROUND(precio / (SELECT MAX(precio) FROM productos) * 100, 1) AS pct de los 3 productos más caros.',
          starterSql: '-- Ordená DESC y usá LIMIT 3\n',
          conceptualHint: 'Usá una subconsulta escalar con MAX(precio) como denominador.',
          structureSkeleton:
            'SELECT nombre, precio, ROUND(precio / (SELECT ___(precio) FROM productos) * 100, 1) AS pct\nFROM productos\nORDER BY precio DESC\nLIMIT ___;',
          solutionSql:
            'SELECT nombre, precio, ROUND(precio / (SELECT MAX(precio) FROM productos) * 100, 1) AS pct\nFROM productos\nORDER BY precio DESC\nLIMIT 3;',
          validate: validateMaxReto2,
        },
        {
          id: 'max-reto-3',
          number: 3,
          title: 'Reto 3: Categorías con productos > 500',
          description:
            'Listá las categorías y su precio máximo solo si MAX(p.precio) > 500.',
          starterSql: '-- JOIN + GROUP BY + HAVING MAX\n',
          conceptualHint: 'Usá HAVING MAX(p.precio) > 500.',
          structureSkeleton:
            'SELECT c.nombre, MAX(p.precio) AS precio_maximo\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING ___(p.precio) > 500;',
          solutionSql:
            'SELECT c.nombre, MAX(p.precio) AS precio_maximo\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre\nHAVING MAX(p.precio) > 500;',
          validate: validateMaxReto3,
        },
      ],
    },
  },
  {
    key: 'group-concat',
    path: '/campus/leccion-11-6',
    aliasPath: '/leccion-11-6',
    code: '11.6',
    title: 'Lección 11.6 · GROUP_CONCAT',
    subtitle: 'Concatenar filas en una cadena con DISTINCT, ORDER BY y SEPARATOR',
    headerBadge: 'Funciones · Lección 11.6',
    config: {
      lessonHeaderLabel: 'Lección 11.6 · GROUP_CONCAT',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.6 completada',
      defaultQuery: '-- Agrupá textos en una sola celda con GROUP_CONCAT()\n',
      stepShortLabels: ['Básico', 'ORDER BY y SEPARATOR', 'DISTINCT y CONCAT', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_6_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_6_completed',
      nextLesson: {
        label: 'Ir a Lección 11.7 · NOW y CURDATE',
        to: '/campus/leccion-11-7',
      },
      sections: [
        {
          id: 'gc-basico',
          number: '01',
          title: 'Concatenar valores de un grupo',
          summary: 'Por defecto separa con coma (,) e ignora NULL.',
          paragraphs: [
            'GROUP_CONCAT convierte varias filas de un mismo grupo en una única cadena de texto. Ojo con group_concat_max_len (1024 bytes por defecto en MySQL).',
          ],
          examples: [
            {
              label: 'Sintaxis completa',
              sql: "GROUP_CONCAT([DISTINCT] expresion [ORDER BY col [ASC|DESC]] [SEPARATOR 'cadena'])",
            },
            {
              label: 'Productos por categoría',
              sql: 'SELECT c.nombre AS categoria, GROUP_CONCAT(p.nombre) AS productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre;',
            },
          ],
        },
        {
          id: 'gc-orden-sep',
          number: '02',
          title: 'ORDER BY y SEPARATOR personalizados',
          summary: 'Controlá el orden interno y el delimitador.',
          paragraphs: [
            'El ORDER BY dentro de GROUP_CONCAT es independiente del ORDER BY final de la consulta.',
          ],
          examples: [
            {
              label: 'Separados por " | " y ordenados por precio',
              sql: "SELECT\n    c.nombre AS categoria,\n    GROUP_CONCAT(p.nombre ORDER BY p.precio DESC SEPARATOR ' | ') AS productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre;",
            },
          ],
        },
        {
          id: 'gc-distinct',
          number: '03',
          title: 'DISTINCT y expresiones con CONCAT',
          summary: 'Evitá duplicados o armá etiquetas compuestas.',
          paragraphs: [
            'Podés combinar DISTINCT, ORDER BY, SEPARATOR y CONCAT dentro del mismo GROUP_CONCAT.',
          ],
          examples: [
            {
              label: 'Estados distintos por cliente',
              sql: "SELECT\n    cliente_id,\n    GROUP_CONCAT(DISTINCT estado ORDER BY estado SEPARATOR ', ') AS estados\nFROM pedidos\nGROUP BY cliente_id\nORDER BY cliente_id;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'gc-reto-1',
          number: 1,
          title: 'Reto 1: Productos separados por " | "',
          description:
            "Mostrá cada categoría y sus productos concatenados usando SEPARATOR ' | '.",
          starterSql: '-- Usá GROUP_CONCAT(p.nombre SEPARATOR ...)\n',
          conceptualHint: "SEPARATOR ' | ' va justo antes del paréntesis de cierre.",
          structureSkeleton:
            "SELECT c.nombre, GROUP_CONCAT(p.nombre SEPARATOR '___') AS productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre;",
          solutionSql:
            "SELECT c.nombre, GROUP_CONCAT(p.nombre SEPARATOR ' | ') AS productos\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nGROUP BY c.nombre;",
          validate: validateGroupConcatReto1,
        },
        {
          id: 'gc-reto-2',
          number: 2,
          title: 'Reto 2: Smartphones ordenados por precio DESC',
          description:
            "Para la categoría 'Smartphones', concatená los nombres ordenados por p.precio DESC separados por ', '.",
          starterSql: '-- ORDER BY p.precio DESC dentro de GROUP_CONCAT\n',
          conceptualHint: "WHERE c.nombre = 'Smartphones' y GROUP_CONCAT(p.nombre ORDER BY p.precio DESC SEPARATOR ', ').",
          structureSkeleton:
            "SELECT c.nombre, GROUP_CONCAT(p.nombre ORDER BY ___ DESC SEPARATOR ', ') AS lista\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nWHERE c.nombre = 'Smartphones'\nGROUP BY c.nombre;",
          solutionSql:
            "SELECT c.nombre, GROUP_CONCAT(p.nombre ORDER BY p.precio DESC SEPARATOR ', ') AS lista\nFROM productos p\nJOIN categorias c ON p.categoria_id = c.id\nWHERE c.nombre = 'Smartphones'\nGROUP BY c.nombre;",
          validate: validateGroupConcatReto2,
        },
        {
          id: 'gc-reto-3',
          number: 3,
          title: 'Reto 3: Estados únicos por cliente',
          description:
            'Agrupá pedidos por cliente_id y mostrá los estados sin repetir usando GROUP_CONCAT(DISTINCT ...).',
          starterSql: '-- Usá DISTINCT dentro de GROUP_CONCAT\n',
          conceptualHint: "GROUP_CONCAT(DISTINCT estado ORDER BY estado SEPARATOR ', ').",
          structureSkeleton:
            "SELECT cliente_id, GROUP_CONCAT(DISTINCT ___ ORDER BY estado SEPARATOR ', ') AS estados\nFROM pedidos\nGROUP BY cliente_id;",
          solutionSql:
            "SELECT cliente_id, GROUP_CONCAT(DISTINCT estado ORDER BY estado SEPARATOR ', ') AS estados\nFROM pedidos\nGROUP BY cliente_id;",
          validate: validateGroupConcatReto3,
        },
      ],
    },
  },
  {
    key: 'now-curdate',
    path: '/campus/leccion-11-7',
    aliasPath: '/leccion-11-7',
    code: '11.7',
    title: 'Lección 11.7 · NOW y CURDATE',
    subtitle: 'Fecha y hora actuales, CURRENT_DATE y LAST_DAY',
    headerBadge: 'Funciones · Lección 11.7',
    config: {
      lessonHeaderLabel: 'Lección 11.7 · NOW y CURDATE',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.7 completada',
      defaultQuery: '-- Probá NOW(), CURDATE(), CURRENT_DATE y LAST_DAY()\n',
      stepShortLabels: ['NOW()', 'CURDATE()', 'Combinaciones', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_7_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_7_completed',
      nextLesson: {
        label: 'Ir a Lección 11.8 · DATE y DATEDIFF',
        to: '/campus/leccion-11-8',
      },
      sections: [
        {
          id: 'now-intro',
          number: '01',
          title: 'NOW(): fecha y hora del servidor',
          summary: 'Formato YYYY-MM-DD HH:MM:SS; sinónimo de CURRENT_TIMESTAMP.',
          paragraphs: [
            'Se evalúa una sola vez al comenzar la sentencia, por lo que dos llamadas en el mismo SELECT devuelven exactamente el mismo instante.',
          ],
          examples: [
            {
              label: 'Fecha y hora actual',
              sql: 'SELECT NOW() AS ahora, CURRENT_TIMESTAMP AS igual;',
            },
          ],
        },
        {
          id: 'curdate-intro',
          number: '02',
          title: 'CURDATE(): solo la fecha',
          summary: 'Formato YYYY-MM-DD; sinónimo de CURRENT_DATE.',
          paragraphs: [
            'Usala cuando la hora del día es irrelevante (antigüedad, cumpleaños, filtros diarios).',
          ],
          examples: [
            {
              label: 'CURDATE vs NOW',
              sql: 'SELECT CURDATE() AS solo_fecha, CURRENT_DATE AS estandar, NOW() AS fecha_y_hora;',
            },
          ],
        },
        {
          id: 'now-combos',
          number: '03',
          title: 'Combinaciones útiles',
          summary: 'Combiná con LAST_DAY, QUARTER, DAYNAME y DATEDIFF.',
          paragraphs: [
            'LAST_DAY(CURDATE()) devuelve el último día del mes en curso.',
          ],
          examples: [
            {
              label: 'Calendario del día actual',
              sql: 'SELECT\n    CURDATE() AS hoy,\n    DAYNAME(CURDATE()) AS dia_semana,\n    QUARTER(CURDATE()) AS trimestre,\n    LAST_DAY(CURDATE()) AS fin_de_mes;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'nc-reto-1',
          number: 1,
          title: 'Reto 1: NOW() y CURDATE() juntos',
          description:
            'Escribí un SELECT que devuelva NOW() AS ahora y CURDATE() AS hoy.',
          starterSql: '-- SELECT sin FROM\n',
          conceptualHint: 'Ninguna de las dos funciones recibe argumentos obligatorios.',
          structureSkeleton: 'SELECT ___() AS ahora, ___() AS hoy;',
          solutionSql: 'SELECT NOW() AS ahora, CURDATE() AS hoy;',
          validate: validateNowCurdateReto1,
        },
        {
          id: 'nc-reto-2',
          number: 2,
          title: 'Reto 2: Días de antigüedad en empleados',
          description:
            'Mostrá nombre y DATEDIFF(CURDATE(), fecha_contratacion) AS dias_empresa para los 10 empleados.',
          starterSql: '-- Usá CURDATE() como primera fecha de DATEDIFF\n',
          conceptualHint: 'SELECT nombre, DATEDIFF(CURDATE(), fecha_contratacion) AS dias_empresa FROM empleados;',
          structureSkeleton:
            'SELECT nombre, DATEDIFF(___(), fecha_contratacion) AS dias_empresa\nFROM empleados;',
          solutionSql:
            'SELECT nombre, DATEDIFF(CURDATE(), fecha_contratacion) AS dias_empresa\nFROM empleados;',
          validate: validateNowCurdateReto2,
        },
        {
          id: 'nc-reto-3',
          number: 3,
          title: 'Reto 3: Último día del mes actual',
          description:
            'Calculá hoy con CURDATE() y el último día del mes usando LAST_DAY(CURDATE()).',
          starterSql: '-- Combiná CURDATE() y LAST_DAY()\n',
          conceptualHint: 'SELECT CURDATE() AS hoy, LAST_DAY(CURDATE()) AS fin_de_mes;',
          structureSkeleton: 'SELECT CURDATE() AS hoy, ___(CURDATE()) AS fin_de_mes;',
          solutionSql: 'SELECT CURDATE() AS hoy, LAST_DAY(CURDATE()) AS fin_de_mes;',
          validate: validateNowCurdateReto3,
        },
      ],
    },
  },
  {
    key: 'date-datediff',
    path: '/campus/leccion-11-8',
    aliasPath: '/leccion-11-8',
    code: '11.8',
    title: 'Lección 11.8 · DATE y DATEDIFF',
    subtitle: 'Extraer fechas sin hora y calcular días entre dos fechas',
    headerBadge: 'Funciones · Lección 11.8',
    config: {
      lessonHeaderLabel: 'Lección 11.8 · DATE y DATEDIFF',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.8 completada',
      defaultQuery: '-- Extraé fechas con DATE() y restá días con DATEDIFF()\n',
      stepShortLabels: ['DATE()', 'DATEDIFF()', 'ABS y agregaciones', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_8_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_8_completed',
      nextLesson: {
        label: 'Ir a Lección 11.9 · YEAR, MONTH y DAY',
        to: '/campus/leccion-11-9',
      },
      sections: [
        {
          id: 'date-fn',
          number: '01',
          title: 'DATE(): descartar la hora',
          summary: 'Convierte DATETIME o TIMESTAMP a YYYY-MM-DD.',
          paragraphs: [
            'Indispensable para agrupar pedidos por día cuando la columna guarda fecha y hora.',
          ],
          examples: [
            {
              label: 'Extraer día de cada pedido',
              sql: 'SELECT id, fecha_pedido, DATE(fecha_pedido) AS solo_fecha\nFROM pedidos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'datediff-fn',
          number: '02',
          title: 'DATEDIFF(fecha1, fecha2)',
          summary: 'Devuelve fecha1 - fecha2 en días enteros ignorando la hora.',
          paragraphs: [
            'Si fecha1 es posterior, el resultado es positivo; si es anterior, es negativo. Si cualquiera es NULL, devuelve NULL.',
          ],
          examples: [
            {
              label: 'Orden de los argumentos',
              sql: "SELECT\n    DATEDIFF('2026-03-25', '2026-03-15') AS positivo,\n    DATEDIFF('2026-03-15', '2026-03-25') AS negativo,\n    ABS(DATEDIFF('2026-01-10', '2026-03-15')) AS distancia;",
            },
          ],
        },
        {
          id: 'datediff-agg',
          number: '03',
          title: 'DATEDIFF con agregaciones',
          summary: 'Medí ventanas de operación o antigüedad promedio.',
          paragraphs: [
            'Restar MIN(fecha_pedido) de MAX(fecha_pedido) te indica cuántos días abarca el historial.',
          ],
          examples: [
            {
              label: 'Días cubiertos por los pedidos',
              sql: 'SELECT\n    MIN(fecha_pedido) AS primero,\n    MAX(fecha_pedido) AS ultimo,\n    DATEDIFF(MAX(fecha_pedido), MIN(fecha_pedido)) AS dias_operacion\nFROM pedidos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'dd-reto-1',
          number: 1,
          title: 'Reto 1: Extraer solo la fecha de pedidos',
          description:
            'Mostrá id y DATE(fecha_pedido) AS dia de todos los pedidos.',
          starterSql: '-- Usá DATE(fecha_pedido)\n',
          conceptualHint: 'DATE() elimina el componente horario.',
          structureSkeleton: 'SELECT id, ___(fecha_pedido) AS dia\nFROM pedidos;',
          solutionSql: 'SELECT id, DATE(fecha_pedido) AS dia\nFROM pedidos;',
          validate: validateDateDiffReto1,
        },
        {
          id: 'dd-reto-2',
          number: 2,
          title: 'Reto 2: Diferencia de 10 días',
          description:
            "Calculá cuántos días hay entre '2026-03-25' y '2026-03-15' usando DATEDIFF (resultado positivo).",
          starterSql: '-- DATEDIFF(fecha_mayor, fecha_menor)\n',
          conceptualHint: "Poné '2026-03-25' primero para obtener 10.",
          structureSkeleton: "SELECT DATEDIFF('___', '___') AS diferencia;",
          solutionSql: "SELECT DATEDIFF('2026-03-25', '2026-03-15') AS diferencia;",
          validate: validateDateDiffReto2,
        },
        {
          id: 'dd-reto-3',
          number: 3,
          title: 'Reto 3: Días entre el primer y último pedido',
          description:
            'Calculá la diferencia en días entre MAX(fecha_pedido) y MIN(fecha_pedido) en la tabla pedidos.',
          starterSql: '-- Combiná DATEDIFF con MAX y MIN\n',
          conceptualHint: 'DATEDIFF(MAX(fecha_pedido), MIN(fecha_pedido)).',
          structureSkeleton:
            'SELECT DATEDIFF(___(fecha_pedido), ___(fecha_pedido)) AS dias_operacion\nFROM pedidos;',
          solutionSql:
            'SELECT DATEDIFF(MAX(fecha_pedido), MIN(fecha_pedido)) AS dias_operacion\nFROM pedidos;',
          validate: validateDateDiffReto3,
        },
      ],
    },
  },
  {
    key: 'year-month-day',
    path: '/campus/leccion-11-9',
    aliasPath: '/leccion-11-9',
    code: '11.9',
    title: 'Lección 11.9 · YEAR, MONTH y DAY',
    subtitle: 'Extraer componentes, agrupaciones anuales/mensuales y DAYOFMONTH',
    headerBadge: 'Funciones · Lección 11.9',
    config: {
      lessonHeaderLabel: 'Lección 11.9 · YEAR, MONTH y DAY',
      moduleSubtitle: 'Funciones',
      completedTitle: 'Lección 11.9 completada',
      defaultQuery: '-- Extraé año, mes y día de tus fechas\n',
      stepShortLabels: ['YEAR()', 'MONTH()', 'DAY()', 'Combinaciones', 'Retos'],
      storageKeyChallenges: 'doctadatabi_lesson_11_9_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_11_9_completed',
      nextLesson: {
        label: 'Ir a Lección 11.10 · CONCAT',
        to: '/campus/leccion-11-10',
      },
      sections: [
        {
          id: 'year-fn',
          number: '01',
          title: 'YEAR(): extraer el año',
          summary: 'Devuelve un entero entre 1000 y 9999.',
          paragraphs: [
            'Ideal para agrupar contrataciones o ventas anuales. En tablas enormes con índice en fecha, conviene usar rangos en el WHERE.',
          ],
          examples: [
            {
              label: 'Contrataciones por año',
              sql: 'SELECT YEAR(fecha_contratacion) AS anio, COUNT(*) AS empleados\nFROM empleados\nGROUP BY YEAR(fecha_contratacion)\nORDER BY anio;',
            },
          ],
        },
        {
          id: 'month-fn',
          number: '02',
          title: 'MONTH(): extraer el mes (1 a 12)',
          summary: 'Base de reportes mensuales y análisis estacional.',
          paragraphs: [
            'Podés combinarlo con MONTHNAME() o LPAD(..., 2, \'0\') para etiquetas legibles.',
          ],
          examples: [
            {
              label: 'Ventas mensuales de pedidos',
              sql: 'SELECT\n    MONTH(fecha_pedido) AS mes,\n    MONTHNAME(fecha_pedido) AS nombre_mes,\n    COUNT(*) AS pedidos,\n    SUM(total) AS ingresos\nFROM pedidos\nGROUP BY MONTH(fecha_pedido), MONTHNAME(fecha_pedido)\nORDER BY mes;',
            },
          ],
        },
        {
          id: 'day-fn',
          number: '03',
          title: 'DAY() / DAYOFMONTH(): día del mes (1 a 31)',
          summary: 'Ambos son sinónimos exactos.',
          paragraphs: [
            'Combinado con LAST_DAY() te dice cuántos días faltan para que termine el mes.',
          ],
          examples: [
            {
              label: 'Día del pedido y días restantes del mes',
              sql: 'SELECT\n    id,\n    DATE(fecha_pedido) AS fecha,\n    DAY(fecha_pedido) AS dia,\n    DAY(LAST_DAY(fecha_pedido)) - DAY(fecha_pedido) AS dias_restantes\nFROM pedidos\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'ymd-combos',
          number: '04',
          title: 'Armar períodos YYYY-MM',
          summary: 'DATE_FORMAT o CONCAT + LPAD dejan los meses alineados.',
          paragraphs: [
            'Así evitás que el mes 10 se ordene antes que el mes 2 al trabajar con texto.',
          ],
          examples: [
            {
              label: 'Periodo formateado',
              sql: "SELECT\n    DATE_FORMAT(fecha_pedido, '%Y-%m') AS periodo,\n    COUNT(*) AS pedidos,\n    SUM(total) AS ingresos\nFROM pedidos\nGROUP BY DATE_FORMAT(fecha_pedido, '%Y-%m')\nORDER BY periodo;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'ymd-reto-1',
          number: 1,
          title: 'Reto 1: Empleados contratados por año',
          description:
            'Agrupá empleados por YEAR(fecha_contratacion) AS anio y mostrá COUNT(*) AS cantidad, ordenado por anio.',
          starterSql: '-- GROUP BY YEAR(fecha_contratacion)\n',
          conceptualHint: 'Usá YEAR(fecha_contratacion) tanto en SELECT como en GROUP BY.',
          structureSkeleton:
            'SELECT ___(fecha_contratacion) AS anio, COUNT(*) AS cantidad\nFROM empleados\nGROUP BY ___(fecha_contratacion)\nORDER BY anio;',
          solutionSql:
            'SELECT YEAR(fecha_contratacion) AS anio, COUNT(*) AS cantidad\nFROM empleados\nGROUP BY YEAR(fecha_contratacion)\nORDER BY anio;',
          validate: validateYmdReto1,
        },
        {
          id: 'ymd-reto-2',
          number: 2,
          title: 'Reto 2: Ingresos por mes',
          description:
            'Mostrá MONTH(fecha_pedido) AS mes y SUM(total) AS ingresos agrupando pedidos por mes.',
          starterSql: '-- GROUP BY MONTH(fecha_pedido)\n',
          conceptualHint: 'Agrupá por MONTH(fecha_pedido) y ordená por mes.',
          structureSkeleton:
            'SELECT ___(fecha_pedido) AS mes, SUM(total) AS ingresos\nFROM pedidos\nGROUP BY ___(fecha_pedido)\nORDER BY mes;',
          solutionSql:
            'SELECT MONTH(fecha_pedido) AS mes, SUM(total) AS ingresos\nFROM pedidos\nGROUP BY MONTH(fecha_pedido)\nORDER BY mes;',
          validate: validateYmdReto2,
        },
        {
          id: 'ymd-reto-3',
          number: 3,
          title: 'Reto 3: Extraer el día del mes',
          description:
            'Mostrá id, fecha_pedido y DAY(fecha_pedido) AS dia para los 10 pedidos.',
          starterSql: '-- Usá DAY() o DAYOFMONTH()\n',
          conceptualHint: 'SELECT id, fecha_pedido, DAY(fecha_pedido) AS dia FROM pedidos;',
          structureSkeleton: 'SELECT id, fecha_pedido, ___(fecha_pedido) AS dia\nFROM pedidos;',
          solutionSql: 'SELECT id, fecha_pedido, DAY(fecha_pedido) AS dia\nFROM pedidos;',
          validate: validateYmdReto3,
        },
      ],
    },
  },
  ...FUNCTIONS_STRING_AND_NUMERIC_LESSONS,
];

export function getFunctionsLesson(key: FunctionsLessonKey): FunctionsLessonMeta {
  return FUNCTIONS_LESSONS.find((l) => l.key === key) ?? FUNCTIONS_LESSONS[0];
}
