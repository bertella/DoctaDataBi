import {
  validateWhereReto1,
  validateWhereReto2,
  validateWhereReto3,
} from './challengeValidator';
import type { LessonChallenge, LessonSection } from './lesson41Content';

export const LESSON_42_DEFAULT_QUERY = '-- Escribí tu consulta con WHERE acá\n';

export const LESSON_42_STEP_SHORT_LABELS = [
  'Qué hace WHERE',
  'Operadores',
  'Igual y distinto',
  'Numéricos',
  'Fechas y ENUM',
  'AND y OR',
  'Expresiones y orden',
  'Retos',
];

export const LESSON_42_SECTIONS: LessonSection[] = [
  {
    id: 'que-hace-where',
    number: '01',
    title: '¿Qué hace WHERE? y su sintaxis',
    summary: 'Filtra qué filas se devuelven según una condición.',
    paragraphs: [
      'La cláusula WHERE filtra las filas que devuelve una consulta. Sin WHERE, el SELECT trae todas las filas de la tabla. Con WHERE, solo devuelve las filas que cumplen la condición que especifiques.',
      'MySQL evalúa la condición del WHERE para cada fila: si es verdadera, la fila entra en el resultado; si es falsa o NULL, se descarta. Este paso ocurre antes del SELECT, así que WHERE trabaja sobre las columnas reales de la tabla y no sobre alias definidos en el SELECT.',
    ],
    callout: {
      title: 'Regla clave de lectura',
      text: 'Leé la consulta así: “De la tabla productos (FROM), quedate solo con las filas que cumplan la condición (WHERE) y recién después mostrame estas columnas (SELECT)”.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Sintaxis general',
        sql: 'SELECT columnas\nFROM tabla\nWHERE condicion;',
        note: 'WHERE siempre se escribe después de FROM.',
      },
      {
        label: 'Ejemplo rápido para probar',
        sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio > 1000;',
      },
    ],
  },
  {
    id: 'operadores-de-comparacion',
    number: '02',
    title: 'Operadores de comparación',
    summary: 'La base de cualquier condición dentro de WHERE.',
    paragraphs: [
      'Los operadores de comparación te permiten evaluar si cada valor coincide, es distinto o supera un límite. MySQL soporta estos seis operadores principales:',
    ],
    table: {
      headers: ['Operador', 'Significado'],
      rows: [
        ['=', 'Igual a'],
        ['!= o <>', 'Distinto de'],
        ['>', 'Mayor que'],
        ['>=', 'Mayor o igual que'],
        ['<', 'Menor que'],
        ['<=', 'Menor o igual que'],
      ],
    },
    callout: {
      title: '!= vs <>',
      text: 'Ambos significan exactamente lo mismo (“distinto de”). En el día a día suele usarse !=, mientras que <> es la forma definida por el estándar SQL.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Comparar un número exacto',
        sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id = 6;',
      },
    ],
  },
  {
    id: 'igualdad-y-desigualdad',
    number: '03',
    title: 'Filtrar por igualdad y desigualdad',
    summary: 'Usá = para coincidencias exactas y != o <> para excluir valores.',
    paragraphs: [
      'El operador = compara si un valor es exactamente igual a otro. Con texto, MySQL no distingue mayúsculas de minúsculas por defecto (por ejemplo, ciudad = \'madrid\' también encuentra \'Madrid\').',
      'El operador != (o <>) excluye las filas que coinciden con ese valor. También podés usarlo sobre una consulta que combine tablas con JOIN (como pedidos y clientes).',
    ],
    callout: {
      title: 'Nota sobre el dataset del simulador',
      text: 'En el simulador usamos una muestra liviana de tienda_mysql (11 productos, 7 clientes y 10 pedidos). En tu MySQL Workbench local con el script completo vas a ver los 30 productos, 20 clientes y 25 pedidos.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Igualdad numérica (Smartphones)',
        sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id = 6;',
        note: 'Devuelve los 4 smartphones cargados en productos.',
      },
      {
        label: 'Igualdad con texto (clientes de Madrid)',
        sql: "SELECT nombre, apellidos, ciudad\nFROM clientes\nWHERE ciudad = 'Madrid';",
        note: 'Sin distinguir mayúsculas/minúsculas por defecto.',
      },
      {
        label: 'Desigualdad excluyendo cancelados',
        sql: "SELECT nombre, estado, total\nFROM pedidos p\nJOIN clientes c ON p.cliente_id = c.id\nWHERE estado != 'cancelado';",
        note: 'También podés escribir estado <> \'cancelado\'.',
      },
    ],
  },
  {
    id: 'comparaciones-numericas',
    number: '04',
    title: 'Comparación numérica (>, >=, <, <=)',
    summary: 'Ideal para filtrar precios, cantidades y límites de stock.',
    paragraphs: [
      'Los operadores >, >=, < y <= comparan valores numéricos. La diferencia clave está en si incluyen o no el valor límite.',
      'Por ejemplo, WHERE stock < 20 excluye los productos con exactamente 20 unidades, mientras que WHERE stock <= 20 sí los incluye.',
    ],
    callout: {
      title: 'Cuidado con los valores límite',
      text: 'Antes de escribir < o <= (o > vs >=), pensá si el valor exacto tiene que entrar en tu reporte. Esa pequeña diferencia suele cambiar el resultado en pedidos con stock justo o precios redondos.',
      tone: 'warning',
    },
    examples: [
      {
        label: 'Productos con precio mayor a 500',
        sql: 'SELECT nombre, precio\nFROM productos\nWHERE precio > 500;',
      },
      {
        label: 'Productos con stock bajo (< 20)',
        sql: 'SELECT nombre, stock\nFROM productos\nWHERE stock < 20;',
        note: 'Probá cambiar < por <= para notar cómo se incluye el límite.',
      },
    ],
  },
  {
    id: 'fechas-y-enum',
    number: '05',
    title: 'Filtrar por fechas y valores ENUM',
    summary: 'Compará fechas en formato YYYY-MM-DD y estados de pedido.',
    paragraphs: [
      'Las fechas se escriben entre comillas simples con formato \'YYYY-MM-DD\' y MySQL las compara cronológicamente. Como fecha_pedido es de tipo DATETIME (incluye hora), para buscar un día concreto conviene usar un rango con >= y < en lugar de =.',
      'La columna estado en pedidos es de tipo ENUM (pendiente, procesando, enviado, entregado o cancelado), así que podés filtrar directamente por cualquiera de sus valores con =.',
    ],
    callout: {
      title: '¿Por qué usar un rango para un solo día?',
      text: "Si escribís WHERE fecha_pedido = '2025-11-10', MySQL solo busca pedidos hechos exactamente a las 00:00:00. Con >= '2025-11-10' AND fecha_pedido < '2025-11-11' capturás todo el día sin importar la hora.",
      tone: 'warning',
    },
    examples: [
      {
        label: 'Pedidos desde el 1 de diciembre de 2025',
        sql: "SELECT id, fecha_pedido, estado, total\nFROM pedidos\nWHERE fecha_pedido >= '2025-12-01';",
      },
      {
        label: 'Pedidos de un día concreto (rango DATETIME)',
        sql: "SELECT id, fecha_pedido, total\nFROM pedidos\nWHERE fecha_pedido >= '2025-11-10'\n  AND fecha_pedido < '2025-11-11';",
      },
      {
        label: 'Filtrar pedidos por estado (ENUM)',
        sql: "SELECT id, cliente_id, fecha_pedido, total\nFROM pedidos\nWHERE estado = 'pendiente';",
      },
    ],
  },
  {
    id: 'combinar-condiciones',
    number: '06',
    title: 'Combinar condiciones con AND y OR',
    summary: 'Uní dos o más criterios en un mismo WHERE.',
    paragraphs: [
      'Con AND, ambas condiciones deben ser verdaderas al mismo tiempo para que la fila aparezca en el resultado.',
      'Con OR, alcanza con que al menos una de las condiciones sea verdadera. Lo podés probar ahora mismo con las tablas productos y empleados.',
    ],
    callout: {
      title: 'Adelanto del próximo tema',
      text: 'Cuando mezcles AND y OR en la misma consulta, usá paréntesis para dejar claro qué se evalúa primero. Lo vamos a profundizar en la sección de operadores.',
      tone: 'info',
    },
    examples: [
      {
        label: 'AND: se deben cumplir las dos condiciones',
        sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE precio > 100\n  AND stock > 50;',
        note: 'En el simulador devuelve Samsung Galaxy S24 y Xiaomi 14.',
      },
      {
        label: 'OR: basta con que se cumpla una',
        sql: "SELECT nombre, puesto, salario\nFROM empleados\nWHERE puesto = 'Vendedor'\n   OR puesto = 'Vendedora';",
        note: 'Devuelve Daniel y Patricia (32000.00 cada uno).',
      },
    ],
  },
  {
    id: 'expresiones-y-orden',
    number: '07',
    title: 'Expresiones en WHERE y orden de procesamiento',
    summary: 'Por qué no podés usar alias del SELECT dentro del WHERE.',
    paragraphs: [
      'En el WHERE podés escribir expresiones aritméticas igual que en el SELECT (por ejemplo, WHERE precio * stock > 50000). Pero no podés usar el alias valor_inventario dentro del WHERE porque MySQL ejecuta las cláusulas en este orden interno: 1° FROM (ubica la tabla), 2° WHERE (filtra filas) y 3° SELECT (calcula alias y elige columnas).',
      'Por eso, cuando el WHERE se ejecuta, los alias del SELECT todavía no existen: si probás WHERE valor_inventario > 50000 vas a ver un error de columna desconocida. En las próximas lecciones vas a sumar ORDER BY para ordenar resultados y LIMIT para limitar cuántas filas mostrar.',
    ],
    callout: {
      title: 'Orden interno de MySQL',
      text: '1° FROM → abre la tabla.  2° WHERE → descarta filas.  3° SELECT → evalúa alias y arma las columnas finales.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Repetir la expresión en WHERE',
        sql: 'SELECT nombre, precio, stock, precio * stock AS valor_inventario\nFROM productos\nWHERE precio * stock > 50000;',
        note: 'Devuelve iPhone 15 Pro (58499.55) y Samsung Galaxy S24 (55799.38).',
      },
      {
        label: 'Probá el error común a propósito',
        sql: 'SELECT nombre, precio * stock AS valor_inventario\nFROM productos\nWHERE valor_inventario > 50000;',
        note: 'El simulador te explica por qué el alias no existe todavía en el WHERE.',
      },
    ],
  },
];

