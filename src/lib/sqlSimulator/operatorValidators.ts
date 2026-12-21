import {
  TIENDA_CATEGORIAS,
  TIENDA_CLIENTES,
  TIENDA_EMPLEADOS,
  TIENDA_PEDIDOS,
  TIENDA_PRODUCTOS,
  type SqlPrimitive,
  type SqlRow,
  type TableName,
} from './tiendaDataset';
import type { SqlExecutionResult } from './sqlEngine';
import {
  extractFromTable,
  normalizeSqlForChecks,
  type ChallengeCheckItem,
  type ChallengeValidationResult,
} from './challengeValidator';

interface RequiredPattern {
  label: string;
  regex: RegExp;
  failMsg: string;
}

interface OperatorValidatorSpec {
  table: TableName;
  expectedColumns: string[];
  requiredPatterns: RequiredPattern[];
  getExpectedRows: () => SqlRow[];
  orderMatters?: boolean;
  successFeedback: string;
  failRowsMsg: string;
  emptyExecHint: string;
  numericTolerance?: number;
}

function valuesEqual(a: SqlPrimitive | undefined, b: SqlPrimitive | undefined, tolerance: number): boolean {
  if (a === null || a === undefined || b === null || b === undefined) {
    return (a ?? null) === (b ?? null);
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= tolerance;
  }
  const numA = Number(a);
  const numB = Number(b);
  if (
    typeof a !== 'boolean' &&
    typeof b !== 'boolean' &&
    String(a).trim() !== '' &&
    String(b).trim() !== '' &&
    !Number.isNaN(numA) &&
    !Number.isNaN(numB)
  ) {
    return Math.abs(numA - numB) <= tolerance;
  }
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

function canonicalRowKey(row: SqlRow, columns: string[], tolerance: number): string {
  return columns
    .map((col) => {
      const val = row[col];
      if (val === null || val === undefined) return 'N';
      if (typeof val === 'number') {
        const scaled = tolerance > 0 ? Math.round(val / tolerance) : val;
        return `D:${scaled}`;
      }
      return `S:${String(val).trim().toLowerCase()}`;
    })
    .join('\u0001');
}

function makeFail(
  checks: ChallengeCheckItem[],
  feedback: string,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const nextAttempts = priorFailedAttempts + 1;
  const baseLevel: 1 | 2 | 3 = nextAttempts >= 2 ? 3 : 1;
  return {
    passed: false,
    checks,
    feedback,
    hintLevel: baseLevel === 1 && checks.filter((c) => c.ok).length >= 2 ? 2 : baseLevel,
  };
}

function createOperatorValidator(spec: OperatorValidatorSpec) {
  const tolerance = spec.numericTolerance ?? 0.01;

  return (
    rawSql: string,
    execResult: SqlExecutionResult,
    priorFailedAttempts: number
  ): ChallengeValidationResult => {
    const normalized = normalizeSqlForChecks(rawSql);
    const fromTable = extractFromTable(normalized);
    const isSelectOk = execResult.ok && execResult.kind === 'rows';
    const isTableOk = fromTable === spec.table;

    const patternResults = spec.requiredPatterns.map((p) => ({
      ...p,
      ok: p.regex.test(normalized),
    }));

    if (!isSelectOk) {
      return makeFail(
        [
          { label: 'Consulta SELECT válida', ok: false },
          { label: `Tabla correcta (${spec.table})`, ok: isTableOk },
          ...patternResults.map((p) => ({ label: p.label, ok: p.ok })),
          { label: 'Columnas y filas esperadas', ok: false },
        ],
        !execResult.ok ? execResult.error : spec.emptyExecHint,
        priorFailedAttempts
      );
    }

    const lowerCols = execResult.columns.map((c) => c.toLowerCase());
    const hasCols =
      lowerCols.length === spec.expectedColumns.length &&
      spec.expectedColumns.every((c, idx) => lowerCols[idx] === c);

    const expectedRows = spec.getExpectedRows();
    let rowsMatch = false;

    if (hasCols && execResult.rows.length === expectedRows.length) {
      if (spec.orderMatters) {
        rowsMatch = expectedRows.every((expRow, idx) => {
          const actualRow = execResult.rows[idx];
          return spec.expectedColumns.every((col, cIdx) =>
            valuesEqual(actualRow?.[execResult.columns[cIdx]], expRow[col], tolerance)
          );
        });
      } else {
        const expectedKeys = expectedRows
          .map((r) => canonicalRowKey(r, spec.expectedColumns, tolerance))
          .sort();
        const actualKeys = execResult.rows
          .map((r) => {
            const normalizedRow: SqlRow = {};
            spec.expectedColumns.forEach((col, cIdx) => {
              normalizedRow[col] = r[execResult.columns[cIdx]];
            });
            return canonicalRowKey(normalizedRow, spec.expectedColumns, tolerance);
          })
          .sort();
        rowsMatch = expectedKeys.every((k, idx) => actualKeys[idx] === k);
      }
    }

    const checks: ChallengeCheckItem[] = [
      { label: 'Consulta SELECT válida', ok: true },
      { label: `Tabla correcta (${spec.table})`, ok: isTableOk },
      ...patternResults.map((p) => ({ label: p.label, ok: p.ok })),
      { label: 'Columnas y filas esperadas', ok: rowsMatch },
    ];

    if (!isTableOk) {
      return makeFail(
        checks,
        fromTable
          ? `Consultaste "${fromTable}", pero este reto trabaja con "${spec.table}".`
          : `Falta indicar FROM ${spec.table}.`,
        priorFailedAttempts
      );
    }

    const firstFailedPattern = patternResults.find((p) => !p.ok);
    if (firstFailedPattern) {
      return makeFail(checks, firstFailedPattern.failMsg, priorFailedAttempts);
    }

    if (!hasCols) {
      return makeFail(
        checks,
        `Mostrá exactamente ${spec.expectedColumns.join(', ')} en ese orden (actuales: ${execResult.columns.join(', ')}).`,
        priorFailedAttempts
      );
    }

    if (!rowsMatch) {
      return makeFail(checks, spec.failRowsMsg, priorFailedAttempts);
    }

    return {
      passed: true,
      checks,
      feedback: spec.successFeedback,
    };
  };
}

// ---------------------------------------------------------------------------
// 5.1 AND
// ---------------------------------------------------------------------------
export const validateAndReto1 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio', 'stock'],
  requiredPatterns: [
    { label: 'Usa el operador AND', regex: /\band\b/i, failMsg: 'Combiná ambas condiciones con el operador AND.' },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => p.categoria_id === 6 && p.precio < 800).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
      stock: p.stock,
    })),
  successFeedback: '¡Excelente! Filtraste los smartphones (categoría 6) con precio menor a 800 usando AND.',
  failRowsMsg: 'No coinciden las filas. Verificá categoria_id = 6 AND precio < 800.',
  emptyExecHint: 'Escribí SELECT nombre, precio, stock FROM productos WHERE categoria_id = 6 AND precio < 800;',
});

