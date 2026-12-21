import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAndReto1,
  validateAndReto2,
  validateAndReto3,
  validateBetweenReto1,
  validateBetweenReto2,
  validateBetweenReto3,
  validateInReto1,
  validateInReto2,
  validateInReto3,
  validateIsNullReto1,
  validateIsNullReto2,
  validateIsNullReto3,
  validateLikeReto1,
  validateLikeReto2,
  validateLikeReto3,
  validateNotInReto1,
  validateNotInReto2,
  validateNotInReto3,
  validateNotReto1,
  validateNotReto2,
  validateNotReto3,
  validateOrReto1,
  validateOrReto2,
  validateOrReto3,
} from './operatorValidators';

export type OperatorLessonKey =
  | 'and'
  | 'or'
  | 'not'
  | 'in'
  | 'not-in'
  | 'between'
  | 'like'
  | 'is-null';

export interface OperatorLessonMeta {
  key: OperatorLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const OPERATOR_LESSONS: OperatorLessonMeta[] = [
  {
    key: 'and',
    path: '/campus/leccion-5-1',
    aliasPath: '/leccion-5-1',
    code: '5.1',
    title: 'Lección 5.1 · AND',
    subtitle: 'Combinar varias condiciones obligatorias',
    headerBadge: 'Operadores y Filtros · Lección 5.1',
    config: {
      lessonHeaderLabel: 'Lección 5.1 · AND',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.1 completada',
      defaultQuery: '-- Escribí tu consulta con AND acá\n',
      stepShortLabels: [
        'Qué hace AND',
        '3+ condiciones',
        'Tipos y rangos',
        'Tabla de verdad',
        'AND con OR',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_1_completed',
      nextLesson: {
        label: 'Ir a Lección 5.2 · OR',
        to: '/campus/leccion-5-2',
      },
      sections: [
        {
          id: 'que-hace-and',
          number: '01',
          title: '¿Qué hace AND? y dos condiciones',
          summary: 'Todas las condiciones unidas por AND deben cumplirse.',
          paragraphs: [
            'El operador AND combina dos o más condiciones en WHERE. Para que una fila aparezca en el resultado, todas deben ser verdaderas; si alguna es falsa o nula, se descarta.',
            'Podés encadenar tantos AND como necesites. Cada condición adicional vuelve más específico tu filtro.',
          ],
          examples: [
            {
              label: 'Sintaxis básica',
              sql: 'SELECT columnas\nFROM tabla\nWHERE condicion1\n  AND condicion2;',
            },
            {
              label: 'Smartphones menores a 800',
              sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id = 6\n  AND precio < 800;',
            },
          ],
        },
        {
          id: 'tres-condiciones',
          number: '02',
          title: 'Tres o más condiciones',
          summary: 'Cada AND extra hace el filtro más restrictivo.',
          paragraphs: [
            'Al sumar una tercera condición (por ejemplo, stock > 50), se descartan las filas que solo cumplían dos de las tres reglas.',
            'MySQL evalúa el filtro antes de proyectar las columnas del SELECT.',
          ],
          examples: [
            {
              label: 'Smartphones < 1000 con stock > 50',
              sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id = 6\n  AND precio < 1000\n  AND stock > 50;',
            },
          ],
        },
        {
          id: 'tipos-y-rangos',
          number: '03',
          title: 'Diferentes tipos de datos y rangos',
          summary: 'Mezclá texto, números y fechas en el mismo WHERE.',
          paragraphs: [
            'AND funciona con cualquier tipo de dato: cadenas, números o fechas ISO. Además, es la forma explícita de escribir un rango (equivalente a BETWEEN).',
          ],
          examples: [
            {
              label: 'Texto + número + fecha en pedidos',
              sql: "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado = 'entregado'\n  AND total > 500\n  AND fecha_pedido >= '2025-10-01';",
            },
            {
              label: 'Rango numérico explícito',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio >= 100\n  AND precio <= 500;',
            },
          ],
        },
        {
          id: 'tabla-verdad-and',
          number: '04',
          title: 'Tabla de verdad de AND (con NULL)',
          summary: 'Lógica de tres valores: TRUE, FALSE y NULL.',
          paragraphs: [
            'AND con NULL devuelve NULL (salvo que el otro operando sea FALSE). Como una condición NULL se descarta en WHERE, ser explícito con IS NOT NULL deja clara tu intención.',
          ],
          table: {
            headers: ['A', 'B', 'A AND B'],
            rows: [
              ['TRUE', 'TRUE', 'TRUE'],
              ['TRUE', 'FALSE', 'FALSE'],
              ['TRUE', 'NULL', 'NULL'],
              ['FALSE', 'FALSE', 'FALSE'],
              ['FALSE', 'NULL', 'FALSE'],
              ['NULL', 'NULL', 'NULL'],
            ],
          },
          examples: [
            {
              label: 'Clientes con teléfono que empieza por 6',
              sql: "SELECT nombre, telefono\nFROM clientes\nWHERE telefono IS NOT NULL\n  AND telefono LIKE '6%';",
            },
          ],
        },
        {
          id: 'and-con-or',
          number: '05',
          title: 'Precedencia: AND se evalúa antes que OR',
          summary: 'Siempre usá paréntesis cuando mezcles AND y OR.',
          paragraphs: [
            'Igual que la multiplicación precede a la suma, AND tiene mayor precedencia que OR. Sin paréntesis, WHERE categoria_id = 6 OR categoria_id = 7 AND precio > 1500 se evalúa como 6 O (7 Y >1500).',
            'Al envolver el OR en paréntesis te asegurás de que se aplique el filtro de precio a ambas categorías.',
          ],
          callout: {
            title: 'Regla de oro',
            text: 'Siempre que mezcles AND y OR en una misma consulta, agregá paréntesis aunque creas recordar la precedencia.',
            tone: 'warning',
          },
          examples: [
            {
              label: 'Con paréntesis (resultado correcto)',
              sql: 'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE (categoria_id = 6 OR categoria_id = 7)\n  AND precio > 1500;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'and-reto-1',
          number: 1,
          title: 'Reto 1: Smartphones menores a 800',
          description:
            'Mostrá nombre, precio y stock de los productos de categoría 6 que cuesten menos de 800.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá productos y combiná categoria_id = 6 con precio < 800 usando AND.',
          structureSkeleton: 'SELECT nombre, precio, stock\nFROM ___\nWHERE ___ = 6\n  AND ___ < 800;',
          solutionSql:
            'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id = 6\n  AND precio < 800;',
          validate: validateAndReto1,
        },
        {
          id: 'and-reto-2',
          number: 2,
          title: 'Reto 2: Tres condiciones en pedidos',
          description:
            "Mostrá id, fecha_pedido, estado y total de los pedidos con estado 'entregado', total > 500 y fecha_pedido >= '2025-10-01'.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Consultá pedidos y uní las tres condiciones con dos AND.',
          structureSkeleton:
            "SELECT id, fecha_pedido, estado, total\nFROM ___\nWHERE estado = '___'\n  AND ___ > 500\n  AND ___ >= '2025-10-01';",
          solutionSql:
            "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado = 'entregado'\n  AND total > 500\n  AND fecha_pedido >= '2025-10-01';",
          validate: validateAndReto2,
        },
        {
          id: 'and-reto-3',
          number: 3,
          title: 'Reto 3: Precedencia con paréntesis',
          description:
            'Mostrá nombre, precio y categoria_id de los productos de categoría 6 o 7 que cuesten más de 1500.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Agrupá (categoria_id = 6 OR categoria_id = 7) entre paréntesis y combiná con AND precio > 1500.',
          structureSkeleton:
            'SELECT nombre, precio, categoria_id\nFROM ___\nWHERE (___ = 6 OR ___ = 7)\n  AND ___ > 1500;',
          solutionSql:
            'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE (categoria_id = 6 OR categoria_id = 7)\n  AND precio > 1500;',
          validate: validateAndReto3,
        },
      ],
    },
  },
  {
    key: 'or',
    path: '/campus/leccion-5-2',
    aliasPath: '/leccion-5-2',
    code: '5.2',
    title: 'Lección 5.2 · OR',
    subtitle: 'Al menos una condición verdadera',
    headerBadge: 'Operadores y Filtros · Lección 5.2',
    config: {
      lessonHeaderLabel: 'Lección 5.2 · OR',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.2 completada',
      defaultQuery: '-- Escribí tu consulta con OR acá\n',
      stepShortLabels: [
        'Qué hace OR',
        'Distintas columnas',
        'Tabla de verdad',
        'Precedencia',
        'OR vs IN',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_2_completed',
      nextLesson: {
        label: 'Ir a Lección 5.3 · NOT',
        to: '/campus/leccion-5-3',
      },
      sections: [
        {
          id: 'que-hace-or',
          number: '01',
          title: '¿Qué hace OR?',
          summary: 'Con que se cumpla una sola condición, la fila entra.',
          paragraphs: [
            'A diferencia de AND, OR devuelve la fila cuando al menos una de las condiciones es verdadera.',
            'Por ejemplo, pedidos cuyo estado sea pendiente o procesando.',
          ],
          examples: [
            {
              label: 'Pedidos pendientes o en proceso',
              sql: "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado = 'pendiente'\n   OR estado = 'procesando';",
            },
          ],
        },
        {
          id: 'or-distintas-columnas',
          number: '02',
          title: 'OR con distintas columnas',
          summary: 'Combiná criterios totalmente independientes.',
          paragraphs: [
            'Las condiciones con OR no tienen por qué apuntar a la misma columna: podés traer productos muy caros O con muchísimo stock.',
          ],
          examples: [
            {
              label: 'Productos caros o con mucho stock',
              sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE precio > 1500\n   OR stock > 200;',
            },
          ],
        },
        {
          id: 'tabla-verdad-or',
          number: '03',
          title: 'Tabla de verdad de OR',
          summary: 'TRUE OR NULL siempre devuelve TRUE.',
          paragraphs: [
            'Con OR, si al menos un lado es verdadero, el resultado es verdadero aunque el otro lado sea NULL.',
          ],
          table: {
            headers: ['A', 'B', 'A OR B'],
            rows: [
              ['TRUE', 'TRUE', 'TRUE'],
              ['TRUE', 'FALSE', 'TRUE'],
              ['TRUE', 'NULL', 'TRUE'],
              ['FALSE', 'FALSE', 'FALSE'],
              ['FALSE', 'NULL', 'NULL'],
              ['NULL', 'NULL', 'NULL'],
            ],
          },
          examples: [
            {
              label: 'Múltiples ciudades con OR',
              sql: "SELECT nombre, ciudad\nFROM clientes\nWHERE ciudad = 'Madrid'\n   OR ciudad = 'Barcelona'\n   OR ciudad = 'Sevilla';",
            },
          ],
        },
        {
          id: 'or-precedencia',
          number: '04',
          title: 'Precedencia al mezclar OR y AND',
          summary: 'AND se evalúa primero; usá paréntesis para aclarar tu intención.',
          paragraphs: [
            'Si buscás smartphones o portátiles baratos (< 100) y olvidás los paréntesis, MySQL trae todos los smartphones sin filtrar su precio.',
            'En pedidos que necesitan atención (cancelado o pendiente > 1000), los paréntesis hacen explícito el agrupamiento aunque coincida con la precedencia natural.',
          ],
          examples: [
            {
              label: 'Con paréntesis (0 filas correctas)',
              sql: 'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE (categoria_id = 6 OR categoria_id = 7)\n  AND precio < 100;',
            },
            {
              label: 'Pedidos cancelados o pendientes de alto valor',
              sql: "SELECT id, estado, total\nFROM pedidos\nWHERE estado = 'cancelado'\n   OR (estado = 'pendiente' AND total > 1000);",
            },
          ],
        },
        {
          id: 'or-vs-in',
          number: '05',
          title: 'OR vs IN (y uso en UPDATE)',
          summary: 'Cuando comparás una sola columna contra varios valores, IN queda más limpio.',
          paragraphs: [
            'Encadenar 4 o 5 OR sobre la misma columna se vuelve repetitivo. En la Lección 5.4 vas a usar IN para reemplazarlos de forma compacta.',
            'OR también se usa en UPDATE y DELETE (por ejemplo, marcar como inactivos productos con stock = 0 OR precio = 0).',
          ],
          examples: [
            {
              label: 'Con OR',
              sql: "SELECT nombre, puesto\nFROM empleados\nWHERE puesto = 'Vendedor'\n   OR puesto = 'Vendedora'\n   OR puesto = 'Vendedor Junior'\n   OR puesto = 'Vendedora Senior';",
            },
            {
              label: 'Equivalente más legible con IN',
              sql: "SELECT nombre, puesto\nFROM empleados\nWHERE puesto IN ('Vendedor', 'Vendedora', 'Vendedor Junior', 'Vendedora Senior');",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'or-reto-1',
          number: 1,
          title: 'Reto 1: Pedidos pendientes o en proceso',
          description:
            "Mostrá id, fecha_pedido, estado y total de los pedidos que estén en estado 'pendiente' o 'procesando'.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Usá pedidos y WHERE estado = 'pendiente' OR estado = 'procesando'.",
          structureSkeleton:
            "SELECT id, fecha_pedido, estado, total\nFROM ___\nWHERE estado = '___'\n   OR estado = '___';",
          solutionSql:
            "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado = 'pendiente'\n   OR estado = 'procesando';",
          validate: validateOrReto1,
        },
        {
          id: 'or-reto-2',
          number: 2,
          title: 'Reto 2: Productos caros o con mucho stock',
          description:
            'Mostrá nombre, precio y stock de productos que cuesten más de 1500 o tengan más de 200 unidades en stock.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Combiná precio > 1500 OR stock > 200 sobre la tabla productos.',
          structureSkeleton:
            'SELECT nombre, precio, stock\nFROM ___\nWHERE ___ > 1500\n   OR ___ > 200;',
          solutionSql:
            'SELECT nombre, precio, stock\nFROM productos\nWHERE precio > 1500\n   OR stock > 200;',
          validate: validateOrReto2,
        },
        {
          id: 'or-reto-3',
          number: 3,
          title: 'Reto 3: Clientes de tres ciudades',
          description:
            "Mostrá nombre y ciudad de clientes que vivan en 'Madrid', 'Barcelona' o 'Sevilla' usando OR.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Encadená las tres comparaciones de ciudad unidas por dos operadores OR.',
          structureSkeleton:
            "SELECT nombre, ciudad\nFROM ___\nWHERE ciudad = '___'\n   OR ciudad = '___'\n   OR ciudad = '___';",
          solutionSql:
            "SELECT nombre, ciudad\nFROM clientes\nWHERE ciudad = 'Madrid'\n   OR ciudad = 'Barcelona'\n   OR ciudad = 'Sevilla';",
          validate: validateOrReto3,
        },
      ],
    },
  },
  {
    key: 'not',
    path: '/campus/leccion-5-3',
    aliasPath: '/leccion-5-3',
    code: '5.3',
    title: 'Lección 5.3 · NOT',
    subtitle: 'Negar condiciones y operadores',
    headerBadge: 'Operadores y Filtros · Lección 5.3',
    config: {
      lessonHeaderLabel: 'Lección 5.3 · NOT',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.3 completada',
      defaultQuery: '-- Escribí tu consulta con NOT acá\n',
      stepShortLabels: [
        'Qué hace NOT',
        'NOT IN y BETWEEN',
        'NOT LIKE y NULL',
        'Tabla de verdad',
        'Precedencia',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_3_completed',
      nextLesson: {
        label: 'Ir a Lección 5.4 · IN',
        to: '/campus/leccion-5-4',
      },
      sections: [
        {
          id: 'que-hace-not',
          number: '01',
          title: '¿Qué hace NOT?',
          summary: 'Invierte el resultado lógico de cualquier condición.',
          paragraphs: [
            'NOT convierte TRUE en FALSE y FALSE en TRUE. Sirve cuando es más natural decir qué NO querés traer.',
            'En comparaciones simples como estado != \'cancelado\', != suele ser más directo, pero NOT brilla en condiciones compuestas o junto a IN, BETWEEN, LIKE e IS NULL.',
          ],
          examples: [
            {
              label: 'Excluir pedidos cancelados con NOT',
              sql: "SELECT id, estado, total\nFROM pedidos\nWHERE NOT estado = 'cancelado';",
            },
          ],
        },
        {
          id: 'not-in-between',
          number: '02',
          title: 'NOT IN y NOT BETWEEN',
          summary: 'Negá listas y rangos en una sola expresión.',
          paragraphs: [
            'NOT IN excluye las filas que coinciden con una lista, y NOT BETWEEN devuelve los valores por fuera de un rango inclusivo.',
          ],
          examples: [
            {
              label: 'Empleados que no son directivos',
              sql: "SELECT nombre, puesto, salario\nFROM empleados\nWHERE puesto NOT IN ('Director General', 'Directora de Ventas', 'Director de Logística');",
            },
            {
              label: 'Productos fuera del rango 50 a 500',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio NOT BETWEEN 50 AND 500\nORDER BY precio;',
            },
          ],
        },
        {
          id: 'not-like-null',
          number: '03',
          title: 'NOT LIKE e IS NOT NULL',
          summary: 'Excluí patrones de texto o registros sin valor.',
          paragraphs: [
            'Recordá que nunca podés escribir WHERE NOT telefono = NULL: cualquier comparación con = devuelve NULL y NOT NULL sigue siendo NULL. Para nulos usá siempre IS NOT NULL.',
          ],
          examples: [
            {
              label: 'Excluir empleados de almacén',
              sql: "SELECT nombre, puesto\nFROM empleados\nWHERE puesto NOT LIKE '%Almacén%';",
            },
            {
              label: 'Clientes con teléfono registrado',
              sql: 'SELECT nombre, apellidos, telefono\nFROM clientes\nWHERE telefono IS NOT NULL\nORDER BY nombre\nLIMIT 5;',
            },
          ],
        },
        {
          id: 'tabla-verdad-not',
          number: '04',
          title: 'Tabla de verdad de NOT (y NOT EXISTS)',
          summary: 'NOT NULL sigue siendo NULL.',
          paragraphs: [
            'Si un valor es desconocido (NULL), negarlo sigue siendo desconocido. Además, en módulos de subconsultas vas a usar NOT EXISTS para encontrar registros sin coincidencia en otra tabla (ej. clientes sin pedidos).',
          ],
          table: {
            headers: ['A', 'NOT A'],
            rows: [
              ['TRUE', 'FALSE'],
              ['FALSE', 'TRUE'],
              ['NULL', 'NULL'],
            ],
          },
          examples: [
            {
              label: 'Vista previa de NOT EXISTS (módulo subconsultas)',
              sql: 'SELECT nombre, apellidos\nFROM clientes c\nWHERE NOT EXISTS (\n  SELECT 1 FROM pedidos p WHERE p.cliente_id = c.id\n);',
            },
          ],
        },
        {
          id: 'not-precedencia',
          number: '05',
          title: 'Precedencia de NOT',
          summary: 'NOT se evalúa antes que AND y OR.',
          paragraphs: [
            'WHERE NOT precio > 100 AND stock > 50 significa (NOT precio > 100) AND stock > 50.',
            'Si querés negar toda la condición compuesta, encerrala entre paréntesis: WHERE NOT (precio > 100 AND stock > 50).',
          ],
          examples: [
            {
              label: 'Negar toda la condición compuesta',
              sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE NOT (precio > 100 AND stock > 50);',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'not-reto-1',
          number: 1,
          title: 'Reto 1: Productos que no sean smartphones',
          description:
            'Mostrá nombre y precio de los productos que NO pertenecen a la categoría 6 usando el operador NOT.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá productos y WHERE NOT categoria_id = 6.',
          structureSkeleton: 'SELECT nombre, precio\nFROM ___\nWHERE NOT ___ = 6;',
          solutionSql: 'SELECT nombre, precio\nFROM productos\nWHERE NOT categoria_id = 6;',
          validate: validateNotReto1,
        },
        {
          id: 'not-reto-2',
          number: 2,
          title: 'Reto 2: Excluir personal de almacén',
          description:
            "Mostrá nombre y puesto de los empleados cuyo puesto NO contenga 'Almacén' usando NOT LIKE.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Usá empleados y WHERE puesto NOT LIKE '%Almacén%'.",
          structureSkeleton: "SELECT nombre, puesto\nFROM ___\nWHERE puesto NOT LIKE '___';",
          solutionSql: "SELECT nombre, puesto\nFROM empleados\nWHERE puesto NOT LIKE '%Almacén%';",
          validate: validateNotReto2,
        },
        {
          id: 'not-reto-3',
          number: 3,
          title: 'Reto 3: Negar una condición compuesta',
          description:
            'Mostrá nombre, precio y stock de productos que NO cumplan simultáneamente precio > 100 y stock > 50.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá WHERE NOT (precio > 100 AND stock > 50) sobre productos.',
          structureSkeleton:
            'SELECT nombre, precio, stock\nFROM ___\nWHERE NOT (___ > 100 AND ___ > 50);',
          solutionSql:
            'SELECT nombre, precio, stock\nFROM productos\nWHERE NOT (precio > 100 AND stock > 50);',
          validate: validateNotReto3,
        },
      ],
    },
  },
  {
    key: 'in',
    path: '/campus/leccion-5-4',
    aliasPath: '/leccion-5-4',
    code: '5.4',
    title: 'Lección 5.4 · IN',
    subtitle: 'Comparar contra una lista de valores',
    headerBadge: 'Operadores y Filtros · Lección 5.4',
    config: {
      lessonHeaderLabel: 'Lección 5.4 · IN',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.4 completada',
      defaultQuery: '-- Escribí tu consulta con IN acá\n',
      stepShortLabels: [
        'Qué hace IN',
        'Textos y decimales',
        'Subconsultas',
        'IN y NULL',
        'Rendimiento y OR',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_4_completed',
      nextLesson: {
        label: 'Ir a Lección 5.5 · NOT IN',
        to: '/campus/leccion-5-5',
      },
      sections: [
        {
          id: 'que-hace-in',
          number: '01',
          title: '¿Qué hace IN? (con números)',
          summary: 'Reemplaza varios OR sobre la misma columna.',
          paragraphs: [
            'IN comprueba si el valor de una columna coincide con cualquiera de los elementos dentro de una lista entre paréntesis.',
          ],
          examples: [
            {
              label: 'Productos de categorías 6, 7 y 8',
              sql: 'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE categoria_id IN (6, 7, 8);',
            },
          ],
        },
        {
          id: 'in-textos',
          number: '02',
          title: 'IN con textos y valores decimales',
          summary: 'Funciona con cadenas, números exactos o expresiones.',
          paragraphs: [
            'Con la collation por defecto de MySQL, las cadenas no distinguen mayúsculas de minúsculas (por ejemplo, madrid coincide con Madrid).',
          ],
          examples: [
            {
              label: 'Clientes de Madrid, Barcelona y Sevilla',
              sql: "SELECT nombre, apellidos, ciudad\nFROM clientes\nWHERE ciudad IN ('Madrid', 'Barcelona', 'Sevilla');",
            },
            {
              label: 'Precios exactos',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio IN (19.99, 24.99, 35.99, 49.99);',
            },
          ],
        },
        {
          id: 'in-subconsultas',
          number: '03',
          title: 'IN con subconsultas (vista previa)',
          summary: 'La lista de valores puede generarse dinámicamente desde otra consulta.',
          paragraphs: [
            'En lugar de escribir IDs a mano, en MySQL real podés pasar un SELECT dentro de IN (por ejemplo, las subcategorías de Electrónica).',
          ],
          callout: {
            title: 'Módulo de subconsultas',
            text: 'En este simulador rápido practicamos IN con listas explícitas. Las subconsultas dinámicas se practican en su propio módulo más adelante.',
            tone: 'info',
          },
          examples: [
            {
              label: 'Ejemplo conceptual con subconsulta',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE categoria_id IN (\n  SELECT id FROM categorias WHERE categoria_padre_id = 1\n);',
            },
          ],
        },
        {
          id: 'in-y-null',
          number: '04',
          title: 'IN y valores NULL',
          summary: 'NULL IN (...) nunca devuelve TRUE.',
          paragraphs: [
            'Si la lista incluye NULL, las filas con valores reales coincidentes igual aparecen, pero las filas cuyo valor es NULL no coinciden. Para sumarlas usá OR telefono IS NULL.',
          ],
          examples: [
            {
              label: 'Con NULL en la lista',
              sql: "SELECT nombre, telefono\nFROM clientes\nWHERE telefono IN ('612345678', NULL);",
            },
            {
              label: 'Incluyendo nulos explícitamente',
              sql: "SELECT nombre, telefono\nFROM clientes\nWHERE telefono IN ('612345678') OR telefono IS NULL;",
            },
          ],
        },
        {
          id: 'in-rendimiento',
          number: '05',
          title: 'IN vs OR y rendimiento',
          summary: 'Con listas cortas, IN es más claro e igual de rápido.',
          paragraphs: [
            'Usá IN siempre que compares la misma columna contra más de 2 o 3 valores. MySQL puede aprovechar índices sobre esa columna.',
            'Si la lista crece a miles de valores, conviene usar una tabla temporal o un JOIN.',
          ],
          examples: [
            {
              label: 'Pedidos en curso con IN',
              sql: "SELECT id, estado, total\nFROM pedidos\nWHERE estado IN ('pendiente', 'procesando', 'enviado');",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'in-reto-1',
          number: 1,
          title: 'Reto 1: Categorías de electrónica',
          description:
            'Mostrá nombre, precio y categoria_id de los productos cuya categoria_id esté en (6, 7, 8) usando IN.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá productos y WHERE categoria_id IN (6, 7, 8).',
          structureSkeleton:
            'SELECT nombre, precio, categoria_id\nFROM ___\nWHERE categoria_id IN (___, ___, ___);',
          solutionSql:
            'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE categoria_id IN (6, 7, 8);',
          validate: validateInReto1,
        },
        {
          id: 'in-reto-2',
          number: 2,
          title: 'Reto 2: Clientes en tres ciudades',
          description:
            "Mostrá nombre, apellidos y ciudad de clientes que vivan en 'Madrid', 'Barcelona' o 'Sevilla' usando IN.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Consultá clientes y usá WHERE ciudad IN ('Madrid', 'Barcelona', 'Sevilla').",
          structureSkeleton:
            "SELECT nombre, apellidos, ciudad\nFROM ___\nWHERE ciudad IN ('___', '___', '___');",
          solutionSql:
            "SELECT nombre, apellidos, ciudad\nFROM clientes\nWHERE ciudad IN ('Madrid', 'Barcelona', 'Sevilla');",
          validate: validateInReto2,
        },
        {
          id: 'in-reto-3',
          number: 3,
          title: 'Reto 3: Pedidos en curso',
          description:
            "Mostrá id, estado y total de pedidos cuyo estado sea 'pendiente', 'procesando' o 'enviado' usando IN.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Trabajá sobre pedidos con WHERE estado IN ('pendiente', 'procesando', 'enviado').",
          structureSkeleton:
            "SELECT id, estado, total\nFROM ___\nWHERE estado IN ('___', '___', '___');",
          solutionSql:
            "SELECT id, estado, total\nFROM pedidos\nWHERE estado IN ('pendiente', 'procesando', 'enviado');",
          validate: validateInReto3,
        },
      ],
    },
  },
  {
    key: 'not-in',
    path: '/campus/leccion-5-5',
    aliasPath: '/leccion-5-5',
    code: '5.5',
    title: 'Lección 5.5 · NOT IN',
    subtitle: 'Excluir listas y la trampa del NULL',
    headerBadge: 'Operadores y Filtros · Lección 5.5',
    config: {
      lessonHeaderLabel: 'Lección 5.5 · NOT IN',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.5 completada',
      defaultQuery: '-- Escribí tu consulta con NOT IN acá\n',
      stepShortLabels: [
        'Qué hace NOT IN',
        'Con números',
        'Trampa del NULL',
        'NOT EXISTS y AND',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_5_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_5_completed',
      nextLesson: {
        label: 'Ir a Lección 5.6 · BETWEEN',
        to: '/campus/leccion-5-6',
      },
      sections: [
        {
          id: 'que-hace-not-in',
          number: '01',
          title: 'Excluir valores específicos con NOT IN',
          summary: 'Devuelve todo lo que NO esté en la lista.',
          paragraphs: [
            'NOT IN es la negación directa de IN: la fila aparece únicamente si su valor es distinto a todos los elementos de la lista.',
          ],
          examples: [
            {
              label: 'Pedidos excepto cancelados y entregados',
              sql: "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado NOT IN ('cancelado', 'entregado');",
            },
          ],
        },
        {
          id: 'not-in-numeros',
          number: '02',
          title: 'NOT IN con números y textos',
          summary: 'Útil para excluir categorías o puestos concretos.',
          paragraphs: [
            'Cuando la lista de exclusión es corta y conocida, NOT IN es mucho más legible que encadenar varios != con AND.',
          ],
          examples: [
            {
              label: 'Productos que no son de electrónica (6, 7, 8)',
              sql: 'SELECT nombre, precio, categoria_id\nFROM productos\nWHERE categoria_id NOT IN (6, 7, 8)\nORDER BY categoria_id;',
            },
            {
              label: 'Empleados que no son directivos',
              sql: "SELECT nombre, puesto, salario\nFROM empleados\nWHERE puesto NOT IN ('Director General', 'Directora de Ventas', 'Director de Logística');",
            },
          ],
        },
        {
          id: 'trampa-null-not-in',
          number: '03',
          title: 'La trampa de NULL con NOT IN',
          summary: 'Un solo NULL en la lista deja el resultado completamente vacío.',
          paragraphs: [
            'Internamente, NOT IN se traduce en comparaciones != unidas por AND. Si hay un NULL en la lista, ciudad != NULL devuelve NULL, y eso anula toda la fila.',
            'Probá ejecutar la consulta con NULL en el simulador: vas a ver 0 filas aunque existan ciudades distintas.',
          ],
          callout: {
            title: 'Peligro real con subconsultas',
            text: 'Si hacés WHERE id NOT IN (SELECT categoria_padre_id FROM categorias) sin filtrar WHERE categoria_padre_id IS NOT NULL, el resultado será vacío.',
            tone: 'warning',
          },
          examples: [
            {
              label: 'Probá en vivo: devuelve 0 filas por el NULL',
              sql: "SELECT nombre\nFROM clientes\nWHERE ciudad NOT IN ('Madrid', 'Barcelona', NULL);",
            },
          ],
        },
        {
          id: 'not-in-combinado',
          number: '04',
          title: 'NOT EXISTS y combinación con WHERE',
          summary: 'Combiná NOT IN con otros filtros sin problemas.',
          paragraphs: [
            'Cuando trabajes con subconsultas que puedan traer nulos, preferí NOT EXISTS (evita el problema de NULL). Para listas explícitas sin nulos, NOT IN combinado con AND es limpio y rápido.',
          ],
          examples: [
            {
              label: 'Combinar NOT IN con precio y stock',
              sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id NOT IN (6, 7)\n  AND precio > 20\n  AND stock > 100\nORDER BY precio DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'not-in-reto-1',
          number: 1,
          title: 'Reto 1: Pedidos activos (sin cancelado ni entregado)',
          description:
            "Mostrá id, fecha_pedido, estado y total de los pedidos cuyo estado NO esté en ('cancelado', 'entregado').",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Usá pedidos y WHERE estado NOT IN ('cancelado', 'entregado').",
          structureSkeleton:
            "SELECT id, fecha_pedido, estado, total\nFROM ___\nWHERE estado NOT IN ('___', '___');",
          solutionSql:
            "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE estado NOT IN ('cancelado', 'entregado');",
          validate: validateNotInReto1,
        },
        {
          id: 'not-in-reto-2',
          number: 2,
          title: 'Reto 2: Empleados no directivos',
          description:
            "Mostrá nombre, puesto y salario de empleados excluyendo 'Director General', 'Directora de Ventas' y 'Director de Logística' con NOT IN.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá empleados y puesto NOT IN (...) con los tres títulos exactos.',
          structureSkeleton:
            "SELECT nombre, puesto, salario\nFROM ___\nWHERE puesto NOT IN ('___', '___', '___');",
          solutionSql:
            "SELECT nombre, puesto, salario\nFROM empleados\nWHERE puesto NOT IN ('Director General', 'Directora de Ventas', 'Director de Logística');",
          validate: validateNotInReto2,
        },
        {
          id: 'not-in-reto-3',
          number: 3,
          title: 'Reto 3: NOT IN combinado con AND y ORDER BY',
          description:
            'Mostrá nombre, precio y stock de productos que NO sean categoría 6 ni 7, con precio > 20 y stock > 100, ordenados por precio DESC.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            'Combiná categoria_id NOT IN (6, 7) AND precio > 20 AND stock > 100 ORDER BY precio DESC.',
          structureSkeleton:
            'SELECT nombre, precio, stock\nFROM ___\nWHERE categoria_id NOT IN (___, ___)\n  AND precio > 20\n  AND stock > 100\nORDER BY ___ DESC;',
          solutionSql:
            'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id NOT IN (6, 7)\n  AND precio > 20\n  AND stock > 100\nORDER BY precio DESC;',
          validate: validateNotInReto3,
        },
      ],
    },
  },
  {
    key: 'between',
    path: '/campus/leccion-5-6',
    aliasPath: '/leccion-5-6',
    code: '5.6',
    title: 'Lección 5.6 · BETWEEN',
    subtitle: 'Rangos inclusivos de números, fechas y texto',
    headerBadge: 'Operadores y Filtros · Lección 5.6',
    config: {
      lessonHeaderLabel: 'Lección 5.6 · BETWEEN',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.6 completada',
      defaultQuery: '-- Escribí tu consulta con BETWEEN acá\n',
      stepShortLabels: [
        'Qué hace BETWEEN',
        'Con fechas',
        'Texto y NOT BETWEEN',
        'NULL y orden',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_6_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_6_completed',
      nextLesson: {
        label: 'Ir a Lección 5.7 · LIKE',
        to: '/campus/leccion-5-7',
      },
      sections: [
        {
          id: 'que-hace-between',
          number: '01',
          title: '¿Qué hace BETWEEN? (números)',
          summary: 'Filtra rangos incluyendo ambos extremos.',
          paragraphs: [
            'BETWEEN min AND max equivale a columna >= min AND columna <= max. El AND que va adentro pertenece a la sintaxis de BETWEEN.',
            'Si necesitás un rango exclusivo (sin incluir los bordes), usá > y < directamente.',
          ],
          examples: [
            {
              label: 'Productos entre 500 y 1000',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio BETWEEN 500 AND 1000\nORDER BY precio;',
            },
            {
              label: 'Empleados con salario entre 30000 y 50000',
              sql: 'SELECT nombre, puesto, salario\nFROM empleados\nWHERE salario BETWEEN 30000 AND 50000\nORDER BY salario;',
            },
          ],
        },
        {
          id: 'between-fechas',
          number: '02',
          title: 'BETWEEN con fechas (DATETIME)',
          summary: 'Ojo con la hora del último día.',
          paragraphs: [
            'Cuando la columna es DATETIME y escribís BETWEEN \'2025-11-01\' AND \'2025-11-30\', MySQL interpreta el límite superior como las 00:00:00, dejando afuera pedidos hechos más tarde ese mismo día.',
            'Para incluir el día completo, usá \'2025-11-30 23:59:59\' o mejor aún: >= \'2025-11-01\' AND < \'2025-12-01\'.',
          ],
          callout: {
            title: 'Mejor práctica en rangos de fechas',
            text: "La forma más precisa para cualquier precisión de microsegundos es: fecha_pedido >= '2025-11-01' AND fecha_pedido < '2025-12-01'.",
            tone: 'warning',
          },
          examples: [
            {
              label: 'Todo noviembre con hora final',
              sql: "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE fecha_pedido BETWEEN '2025-11-01' AND '2025-11-30 23:59:59'\nORDER BY fecha_pedido;",
            },
          ],
        },
        {
          id: 'between-texto-not',
          number: '03',
          title: 'BETWEEN con texto y NOT BETWEEN',
          summary: 'Rangos alfabéticos y valores fuera del rango.',
          paragraphs: [
            'BETWEEN también acepta texto según el orden alfabético de la collation. Con NOT BETWEEN traés todo lo que está por debajo del mínimo o por encima del máximo.',
          ],
          examples: [
            {
              label: 'Ciudades desde la A hasta la M',
              sql: "SELECT nombre, ciudad\nFROM clientes\nWHERE ciudad BETWEEN 'A' AND 'M'\nORDER BY ciudad;",
            },
            {
              label: 'Productos fuera del rango 50 a 1000',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio NOT BETWEEN 50 AND 1000\nORDER BY precio;',
            },
          ],
        },
        {
          id: 'between-null-orden',
          number: '04',
          title: 'NULL y el orden de los límites',
          summary: 'El valor mínimo siempre va primero.',
          paragraphs: [
            'Los valores NULL quedan siempre fuera de BETWEEN. Además, si invertís el orden (BETWEEN 500 AND 100), la condición >= 500 AND <= 100 es imposible y devuelve 0 filas.',
          ],
          examples: [
            {
              label: 'Invertido: devuelve 0 filas',
              sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio BETWEEN 500 AND 100;',
            },
            {
              label: 'BETWEEN combinado con AND',
              sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE precio BETWEEN 20 AND 100\n  AND stock > 100\nORDER BY stock DESC;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'between-reto-1',
          number: 1,
          title: 'Reto 1: Productos entre 500 y 1000',
          description:
            'Mostrá nombre y precio de productos cuyo precio esté entre 500 y 1000 (inclusive) usando BETWEEN, ordenados por precio.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá productos, WHERE precio BETWEEN 500 AND 1000 y ORDER BY precio.',
          structureSkeleton:
            'SELECT nombre, precio\nFROM ___\nWHERE precio BETWEEN ___ AND ___\nORDER BY ___;',
          solutionSql:
            'SELECT nombre, precio\nFROM productos\nWHERE precio BETWEEN 500 AND 1000\nORDER BY precio;',
          validate: validateBetweenReto1,
        },
        {
          id: 'between-reto-2',
          number: 2,
          title: 'Reto 2: Pedidos de todo noviembre',
          description:
            "Mostrá id, fecha_pedido, estado y total de los pedidos realizados durante noviembre de 2025 usando BETWEEN (incluyendo hasta 23:59:59) ordenados por fecha_pedido.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "Usá WHERE fecha_pedido BETWEEN '2025-11-01' AND '2025-11-30 23:59:59' ORDER BY fecha_pedido.",
          structureSkeleton:
            "SELECT id, fecha_pedido, estado, total\nFROM ___\nWHERE fecha_pedido BETWEEN '___' AND '___'\nORDER BY ___;",
          solutionSql:
            "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE fecha_pedido BETWEEN '2025-11-01' AND '2025-11-30 23:59:59'\nORDER BY fecha_pedido;",
          validate: validateBetweenReto2,
        },
        {
          id: 'between-reto-3',
          number: 3,
          title: 'Reto 3: Productos fuera del rango (NOT BETWEEN)',
          description:
            'Mostrá nombre y precio de los productos cuyo precio NO esté entre 50 y 1000, ordenados por precio.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá WHERE precio NOT BETWEEN 50 AND 1000 ORDER BY precio.',
          structureSkeleton:
            'SELECT nombre, precio\nFROM ___\nWHERE precio NOT BETWEEN ___ AND ___\nORDER BY ___;',
          solutionSql:
            'SELECT nombre, precio\nFROM productos\nWHERE precio NOT BETWEEN 50 AND 1000\nORDER BY precio;',
          validate: validateBetweenReto3,
        },
      ],
    },
  },
  {
    key: 'like',
    path: '/campus/leccion-5-7',
    aliasPath: '/leccion-5-7',
    code: '5.7',
    title: 'Lección 5.7 · LIKE',
    subtitle: 'Búsqueda de patrones con % y _',
    headerBadge: 'Operadores y Filtros · Lección 5.7',
    config: {
      lessonHeaderLabel: 'Lección 5.7 · LIKE',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.7 completada',
      defaultQuery: '-- Escribí tu consulta con LIKE acá\n',
      stepShortLabels: [
        'Comodín %',
        'Comodín _',
        'NOT LIKE y escape',
        'Rendimiento',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_7_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_7_completed',
      nextLesson: {
        label: 'Ir a Lección 5.8 · IS NULL',
        to: '/campus/leccion-5-8',
      },
      sections: [
        {
          id: 'comodin-porcentaje',
          number: '01',
          title: 'El comodín % (cero o más caracteres)',
          summary: 'Empieza por, termina por o contiene.',
          paragraphs: [
            'LIKE busca coincidencias parciales usando dos comodines: % (cero o más caracteres cualesquiera) y _ (exactamente un carácter).',
            "Por defecto, MySQL ignora mayúsculas y minúsculas al evaluar LIKE.",
          ],
          examples: [
            {
              label: 'Empieza por "Ca"',
              sql: "SELECT nombre, precio\nFROM productos\nWHERE nombre LIKE 'Ca%';",
            },
            {
              label: 'Termina por "@tienda.com"',
              sql: "SELECT nombre, email\nFROM empleados\nWHERE email LIKE '%@tienda.com';",
            },
            {
              label: 'Contiene "USB"',
              sql: "SELECT nombre, precio\nFROM productos\nWHERE nombre LIKE '%USB%';",
            },
          ],
        },
        {
          id: 'comodin-guion-bajo',
          number: '02',
          title: 'El comodín _ (exactamente un carácter)',
          summary: 'Controlá la longitud o posición exacta de una letra.',
          paragraphs: [
            'Cada guion bajo representa un único carácter. Podés combinar % y _ en el mismo patrón, por ejemplo \'_o%\' para textos cuya segunda letra sea "o".',
          ],
          examples: [
            {
              label: 'Teléfonos que empiezan por 61 y terminan en 8',
              sql: "SELECT nombre, telefono\nFROM clientes\nWHERE telefono LIKE '61%'\n  AND telefono LIKE '________8';",
            },
            {
              label: 'Categorías cuya segunda letra es "o"',
              sql: "SELECT nombre\nFROM categorias\nWHERE nombre LIKE '_o%';",
            },
          ],
        },
        {
          id: 'not-like-escape',
          number: '03',
          title: 'NOT LIKE y caracteres escapados',
          summary: 'Excluí patrones o buscá literales % y _.',
          paragraphs: [
            'NOT LIKE devuelve las filas que no coinciden con el patrón. Si necesitás buscar un % o _ literal, escapalo con barra invertida (\\% o \\_) o indicá ESCAPE \'!\'.',
          ],
          examples: [
            {
              label: 'Excluir directores con NOT LIKE',
              sql: "SELECT nombre, puesto\nFROM empleados\nWHERE puesto NOT LIKE '%Director%';",
            },
            {
              label: 'Buscar % literal con ESCAPE',
              sql: "SELECT nombre FROM productos WHERE nombre LIKE '%!%%' ESCAPE '!';",
            },
          ],
        },
        {
          id: 'like-rendimiento',
          number: '04',
          title: 'LIKE, índices y collation',
          summary: "Los patrones 'Ca%' usan índice; '%USB%' recorre toda la tabla.",
          paragraphs: [
            'Cuando el patrón empieza con %, MySQL no puede aprovechar un índice estándar y realiza un full table scan. En tablas muy grandes, para búsquedas de texto avanzadas conviene Full-Text (MATCH ... AGAINST).',
            'Si en Workbench necesitás distinguir mayúsculas de minúsculas, podés usar LIKE BINARY.',
          ],
          callout: {
            title: 'Tip de rendimiento',
            text: "Siempre que puedas, evitá empezar un LIKE con % en tablas de millones de filas.",
            tone: 'info',
          },
          examples: [
            {
              label: 'Múltiples comodines: al menos dos "a"',
              sql: "SELECT nombre, precio\nFROM productos\nWHERE nombre LIKE '%a%a%';",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'like-reto-1',
          number: 1,
          title: 'Reto 1: Productos que empiezan por "Ca"',
          description:
            "Mostrá nombre y precio de los productos cuyo nombre empiece por 'Ca' usando LIKE.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Usá productos y WHERE nombre LIKE 'Ca%'.",
          structureSkeleton: "SELECT nombre, precio\nFROM ___\nWHERE nombre LIKE '___';",
          solutionSql: "SELECT nombre, precio\nFROM productos\nWHERE nombre LIKE 'Ca%';",
          validate: validateLikeReto1,
        },
        {
          id: 'like-reto-2',
          number: 2,
          title: 'Reto 2: Productos que contienen "USB"',
          description:
            "Mostrá nombre y precio de los productos cuyo nombre contenga 'USB' en cualquier posición.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Envolvé USB con % a ambos lados: '%USB%'.",
          structureSkeleton: "SELECT nombre, precio\nFROM ___\nWHERE nombre LIKE '%___%';",
          solutionSql: "SELECT nombre, precio\nFROM productos\nWHERE nombre LIKE '%USB%';",
          validate: validateLikeReto2,
        },
        {
          id: 'like-reto-3',
          number: 3,
          title: 'Reto 3: Categorías con segunda letra "o"',
          description:
            "Mostrá el nombre de las categorías cuyo segundo carácter sea la letra 'o' combinando _ y %.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: "Usá categorias y WHERE nombre LIKE '_o%'.",
          structureSkeleton: "SELECT nombre\nFROM ___\nWHERE nombre LIKE '_o%';",
          solutionSql: "SELECT nombre\nFROM categorias\nWHERE nombre LIKE '_o%';",
          validate: validateLikeReto3,
        },
      ],
    },
  },
  {
    key: 'is-null',
    path: '/campus/leccion-5-8',
    aliasPath: '/leccion-5-8',
    code: '5.8',
    title: 'Lección 5.8 · IS NULL',
    subtitle: 'Trabajar correctamente con valores ausentes',
    headerBadge: 'Operadores y Filtros · Lección 5.8',
    config: {
      lessonHeaderLabel: 'Lección 5.8 · IS NULL',
      moduleSubtitle: 'Operadores y Filtros',
      completedTitle: 'Lección 5.8 completada',
      defaultQuery: '-- Escribí tu consulta con IS NULL acá\n',
      stepShortLabels: [
        'Por qué falla =',
        'IS NULL / NOT NULL',
        'Expresiones y COALESCE',
        'COUNT y <=>',
        'Resumen de reglas',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_5_8_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_5_8_completed',
      nextLesson: {
        label: 'Ir a Agrupación: 6.1 · GROUP BY',
        to: '/campus/leccion-6-1',
      },
      sections: [
        {
          id: 'porque-falla-igual-null',
          number: '01',
          title: 'Por qué NO funciona = NULL',
          summary: 'NULL significa "no hay dato": no es 0, ni vacío, ni FALSE.',
          paragraphs: [
            'En SQL, comparar cualquier cosa con NULL usando =, !=, < o > devuelve NULL (desconocido), nunca TRUE. Por eso WHERE telefono = NULL siempre devuelve 0 filas.',
          ],
          callout: {
            title: 'El error #1 de principiantes',
            text: 'Nunca escribas = NULL ni != NULL. Usá siempre IS NULL o IS NOT NULL.',
            tone: 'warning',
          },
          examples: [
            {
              label: 'Probá en vivo: devuelve 0 filas',
              sql: 'SELECT nombre, telefono\nFROM clientes\nWHERE telefono = NULL;',
            },
          ],
        },
        {
          id: 'is-null-y-not-null',
          number: '02',
          title: 'IS NULL e IS NOT NULL',
          summary: 'La forma correcta de encontrar o excluir valores nulos.',
          paragraphs: [
            'IS NULL devuelve TRUE solo cuando la columna no tiene dato. IS NOT NULL devuelve las filas que sí tienen algún valor (incluyendo 0 o cadena vacía).',
          ],
          examples: [
            {
              label: 'Clientes sin teléfono',
              sql: 'SELECT nombre, apellidos, telefono\nFROM clientes\nWHERE telefono IS NULL;',
            },
            {
              label: 'Categorías raíz (sin padre)',
              sql: 'SELECT nombre, categoria_padre_id\nFROM categorias\nWHERE categoria_padre_id IS NULL;',
            },
            {
              label: 'Empleados sin supervisor',
              sql: 'SELECT nombre, puesto, supervisor_id\nFROM empleados\nWHERE supervisor_id IS NULL;',
            },
          ],
        },
        {
          id: 'expresiones-coalesce',
          number: '03',
          title: 'NULL en expresiones, COALESCE e IFNULL',
          summary: 'Cualquier operación con NULL devuelve NULL; reemplazalo con COALESCE.',
          paragraphs: [
            '10 + NULL, 10 * NULL y CONCAT(\'hola\', NULL) devuelven NULL porque el valor desconocido "contagia" el resultado.',
            'COALESCE(a, b, ...) (estándar SQL) e IFNULL(a, b) (propio de MySQL) permiten mostrar un valor alternativo cuando el dato es nulo.',
          ],
          examples: [
            {
              label: 'Propagación de NULL en cálculos',
              sql: "SELECT\n  10 + NULL AS suma,\n  10 * NULL AS producto,\n  CONCAT('hola', NULL) AS texto;",
            },
            {
              label: 'Reemplazar NULL con COALESCE',
              sql: "SELECT\n  nombre,\n  COALESCE(telefono, 'Sin teléfono') AS contacto\nFROM clientes\nWHERE telefono IS NULL;",
            },
            {
              label: 'Alternativa IFNULL en MySQL',
              sql: "SELECT\n  nombre,\n  IFNULL(telefono, 'Sin teléfono') AS contacto\nFROM clientes\nWHERE telefono IS NULL;",
            },
          ],
        },
        {
          id: 'count-y-null-safe',
          number: '04',
          title: 'COUNT y operador null-safe (<=>)',
          summary: 'Las agregaciones ignoran NULL y <=> permite comparar nulos.',
          paragraphs: [
            'COUNT(*) cuenta todas las filas, mientras que COUNT(telefono) ignora los NULL.',
            'MySQL también ofrece <=>, un operador de igualdad seguro frente a NULL: NULL <=> NULL devuelve verdadero (1), mientras que NULL = NULL devuelve NULL.',
          ],
          examples: [
            {
              label: 'COUNT(*) vs COUNT(telefono)',
              sql: 'SELECT\n  COUNT(*) AS total_clientes,\n  COUNT(telefono) AS con_telefono\nFROM clientes;',
            },
            {
              label: 'Comparación normal vs null-safe (<=>)',
              sql: 'SELECT\n  NULL = NULL AS comparacion_normal,\n  NULL <=> NULL AS null_safe;',
            },
          ],
        },
        {
          id: 'resumen-reglas-null',
          number: '05',
          title: 'Resumen de reglas con NULL',
          summary: 'Cerramos Operadores y Filtros.',
          paragraphs: [
            '1) Comparaciones con =, !=, <, > dan NULL → usá IS NULL / IS NOT NULL.  2) Aritmética y CONCAT con NULL dan NULL.  3) Agregaciones ignoran NULL (excepto COUNT(*)).  4) COALESCE e IFNULL sustituyen nulos.',
            'Con esto completamos Operadores y Filtros. En la siguiente sección vas a explorar agrupación de datos: GROUP BY, HAVING y ROLLUP.',
          ],
          callout: {
            title: 'Sección completada',
            text: 'Ya dominás SELECT, WHERE, ORDER BY, LIMIT, DISTINCT, Alias, Comentarios y los 8 operadores de filtrado (AND, OR, NOT, IN, NOT IN, BETWEEN, LIKE e IS NULL).',
            tone: 'emerald',
          },
          examples: [
            {
              label: 'Todos los clientes con contacto formateado',
              sql: "SELECT nombre, COALESCE(telefono, 'Pendiente de cargar') AS telefono\nFROM clientes\nORDER BY nombre;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'is-null-reto-1',
          number: 1,
          title: 'Reto 1: Clientes sin teléfono',
          description:
            'Mostrá nombre, apellidos y telefono de los clientes que NO tienen teléfono cargado usando IS NULL.',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Usá clientes y WHERE telefono IS NULL (nunca = NULL).',
          structureSkeleton: 'SELECT nombre, apellidos, telefono\nFROM ___\nWHERE ___ IS NULL;',
          solutionSql: 'SELECT nombre, apellidos, telefono\nFROM clientes\nWHERE telefono IS NULL;',
          validate: validateIsNullReto1,
        },
        {
          id: 'is-null-reto-2',
          number: 2,
          title: 'Reto 2: Categorías raíz',
          description:
            'Mostrá nombre y categoria_padre_id de las categorías principales (las que no tienen categoría padre).',
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint: 'Consultá categorias y filtrá con WHERE categoria_padre_id IS NULL.',
          structureSkeleton: 'SELECT nombre, categoria_padre_id\nFROM ___\nWHERE ___ IS NULL;',
          solutionSql: 'SELECT nombre, categoria_padre_id\nFROM categorias\nWHERE categoria_padre_id IS NULL;',
          validate: validateIsNullReto2,
        },
        {
          id: 'is-null-reto-3',
          number: 3,
          title: 'Reto 3: Reemplazar NULL con COALESCE o IFNULL',
          description:
            "Mostrá nombre y COALESCE(telefono, 'Sin teléfono') AS contacto (o IFNULL) únicamente de los clientes con telefono IS NULL.",
          starterSql: '-- Escribí tu consulta acá\n',
          conceptualHint:
            "Usá clientes, COALESCE(telefono, 'Sin teléfono') AS contacto y WHERE telefono IS NULL.",
          structureSkeleton:
            "SELECT nombre, COALESCE(___, 'Sin teléfono') AS contacto\nFROM ___\nWHERE ___ IS NULL;",
          solutionSql:
            "SELECT nombre, COALESCE(telefono, 'Sin teléfono') AS contacto\nFROM clientes\nWHERE telefono IS NULL;",
          validate: validateIsNullReto3,
        },
      ],
    },
  },
];

export function getOperatorLesson(key: OperatorLessonKey): OperatorLessonMeta {
  const found = OPERATOR_LESSONS.find((l) => l.key === key);
  if (!found) {
    throw new Error(`Operator lesson not found: ${key}`);
  }
  return found;
}