export const LESSON_42_CHALLENGES: LessonChallenge[] = [
  {
    id: 'where-reto-1-igualdad',
    number: 1,
    title: 'Reto 1: Filtrar Smartphones con WHERE =',
    description:
      'Mostrá nombre, precio y stock de la tabla productos únicamente para los artículos de la categoría 6 (categoria_id = 6).',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Usá la tabla productos, elegí las columnas nombre, precio y stock en ese orden, y filtrá con WHERE usando el operador = sobre categoria_id.',
    structureSkeleton: 'SELECT ___, ___, ___\nFROM ___\nWHERE ___ = ___;',
    solutionSql:
      'SELECT nombre, precio, stock\nFROM productos\nWHERE categoria_id = 6;',
    validate: validateWhereReto1,
  },
  {
    id: 'where-reto-2-and',
    number: 2,
    title: 'Reto 2: Combinar condiciones con AND',
    description:
      'Listá nombre, precio y stock de la tabla productos donde precio sea mayor a 100 AND stock sea mayor a 50.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Trabajás sobre la tabla productos. Pedí nombre, precio y stock y combiná dos comparaciones con > unidas por AND dentro del WHERE.',
    structureSkeleton:
      'SELECT ___, ___, ___\nFROM ___\nWHERE ___ > ___\n  AND ___ > ___;',
    solutionSql:
      'SELECT nombre, precio, stock\nFROM productos\nWHERE precio > 100\n  AND stock > 50;',
    validate: validateWhereReto2,
  },
  {
    id: 'where-reto-3-expresion',
    number: 3,
    title: 'Reto 3: Expresión en WHERE con alias',
    description:
      'Mostrá nombre, precio, stock y precio * stock con alias valor_inventario de la tabla productos, filtrando solo aquellos cuyo valor de inventario (precio * stock) sea mayor a 50000.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Recordá el orden FROM → WHERE → SELECT: calculá precio * stock AS valor_inventario en el SELECT y repetí la expresión precio * stock > 50000 en el WHERE (sin usar el alias en el WHERE).',
    structureSkeleton:
      'SELECT ___, ___, ___, ___ * ___ AS ___\nFROM ___\nWHERE ___ * ___ > ___;',
    solutionSql:
      'SELECT nombre, precio, stock, precio * stock AS valor_inventario\nFROM productos\nWHERE precio * stock > 50000;',
    validate: validateWhereReto3,
  },
];