export const validateAndReto2 = createOperatorValidator({
  table: 'pedidos',
  expectedColumns: ['id', 'fecha_pedido', 'estado', 'total'],
  requiredPatterns: [
    { label: 'Usa al menos dos AND', regex: /\band\b[\s\S]*\band\b/i, failMsg: 'Encadená las tres condiciones usando dos operadores AND.' },
  ],
  getExpectedRows: () =>
    TIENDA_PEDIDOS.filter(
      (p) => p.estado === 'entregado' && p.total > 500 && p.fecha_pedido >= '2025-10-01'
    ).map((p) => ({
      id: p.id,
      fecha_pedido: p.fecha_pedido,
      estado: p.estado,
      total: p.total,
    })),
  successFeedback: '¡Muy bien! Combinaste texto, número y fecha con AND para filtrar los pedidos exactos.',
  failRowsMsg: "Revisá las 3 condiciones: estado = 'entregado', total > 500 y fecha_pedido >= '2025-10-01'.",
  emptyExecHint: "Combiná estado = 'entregado' AND total > 500 AND fecha_pedido >= '2025-10-01'.",
});

export const validateAndReto3 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio', 'categoria_id'],
  requiredPatterns: [
    { label: 'Usa paréntesis para agrupar OR', regex: /\([\s\S]*\bor\b[\s\S]*\)/i, failMsg: 'Envolvé las condiciones OR entre paréntesis para que AND no se evalúe antes.' },
    { label: 'Usa AND después del grupo', regex: /\)\s*and\b|\band\s*\(/i, failMsg: 'Combiná el grupo entre paréntesis con AND precio > 1500.' },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter(
      (p) => (p.categoria_id === 6 || p.categoria_id === 7) && p.precio > 1500
    ).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
      categoria_id: p.categoria_id,
    })),
  successFeedback: '¡Impecable! Usar paréntesis con AND y OR evitó el error clásico de precedencia.',
  failRowsMsg: 'Revisá la agrupación: (categoria_id = 6 OR categoria_id = 7) AND precio > 1500.',
  emptyExecHint: 'Probá agrupar con paréntesis: WHERE (categoria_id = 6 OR categoria_id = 7) AND precio > 1500;',
});

