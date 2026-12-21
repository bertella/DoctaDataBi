import {
  validateOrderByReto1,
  validateOrderByReto2,
  validateOrderByReto3,
} from './challengeValidator';
import type { LessonChallenge, LessonSection } from './lesson41Content';

export const LESSON_43_DEFAULT_QUERY =
  '-- Escribí tu consulta con ORDER BY acá\n';

export const LESSON_43_STEP_SHORT_LABELS = [
  'Qué hace ORDER BY',
  'ASC y DESC',
  'Múltiples columnas',
  'Orden por texto',
  'Expresiones y alias',
  'No seleccionadas + WHERE',
  'NULL y orden',
  'Retos',
];

export const LESSON_43_SECTIONS: LessonSection[] = [
  {
    id: 'que-hace-order-by',
    number: '01',
    title: '¿Qué hace ORDER BY? y su sintaxis',
    summary: 'Garantizá el orden exacto de las filas en tus resultados.',
    paragraphs: [
      'Cuando ejecutás un SELECT sin especificar un orden, MySQL no garantiza en qué secuencia devuelve las filas: en la práctica suelen salir en el orden de inserción, pero eso puede cambiar según índices o actualizaciones. Si necesitás un orden específico, usá ORDER BY.',
      'La cláusula ORDER BY se escribe después del WHERE (si lo hay). Podés ordenar por una o varias columnas e indicar dirección ascendente (ASC) o descendente (DESC). Si no indicás dirección, MySQL usa ASC por defecto.',
    ],
    callout: {
      title: '¿Dónde va ORDER BY?',
      text: 'Siempre al final de la consulta básica: SELECT → FROM → WHERE (opcional) → ORDER BY.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Sintaxis general',
        sql: 'SELECT columnas\nFROM tabla\nWHERE condicion\nORDER BY columna1 [ASC | DESC], columna2 [ASC | DESC];',
        note: 'ASC es el valor por defecto si omitís la dirección.',
      },
    ],
  },
  {
    id: 'asc-y-desc',
    number: '02',
    title: 'Orden ascendente y descendente',
    summary: 'Ordená precios de menor a mayor (ASC) o de mayor a menor (DESC).',
    paragraphs: [
      'Sin indicar ASC ni DESC, MySQL ordena de forma ascendente (ASC): los valores más bajos aparecen primero. Cuando varias filas empatan en el mismo valor, su orden relativo entre sí no está garantizado.',
      'Para invertir el orden y ver primero los valores más altos, agregá DESC (de “descending”) al final de la columna.',
    ],
    callout: {
      title: 'Empates en la ordenación',
      text: 'Si dos productos tienen exactamente el mismo precio, MySQL puede mostrar cualquiera primero salvo que agregues una segunda columna de desempate en el ORDER BY.',
      tone: 'info',
    },
    examples: [
      {
        label: 'Ascendente por defecto (más baratos primero)',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY precio;',
      },
      {
        label: 'Descendente (más caros primero)',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY precio DESC;',
      },
    ],
  },
  {
    id: 'multiples-columnas',
    number: '03',
    title: 'Ordenar por múltiples columnas',
    summary: 'Usá una segunda columna para desempatar valores iguales.',
    paragraphs: [
      'Cuando ordenás por varias columnas separadas por coma, MySQL aplica el orden de izquierda a derecha: primero ordena por la primera columna y, cuando hay empates, usa la segunda para desempatar.',
      'Cada columna puede tener su propia dirección. En el ejemplo de empleados, salario va de mayor a menor (DESC) y ante empates como Daniel/Patricia (32000) o Inés/Marcos (26000), MySQL desempata alfabéticamente por nombre (ASC).',
    ],
    examples: [
      {
        label: 'Salario DESC y desempate por nombre ASC',
        sql: 'SELECT nombre, puesto, salario\nFROM empleados\nORDER BY salario DESC, nombre ASC;',
        note: 'Verificá cómo Daniel queda antes que Patricia e Inés antes que Marcos.',
      },
    ],
  },
  {
    id: 'ordenar-por-texto',
    number: '04',
    title: 'Ordenar por texto',
    summary: 'Orden alfabético según la collation de MySQL.',
    paragraphs: [
      'Cuando ordenás por una columna de texto, MySQL aplica un orden alfabético según la collation configurada. Con la collation por defecto (utf8mb4_0900_ai_ci), el orden no distingue mayúsculas, minúsculas ni acentos.',
      'Si dos clientes comparten la misma ciudad (como Barcelona), su orden entre sí no está garantizado a menos que sumes una segunda columna de ordenación (por ejemplo, ORDER BY ciudad, nombre).',
    ],
    examples: [
      {
        label: 'Clientes ordenados por ciudad',
        sql: 'SELECT nombre, ciudad\nFROM clientes\nORDER BY ciudad;',
      },
    ],
  },
  {
    id: 'expresiones-alias-posicion',
    number: '05',
    title: 'Expresiones, alias y posición ordinal',
    summary: 'En ORDER BY sí podés usar alias del SELECT.',
    paragraphs: [
      'Podés ordenar por el resultado de una expresión (como precio * stock DESC). A diferencia del WHERE, en ORDER BY sí podés usar alias definidos en el SELECT porque MySQL procesa el ORDER BY después del SELECT.',
      'También existe la posición ordinal (ORDER BY 2 DESC se refiere a la segunda columna del SELECT). Usala solo para pruebas rápidas en terminal: en código real es preferible escribir el nombre o alias para evitar errores si alguien reordena columnas.',
    ],
    callout: {
      title: '¿Por qué ahora sí funciona el alias?',
      text: 'En la Lección 4.2 vimos que WHERE corre antes que SELECT. ORDER BY corre al final de todo, así que los alias como valor_inventario ya existen y son totalmente válidos.',
      tone: 'emerald',
    },
    examples: [
      {
        label: 'Ordenar por expresión',
        sql: 'SELECT nombre, precio, stock, precio * stock AS valor_inventario\nFROM productos\nORDER BY precio * stock DESC;',
      },
      {
        label: 'Ordenar por alias (más legible)',
        sql: 'SELECT nombre, precio * stock AS valor_inventario\nFROM productos\nORDER BY valor_inventario DESC;',
      },
      {
        label: 'Ordenar por posición ordinal',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY 2 DESC;',
        note: 'El 2 apunta a precio. Evitalo en código de producción.',
      },
    ],
  },
  {
    id: 'no-seleccionadas-y-where',
    number: '06',
    title: 'Columna no seleccionada y ORDER BY con WHERE',
    summary: 'Ordená por cualquier columna y combiná filtrado + orden.',
    paragraphs: [
      'MySQL te deja ordenar por una columna que no aparece en el SELECT (por ejemplo, mostrar nombre y precio ordenados por stock DESC). El motor accede a la tabla completa antes de armar la salida.',
      'Cuando combinás WHERE y ORDER BY, primero se filtran las filas que cumplen la condición y después se ordenan únicamente las que quedaron.',
    ],
    examples: [
      {
        label: 'Ordenar por una columna que no se muestra',
        sql: 'SELECT nombre, precio\nFROM productos\nORDER BY stock DESC;',
      },
      {
        label: 'Combinar WHERE y ORDER BY',
        sql: 'SELECT nombre, precio, stock\nFROM productos\nWHERE precio < 50\nORDER BY precio DESC;',
        note: 'Primero filtra los productos menores a 50 y después los ordena de mayor a menor.',
      },
    ],
  },
  {
    id: 'valores-null-y-orden',
    number: '07',
    title: 'Valores NULL y orden de procesamiento',
    summary: 'Cómo ordena MySQL los NULL y el flujo completo de una consulta.',
    paragraphs: [
      'MySQL trata los valores NULL como los más bajos posibles: con ASC aparecen primero y con DESC aparecen al final. Si querés que los NULL queden al final en un orden ascendente, usá el truco ORDER BY telefono IS NULL, telefono ASC (IS NULL devuelve 1 para los NULL y 0 para los demás).',
      'El orden completo en que MySQL procesa las cláusulas vistas hasta acá es: 1° FROM (identifica la tabla) → 2° WHERE (filtra filas) → 3° SELECT (evalúa expresiones y alias) → 4° ORDER BY (ordena el resultado final).',
    ],
    callout: {
      title: 'Dataset del simulador',
      text: 'En clientes del simulador sumamos dos registros reales con teléfono NULL (Paula y Marta) para que puedas comprobar en vivo cómo funciona telefono IS NULL.',
      tone: 'info',
    },
    examples: [
      {
        label: 'NULL primero en ASC',
        sql: 'SELECT nombre, telefono\nFROM clientes\nORDER BY telefono ASC;',
      },
      {
        label: 'Mandar los NULL al final en ASC',
        sql: 'SELECT nombre, telefono\nFROM clientes\nORDER BY telefono IS NULL, telefono ASC;',
      },
    ],
  },
];