// ---------------------------------------------------------------------------
// 5.2 OR
// ---------------------------------------------------------------------------
export const validateOrReto1 = createOperatorValidator({
  table: 'pedidos',
  expectedColumns: ['id', 'fecha_pedido', 'estado', 'total'],
  requiredPatterns: [
    { label: 'Usa el operador OR', regex: /\bor\b/i, failMsg: 'Combiná ambos estados usando el operador OR.' },
  ],
  getExpectedRows: () =>
    TIENDA_PEDIDOS.filter((p) => p.estado === 'pendiente' || p.estado === 'procesando').map((p) => ({
      id: p.id,
      fecha_pedido: p.fecha_pedido,
      estado: p.estado,
      total: p.total,
    })),
  successFeedback: '¡Excelente! Obtuviste todos los pedidos pendientes o en proceso con OR.',
  failRowsMsg: "Revisá las condiciones: estado = 'pendiente' OR estado = 'procesando'.",
  emptyExecHint: "Filtrá con WHERE estado = 'pendiente' OR estado = 'procesando';",
});

export const validateOrReto2 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio', 'stock'],
  requiredPatterns: [
    { label: 'Usa el operador OR', regex: /\bor\b/i, failMsg: 'Usá OR para aceptar productos caros o con mucho stock.' },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => p.precio > 1500 || p.stock > 200).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
      stock: p.stock,
    })),
  successFeedback: '¡Muy bien! Combinaste criterios sobre dos columnas distintas usando OR.',
  failRowsMsg: 'Verificá que sea precio > 1500 OR stock > 200.',
  emptyExecHint: 'Escribí WHERE precio > 1500 OR stock > 200;',
});

export const validateOrReto3 = createOperatorValidator({
  table: 'clientes',
  expectedColumns: ['nombre', 'ciudad'],
  requiredPatterns: [
    { label: 'Usa dos operadores OR', regex: /\bor\b[\s\S]*\bor\b/i, failMsg: 'Encadená las tres ciudades con dos operadores OR.' },
  ],
  getExpectedRows: () =>
    TIENDA_CLIENTES.filter((c) => ['Madrid', 'Barcelona', 'Sevilla'].includes(c.ciudad)).map((c) => ({
      nombre: c.nombre,
      ciudad: c.ciudad,
    })),
  successFeedback: '¡Perfecto! Listaste clientes de las tres ciudades usando OR (en breve vas a simplificar esto con IN).',
  failRowsMsg: "Revisá las ciudades: 'Madrid', 'Barcelona' y 'Sevilla' unidas con OR.",
  emptyExecHint: "Usá WHERE ciudad = 'Madrid' OR ciudad = 'Barcelona' OR ciudad = 'Sevilla';",
});

// ---------------------------------------------------------------------------
// 5.3 NOT
// ---------------------------------------------------------------------------
export const validateNotReto1 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio'],
  requiredPatterns: [
    { label: 'Usa el operador NOT', regex: /\bnot\b/i, failMsg: 'Negá la condición usando explícitamente la palabra clave NOT.' },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => p.categoria_id !== 6).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
    })),
  successFeedback: '¡Excelente! Excluiste los smartphones negando categoria_id = 6 con NOT.',
  failRowsMsg: 'Revisá que estés excluyendo la categoría 6 con WHERE NOT categoria_id = 6.',
  emptyExecHint: 'Escribí WHERE NOT categoria_id = 6;',
});

export const validateNotReto2 = createOperatorValidator({
  table: 'empleados',
  expectedColumns: ['nombre', 'puesto'],
  requiredPatterns: [
    { label: 'Usa NOT LIKE', regex: /\bnot\s+like\b/i, failMsg: "Usá NOT LIKE '%Almacén%' para excluir al equipo de almacén." },
  ],
  getExpectedRows: () =>
    TIENDA_EMPLEADOS.filter((e) => !e.puesto.toLowerCase().includes('almacén')).map((e) => ({
      nombre: e.nombre,
      puesto: e.puesto,
    })),
  successFeedback: '¡Muy bien! Usaste NOT LIKE para excluir todos los puestos que contienen "Almacén".',
  failRowsMsg: "Revisá el patrón: WHERE puesto NOT LIKE '%Almacén%' (con tilde en la é).",
  emptyExecHint: "Probá WHERE puesto NOT LIKE '%Almacén%';",
});

export const validateNotReto3 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio', 'stock'],
  requiredPatterns: [
    { label: 'Usa NOT con paréntesis', regex: /\bnot\s*\([\s\S]*\band\b[\s\S]*\)/i, failMsg: 'Usá NOT (...) envolviendo la condición compuesta con AND.' },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => !(p.precio > 100 && p.stock > 50)).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
      stock: p.stock,
    })),
  successFeedback: '¡Impecable! Negaste una condición compuesta completa gracias a los paréntesis.',
  failRowsMsg: 'Revisá la condición: WHERE NOT (precio > 100 AND stock > 50).',
  emptyExecHint: 'Usá WHERE NOT (precio > 100 AND stock > 50);',
});

// ---------------------------------------------------------------------------
// 5.4 IN
// ---------------------------------------------------------------------------
export const validateInReto1 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio', 'categoria_id'],
  requiredPatterns: [
    { label: 'Usa el operador IN', regex: /\bin\s*\(/i, failMsg: 'Usá el operador IN (6, 7, 8) en lugar de varios OR.' },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => [6, 7, 8].includes(p.categoria_id)).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
      categoria_id: p.categoria_id,
    })),
  successFeedback: '¡Excelente! Filtraste las tres categorías de electrónica de forma súper legible con IN.',
  failRowsMsg: 'Verificá la lista de categorías: WHERE categoria_id IN (6, 7, 8).',
  emptyExecHint: 'Usá WHERE categoria_id IN (6, 7, 8);',
});