export const LESSON_43_CHALLENGES: LessonChallenge[] = [
  {
    id: 'orderby-reto-1-desc',
    number: 1,
    title: 'Reto 1: Productos más caros primero',
    description:
      'Mostrá nombre y precio de la tabla productos ordenados de mayor a menor por precio (usando DESC).',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Usá la tabla productos, elegí nombre y precio en ese orden, y agregá ORDER BY precio DESC al final.',
    structureSkeleton: 'SELECT ___, ___\nFROM ___\nORDER BY ___ ___;',
    solutionSql: 'SELECT nombre, precio\nFROM productos\nORDER BY precio DESC;',
    validate: validateOrderByReto1,
  },
  {
    id: 'orderby-reto-2-multi',
    number: 2,
    title: 'Reto 2: Orden multinivel en empleados',
    description:
      'Listá nombre, puesto y salario de la tabla empleados ordenados por salario de mayor a menor y, en caso de empate, por nombre alfabéticamente (A–Z).',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Trabajás sobre empleados. Separá dos criterios en ORDER BY con una coma: primero salario DESC y después nombre ASC.',
    structureSkeleton:
      'SELECT ___, ___, ___\nFROM ___\nORDER BY ___ ___, ___ ___;',
    solutionSql:
      'SELECT nombre, puesto, salario\nFROM empleados\nORDER BY salario DESC, nombre ASC;',
    validate: validateOrderByReto2,
  },
  {
    id: 'orderby-reto-3-alias',
    number: 3,
    title: 'Reto 3: Ordenar por alias calculado',
    description:
      'Mostrá nombre y precio * stock con alias valor_inventario de la tabla productos, ordenados de mayor a menor por valor_inventario.',
    starterSql: '-- Escribí tu consulta acá\n',
    conceptualHint:
      'Como ORDER BY corre después de SELECT, podés definir precio * stock AS valor_inventario y luego escribir ORDER BY valor_inventario DESC.',
    structureSkeleton:
      'SELECT ___, ___ * ___ AS ___\nFROM ___\nORDER BY ___ ___;',
    solutionSql:
      'SELECT nombre, precio * stock AS valor_inventario\nFROM productos\nORDER BY valor_inventario DESC;',
    validate: validateOrderByReto3,
  },
];