export const validateInReto2 = createOperatorValidator({
  table: 'clientes',
  expectedColumns: ['nombre', 'apellidos', 'ciudad'],
  requiredPatterns: [
    { label: 'Usa IN con lista de textos', regex: /\bin\s*\(/i, failMsg: "Usá IN ('Madrid', 'Barcelona', 'Sevilla')." },
  ],
  getExpectedRows: () =>
    TIENDA_CLIENTES.filter((c) => ['Madrid', 'Barcelona', 'Sevilla'].includes(c.ciudad)).map((c) => ({
      nombre: c.nombre,
      apellidos: c.apellidos,
      ciudad: c.ciudad,
    })),
  successFeedback: '¡Muy bien! IN simplificó la comparación contra múltiples ciudades.',
  failRowsMsg: "Revisá las ciudades dentro de IN: ('Madrid', 'Barcelona', 'Sevilla').",
  emptyExecHint: "Escribí WHERE ciudad IN ('Madrid', 'Barcelona', 'Sevilla');",
});

export const validateInReto3 = createOperatorValidator({
  table: 'pedidos',
  expectedColumns: ['id', 'estado', 'total'],
  requiredPatterns: [
    { label: 'Usa IN sobre estado', regex: /\bestado\s+in\s*\(/i, failMsg: "Usá estado IN ('pendiente', 'procesando', 'enviado')." },
  ],
  getExpectedRows: () =>
    TIENDA_PEDIDOS.filter((p) => ['pendiente', 'procesando', 'enviado'].includes(p.estado)).map((p) => ({
      id: p.id,
      estado: p.estado,
      total: p.total,
    })),
  successFeedback: '¡Perfecto! Obtuviste todos los pedidos en curso con una sola condición IN.',
  failRowsMsg: "Revisá que la lista incluya 'pendiente', 'procesando' y 'enviado'.",
  emptyExecHint: "Probá WHERE estado IN ('pendiente', 'procesando', 'enviado');",
});

// ---------------------------------------------------------------------------
// 5.5 NOT IN
// ---------------------------------------------------------------------------
export const validateNotInReto1 = createOperatorValidator({
  table: 'pedidos',
  expectedColumns: ['id', 'fecha_pedido', 'estado', 'total'],
  requiredPatterns: [
    { label: 'Usa NOT IN', regex: /\bnot\s+in\s*\(/i, failMsg: "Usá NOT IN ('cancelado', 'entregado')." },
  ],
  getExpectedRows: () =>
    TIENDA_PEDIDOS.filter((p) => !['cancelado', 'entregado'].includes(p.estado)).map((p) => ({
      id: p.id,
      fecha_pedido: p.fecha_pedido,
      estado: p.estado,
      total: p.total,
    })),
  successFeedback: '¡Excelente! Excluiste cancelados y entregados en una sola línea con NOT IN.',
  failRowsMsg: "Revisá que excluyas exactamente 'cancelado' y 'entregado' con NOT IN.",
  emptyExecHint: "Escribí WHERE estado NOT IN ('cancelado', 'entregado');",
});

export const validateNotInReto2 = createOperatorValidator({
  table: 'empleados',
  expectedColumns: ['nombre', 'puesto', 'salario'],
  requiredPatterns: [
    { label: 'Usa NOT IN', regex: /\bnot\s+in\s*\(/i, failMsg: 'Usá NOT IN para excluir los tres puestos directivos.' },
  ],
  getExpectedRows: () =>
    TIENDA_EMPLEADOS.filter(
      (e) =>
        !['Director General', 'Directora de Ventas', 'Director de Logística'].includes(e.puesto)
    ).map((e) => ({
      nombre: e.nombre,
      puesto: e.puesto,
      salario: e.salario,
    })),
  successFeedback: '¡Muy bien! Listaste al personal no directivo usando NOT IN.',
  failRowsMsg: "Verificá los tres puestos exactos: 'Director General', 'Directora de Ventas' y 'Director de Logística'.",
  emptyExecHint: "Usá WHERE puesto NOT IN ('Director General', 'Directora de Ventas', 'Director de Logística');",
});

export const validateNotInReto3 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio', 'stock'],
  requiredPatterns: [
    { label: 'Usa NOT IN', regex: /\bnot\s+in\s*\(/i, failMsg: 'Excluí las categorías 6 y 7 con categoria_id NOT IN (6, 7).' },
    { label: 'Combina con AND y ORDER BY', regex: /\band\b[\s\S]*\border\s+by\b/i, failMsg: 'Agregá las condiciones con AND y ordená con ORDER BY precio DESC.' },
  ],
  orderMatters: true,
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter(
      (p) => ![6, 7].includes(p.categoria_id) && p.precio > 20 && p.stock > 100
    )
      .sort((a, b) => b.precio - a.precio)
      .map((p) => ({
        nombre: p.nombre,
        precio: p.precio,
        stock: p.stock,
      })),
  successFeedback: '¡Impecable! Combinaste NOT IN con AND y ORDER BY precio DESC.',
  failRowsMsg: 'Revisá: categoria_id NOT IN (6, 7) AND precio > 20 AND stock > 100 ORDER BY precio DESC.',
  emptyExecHint: 'Filtrá con WHERE categoria_id NOT IN (6, 7) AND precio > 20 AND stock > 100 ORDER BY precio DESC;',
});

// ---------------------------------------------------------------------------
// 5.6 BETWEEN
// ---------------------------------------------------------------------------
export const validateBetweenReto1 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio'],
  requiredPatterns: [
    { label: 'Usa el operador BETWEEN', regex: /\bbetween\b/i, failMsg: 'Usá BETWEEN 500 AND 1000 en lugar de >= y <=.' },
  ],
  orderMatters: true,
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => p.precio >= 500 && p.precio <= 1000)
      .sort((a, b) => a.precio - b.precio)
      .map((p) => ({
        nombre: p.nombre,
        precio: p.precio,
      })),
  successFeedback: '¡Excelente! Filtraste el rango inclusivo 500–1000 ordenado por precio.',
  failRowsMsg: 'Revisá BETWEEN 500 AND 1000 (mínimo primero) y ORDER BY precio.',
  emptyExecHint: 'Escribí SELECT nombre, precio FROM productos WHERE precio BETWEEN 500 AND 1000 ORDER BY precio;',
});

export const validateBetweenReto2 = createOperatorValidator({
  table: 'pedidos',
  expectedColumns: ['id', 'fecha_pedido', 'estado', 'total'],
  requiredPatterns: [
    { label: 'Usa BETWEEN con fechas', regex: /\bbetween\b/i, failMsg: "Usá fecha_pedido BETWEEN '2025-11-01' AND '2025-11-30 23:59:59'." },
  ],
  orderMatters: true,
  getExpectedRows: () =>
    TIENDA_PEDIDOS.filter(
      (p) => p.fecha_pedido >= '2025-11-01' && p.fecha_pedido <= '2025-11-30 23:59:59'
    )
      .sort((a, b) => a.fecha_pedido.localeCompare(b.fecha_pedido))
      .map((p) => ({
        id: p.id,
        fecha_pedido: p.fecha_pedido,
        estado: p.estado,
        total: p.total,
      })),
  successFeedback: '¡Muy bien! Incluiste todo noviembre completo usando el horario final del día en DATETIME.',
  failRowsMsg: "Revisá el rango de noviembre y ordená con ORDER BY fecha_pedido.",
  emptyExecHint: "Probá WHERE fecha_pedido BETWEEN '2025-11-01' AND '2025-11-30 23:59:59' ORDER BY fecha_pedido;",
});

export const validateBetweenReto3 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio'],
  requiredPatterns: [
    { label: 'Usa NOT BETWEEN', regex: /\bnot\s+between\b/i, failMsg: 'Usá NOT BETWEEN 50 AND 1000 para excluir ese rango.' },
  ],
  orderMatters: true,
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => p.precio < 50 || p.precio > 1000)
      .sort((a, b) => a.precio - b.precio)
      .map((p) => ({
        nombre: p.nombre,
        precio: p.precio,
      })),
  successFeedback: '¡Perfecto! NOT BETWEEN te devolvió los productos fuera del rango 50–1000.',
  failRowsMsg: 'Revisá WHERE precio NOT BETWEEN 50 AND 1000 ORDER BY precio.',
  emptyExecHint: 'Escribí WHERE precio NOT BETWEEN 50 AND 1000 ORDER BY precio;',
});

// ---------------------------------------------------------------------------
// 5.7 LIKE
// ---------------------------------------------------------------------------
export const validateLikeReto1 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio'],
  requiredPatterns: [
    { label: 'Usa LIKE', regex: /\blike\b/i, failMsg: "Usá LIKE 'Ca%' para buscar nombres que empiecen por Ca." },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => p.nombre.toLowerCase().startsWith('ca')).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
    })),
  successFeedback: '¡Excelente! Encontraste todos los productos que empiezan por "Ca" usando el comodín %.',
  failRowsMsg: "Revisá el patrón: WHERE nombre LIKE 'Ca%'.",
  emptyExecHint: "Escribí WHERE nombre LIKE 'Ca%';",
});

export const validateLikeReto2 = createOperatorValidator({
  table: 'productos',
  expectedColumns: ['nombre', 'precio'],
  requiredPatterns: [
    { label: 'Usa LIKE con comodines % a ambos lados', regex: /\blike\s+'%[^%]+%'/i, failMsg: "Usá '%USB%' con % adelante y atrás para buscar en cualquier posición." },
  ],
  getExpectedRows: () =>
    TIENDA_PRODUCTOS.filter((p) => p.nombre.toLowerCase().includes('usb')).map((p) => ({
      nombre: p.nombre,
      precio: p.precio,
    })),
  successFeedback: '¡Muy bien! Encontraste los productos que contienen "USB" en cualquier parte del nombre.',
  failRowsMsg: "Revisá el patrón: WHERE nombre LIKE '%USB%'.",
  emptyExecHint: "Probá WHERE nombre LIKE '%USB%';",
});

export const validateLikeReto3 = createOperatorValidator({
  table: 'categorias',
  expectedColumns: ['nombre'],
  requiredPatterns: [
    { label: 'Usa comodín _ y % en LIKE', regex: /\blike\s+'_.*%'/i, failMsg: "Combiná _ (un carácter) y % (el resto), por ejemplo LIKE '_o%'." },
  ],
  getExpectedRows: () =>
    TIENDA_CATEGORIAS.filter((c) => c.nombre.length >= 2 && c.nombre[1].toLowerCase() === 'o').map(
      (c) => ({ nombre: c.nombre })
    ),
  successFeedback: '¡Impecable! Usaste _ para fijar la posición exacta de la segunda letra "o".',
  failRowsMsg: "Revisá el patrón: WHERE nombre LIKE '_o%'.",
  emptyExecHint: "Usá WHERE nombre LIKE '_o%';",
});

// ---------------------------------------------------------------------------
// 5.8 IS NULL
// ---------------------------------------------------------------------------
export const validateIsNullReto1 = createOperatorValidator({
  table: 'clientes',
  expectedColumns: ['nombre', 'apellidos', 'telefono'],
  requiredPatterns: [
    { label: 'Usa IS NULL', regex: /\bis\s+null\b/i, failMsg: 'Usá IS NULL (nunca = NULL) para detectar valores ausentes.' },
  ],
  getExpectedRows: () =>
    TIENDA_CLIENTES.filter((c) => c.telefono === null).map((c) => ({
      nombre: c.nombre,
      apellidos: c.apellidos,
      telefono: c.telefono,
    })),
  successFeedback: '¡Excelente! IS NULL encontró correctamente a los clientes sin teléfono registrado.',
  failRowsMsg: 'Revisá la condición: WHERE telefono IS NULL.',
  emptyExecHint: 'Escribí WHERE telefono IS NULL;',
});

export const validateIsNullReto2 = createOperatorValidator({
  table: 'categorias',
  expectedColumns: ['nombre', 'categoria_padre_id'],
  requiredPatterns: [
    { label: 'Usa IS NULL', regex: /\bis\s+null\b/i, failMsg: 'Filtrá las categorías raíz usando categoria_padre_id IS NULL.' },
  ],
  getExpectedRows: () =>
    TIENDA_CATEGORIAS.filter((c) => c.categoria_padre_id === null).map((c) => ({
      nombre: c.nombre,
      categoria_padre_id: c.categoria_padre_id,
    })),
  successFeedback: '¡Muy bien! Listaste las 5 categorías raíz que no tienen categoría padre.',
  failRowsMsg: 'Revisá: WHERE categoria_padre_id IS NULL.',
  emptyExecHint: 'Usá WHERE categoria_padre_id IS NULL;',
});

export const validateIsNullReto3 = createOperatorValidator({
  table: 'clientes',
  expectedColumns: ['nombre', 'contacto'],
  requiredPatterns: [
    { label: 'Usa COALESCE o IFNULL', regex: /\b(coalesce|ifnull)\s*\(/i, failMsg: "Usá COALESCE(telefono, 'Sin teléfono') AS contacto (o IFNULL)." },
    { label: 'Filtra con IS NULL', regex: /\bis\s+null\b/i, failMsg: 'Agregá WHERE telefono IS NULL para mostrar solo los casos sin teléfono.' },
  ],
  getExpectedRows: () =>
    TIENDA_CLIENTES.filter((c) => c.telefono === null).map((c) => ({
      nombre: c.nombre,
      contacto: 'Sin teléfono',
    })),
  successFeedback: '¡Impecable! Reemplazaste los NULL por un texto legible con COALESCE/IFNULL.',
  failRowsMsg: "Revisá el alias contacto, el texto 'Sin teléfono' y WHERE telefono IS NULL.",
  emptyExecHint: "Probá SELECT nombre, COALESCE(telefono, 'Sin teléfono') AS contacto FROM clientes WHERE telefono IS NULL;",
});
