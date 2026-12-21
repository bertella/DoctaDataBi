import {
  TIENDA_CLIENTES,
  TIENDA_EMPLEADOS,
  TIENDA_PEDIDOS,
  TIENDA_PRODUCTOS,
} from './tiendaDataset';
import type { SqlExecutionResult } from './sqlEngine';

export interface ChallengeCheckItem {
  label: string;
  ok: boolean;
}

export interface ChallengeValidationResult {
  passed: boolean;
  checks: ChallengeCheckItem[];
  feedback: string;
  hintLevel?: 1 | 2 | 3;
}

/**
 * Strips SQL comments (-- and /* ... *\/), collapses whitespace/newlines,
 * removes trailing semicolons, and normalizes spacing for tolerant validation.
 */
export function normalizeSqlForChecks(rawSql: string): string {
  const withoutLineComments = rawSql.replace(/--[^\n]*/g, ' ');
  const withoutBlockComments = withoutLineComments.replace(/\/\*[\s\S]*?\*\//g, ' ');
  return withoutBlockComments
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/;+\s*$/, '')
    .trim();
}

export function extractFromTable(normalizedSql: string): string | null {
  const match = normalizedSql.match(/\bfrom\s+([`'"a-zA-Z0-9_.]+)/i);
  if (!match) return null;
  const cleaned = match[1].replace(/[`'"]/g, '').toLowerCase();
  return cleaned.startsWith('tienda_mysql.')
    ? cleaned.slice('tienda_mysql.'.length)
    : cleaned;
}

function closeNumber(value: unknown, expected: number, tolerance = 0.01): boolean {
  const num = Number(value);
  if (Number.isNaN(num)) return false;
  return Math.abs(num - expected) <= tolerance;
}

function computeHintLevel(priorFailedAttempts: number): 1 | 2 | 3 {
  const nextAttempts = priorFailedAttempts + 1;
  if (nextAttempts >= 2) return 3;
  return 1;
}

function failResult(
  checks: ChallengeCheckItem[],
  feedback: string,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const hintLevel = computeHintLevel(priorFailedAttempts);
  return {
    passed: false,
    checks,
    feedback,
    hintLevel: hintLevel === 1 && checks.filter((c) => c.ok).length >= 2 ? 2 : hintLevel,
  };
}

export function validateReto1(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Columnas exactas (id, nombre, stock)', ok: false },
        { label: 'Orden exacto de columnas', ok: false },
        { label: `Filas coincidentes (${TIENDA_PRODUCTOS.length} productos)`, ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT sobre la tabla productos.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expected = ['id', 'nombre', 'stock'];

  const hasExactSet =
    lowerCols.length === expected.length &&
    expected.every((col) => lowerCols.includes(col));
  const isOrderOk =
    lowerCols.length === expected.length &&
    expected.every((col, idx) => lowerCols[idx] === col);

  const rowsMatch =
    isOrderOk &&
    execResult.rows.length === TIENDA_PRODUCTOS.length &&
    TIENDA_PRODUCTOS.every(
      (prod, idx) =>
        execResult.rows[idx]?.[execResult.columns[0]] === prod.id &&
        execResult.rows[idx]?.[execResult.columns[1]] === prod.nombre &&
        execResult.rows[idx]?.[execResult.columns[2]] === prod.stock
    );

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Columnas exactas (id, nombre, stock)', ok: hasExactSet },
    { label: 'Orden exacto de columnas', ok: isOrderOk },
    { label: `Filas coincidentes (${TIENDA_PRODUCTOS.length} productos)`, ok: rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste la tabla "${fromTable}", pero este reto pide la tabla "productos".`
        : 'Falta indicar FROM productos en tu consulta.',
      priorFailedAttempts
    );
  }

  if (!hasExactSet) {
    return failResult(
      checks,
      `Tus columnas fueron [${execResult.columns.join(', ')}]. Deben ser exactamente id, nombre y stock (sin columnas extra ni faltantes).`,
      priorFailedAttempts
    );
  }

  if (!isOrderOk) {
    return failResult(
      checks,
      `Elegiste las columnas correctas, pero en el orden [${execResult.columns.join(', ')}]. Pedimos exactamente: id, nombre, stock.`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Los datos no coinciden con las ${TIENDA_PRODUCTOS.length} filas de productos.`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Excelente! Listaste id, nombre y stock de productos en el orden exacto.',
  };
}

export function validateReto2(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Columna nombre presente', ok: false },
        { label: 'Alias valor_stock esperado', ok: false },
        { label: 'Cálculo precio * stock correcto', ok: false },
        { label: "Alias estado_revision con literal 'OK'", ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT sobre la tabla productos.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const nombreIdx = lowerCols.indexOf('nombre');
  const valorIdx = lowerCols.indexOf('valor_stock');
  const estadoIdx = lowerCols.indexOf('estado_revision');

  const hasNombre = nombreIdx !== -1;
  const hasValorAlias = valorIdx !== -1;
  const hasEstadoAlias = estadoIdx !== -1;

  const rowCountOk = execResult.rows.length === TIENDA_PRODUCTOS.length;

  const nombreMatches =
    hasNombre &&
    rowCountOk &&
    TIENDA_PRODUCTOS.every(
      (prod, idx) =>
        execResult.rows[idx]?.[execResult.columns[nombreIdx]] === prod.nombre
    );

  const calcOk =
    hasValorAlias &&
    rowCountOk &&
    TIENDA_PRODUCTOS.every((prod, idx) =>
      closeNumber(
        execResult.rows[idx]?.[execResult.columns[valorIdx]],
        prod.precio * prod.stock,
        0.01
      )
    );

  const estadoOk =
    hasEstadoAlias &&
    rowCountOk &&
    execResult.rows.every(
      (row) => row?.[execResult.columns[estadoIdx]] === 'OK'
    );

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Columna nombre presente', ok: hasNombre && nombreMatches },
    { label: 'Alias valor_stock esperado', ok: hasValorAlias },
    { label: 'Cálculo precio * stock correcto (±0.01)', ok: calcOk },
    { label: "Alias estado_revision con literal 'OK'", ok: estadoOk },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste la tabla "${fromTable}", pero este reto trabaja con "productos".`
        : 'Indicá FROM productos en tu consulta.',
      priorFailedAttempts
    );
  }

  if (!hasNombre) {
    return failResult(
      checks,
      'Falta incluir la columna nombre en el SELECT.',
      priorFailedAttempts
    );
  }

  if (!hasValorAlias) {
    return failResult(
      checks,
      `No encontramos la columna con alias "valor_stock" (columnas actuales: ${execResult.columns.join(', ')}). Usá AS valor_stock.`,
      priorFailedAttempts
    );
  }

  if (!calcOk) {
    return failResult(
      checks,
      'El alias valor_stock existe, pero los números no coinciden con precio * stock en todas las filas.',
      priorFailedAttempts
    );
  }

  if (!hasEstadoAlias) {
    return failResult(
      checks,
      'Falta la columna constante con alias "estado_revision" (usá AS estado_revision).',
      priorFailedAttempts
    );
  }

  if (!estadoOk) {
    return failResult(
      checks,
      "La columna estado_revision debe tener exactamente el texto literal 'OK' (en mayúsculas) en todas las filas.",
      priorFailedAttempts
    );
  }

  if (!nombreMatches) {
    return failResult(
      checks,
      'Revisá que los nombres coincidan con la tabla productos.',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      "¡Impecable! Calculaste valor_stock (con tolerancia ±0.01) y sumaste 'OK' AS estado_revision en todas las filas.",
  };
}

export function validateReto3(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);

  const usesConcat = /\bconcat\s*\(/i.test(normalized);
  const usesConcatWs = /\bconcat_ws\s*\(/i.test(normalized);
  const usesAnyConcat = usesConcat || usesConcatWs;

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'clientes';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (clientes)', ok: isTableOk },
        { label: 'Usa CONCAT() o CONCAT_WS()', ok: usesAnyConcat },
        { label: 'Alias nombre_completo presente', ok: false },
        { label: 'Columna email presente', ok: false },
        { label: `Valores coincidentes (${TIENDA_CLIENTES.length} clientes)`, ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT sobre la tabla clientes.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const fullIdx = lowerCols.indexOf('nombre_completo');
  const emailIdx = lowerCols.indexOf('email');

  const hasFullAlias = fullIdx !== -1;
  const hasEmail = emailIdx !== -1;

  const valuesMatch =
    hasFullAlias &&
    hasEmail &&
    execResult.rows.length === TIENDA_CLIENTES.length &&
    TIENDA_CLIENTES.every((cli, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[fullIdx]] === `${cli.nombre} ${cli.apellidos}` &&
        row?.[execResult.columns[emailIdx]] === cli.email
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (clientes)', ok: isTableOk },
    { label: 'Usa CONCAT() o CONCAT_WS()', ok: usesAnyConcat },
    { label: 'Alias nombre_completo presente', ok: hasFullAlias },
    { label: 'Columna email presente', ok: hasEmail },
    { label: `Valores coincidentes (${TIENDA_CLIENTES.length} clientes)`, ok: valuesMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste la tabla "${fromTable}", pero este reto usa la tabla "clientes".`
        : 'Indicá FROM clientes en tu consulta.',
      priorFailedAttempts
    );
  }

  if (!usesAnyConcat) {
    return failResult(
      checks,
      'Tu consulta debe unir nombre y apellidos usando la función CONCAT().',
      priorFailedAttempts
    );
  }

  if (!hasFullAlias) {
    return failResult(
      checks,
      `Falta el alias "nombre_completo" (columnas actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!hasEmail) {
    return failResult(
      checks,
      'Falta incluir la columna email junto con nombre_completo.',
      priorFailedAttempts
    );
  }

  if (!valuesMatch) {
    return failResult(
      checks,
      "Revisá que CONCAT tenga un espacio ' ' en el medio entre nombre y apellidos (ej: \"María García López\").",
      priorFailedAttempts
    );
  }

  if (usesConcatWs && !usesConcat) {
    return {
      passed: true,
      checks,
      feedback:
        '¡Muy bien! Usaste CONCAT_WS(), una alternativa válida que une textos con separador automático. En el curso también vas a ver CONCAT() clásico.',
    };
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Perfecto! Uniste nombre y apellidos con CONCAT() y devolviste el email de cada cliente.',
  };
}

function hasWhereClause(normalizedSql: string): boolean {
  return /\bwhere\b/i.test(normalizedSql);
}

export function validateWhereReto1(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesWhere = hasWhereClause(normalized);
  const expectedRows = TIENDA_PRODUCTOS.filter((p) => p.categoria_id === 6);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Usa cláusula WHERE', ok: usesWhere },
        { label: 'Columnas exactas (nombre, precio, stock)', ok: false },
        {
          label: `Filas coincidentes (${expectedRows.length} smartphones)`,
          ok: false,
        },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT con WHERE sobre la tabla productos.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['nombre', 'precio', 'stock'];
  const hasExactCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const rowsMatch =
    hasExactCols &&
    execResult.rows.length === expectedRows.length &&
    expectedRows.every((prod, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === prod.nombre &&
        closeNumber(row?.[execResult.columns[1]], prod.precio, 0.01) &&
        row?.[execResult.columns[2]] === prod.stock
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Usa cláusula WHERE', ok: usesWhere },
    { label: 'Columnas exactas (nombre, precio, stock)', ok: hasExactCols },
    {
      label: `Filas coincidentes (${expectedRows.length} smartphones)`,
      ok: rowsMatch,
    },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste la tabla "${fromTable}", pero este reto pide "productos".`
        : 'Falta indicar FROM productos en tu consulta.',
      priorFailedAttempts
    );
  }

  if (!usesWhere) {
    return failResult(
      checks,
      'Falta agregar la cláusula WHERE para filtrar por categoria_id = 6.',
      priorFailedAttempts
    );
  }

  if (!hasExactCols) {
    return failResult(
      checks,
      `Tus columnas fueron [${execResult.columns.join(', ')}]. Deben ser: nombre, precio, stock (en ese orden).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Se esperaban exactamente los ${expectedRows.length} productos con categoria_id = 6 (recibiste ${execResult.rows.length} ${execResult.rows.length === 1 ? 'fila' : 'filas'}).`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Excelente! Filtraste los 4 smartphones con WHERE categoria_id = 6.',
  };
}

export function validateWhereReto2(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesWhere = hasWhereClause(normalized);
  const usesAnd = /\bwhere\b[\s\S]*\band\b/i.test(normalized);
  const expectedRows = TIENDA_PRODUCTOS.filter(
    (p) => p.precio > 100 && p.stock > 50
  );

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Usa WHERE con AND', ok: usesWhere && usesAnd },
        { label: 'Columnas nombre, precio y stock presentes', ok: false },
        {
          label: `Filas coincidentes (${expectedRows.length} productos)`,
          ok: false,
        },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT con WHERE y AND sobre productos.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const nombreIdx = lowerCols.indexOf('nombre');
  const precioIdx = lowerCols.indexOf('precio');
  const stockIdx = lowerCols.indexOf('stock');
  const hasCols = nombreIdx !== -1 && precioIdx !== -1 && stockIdx !== -1;

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expectedRows.length &&
    expectedRows.every((prod, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[nombreIdx]] === prod.nombre &&
        closeNumber(row?.[execResult.columns[precioIdx]], prod.precio, 0.01) &&
        row?.[execResult.columns[stockIdx]] === prod.stock
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Usa WHERE con AND', ok: usesWhere && usesAnd },
    { label: 'Columnas nombre, precio y stock presentes', ok: hasCols },
    {
      label: `Filas coincidentes (${expectedRows.length} productos)`,
      ok: rowsMatch,
    },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste la tabla "${fromTable}", pero este reto pide "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!usesWhere) {
    return failResult(
      checks,
      'Falta agregar la cláusula WHERE para filtrar los productos.',
      priorFailedAttempts
    );
  }

  if (!usesAnd) {
    return failResult(
      checks,
      'Combiná las dos condiciones (precio > 100 y stock > 50) usando el operador AND.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Incluí las columnas nombre, precio y stock (columnas actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Revisá los operadores: deben cumplirse precio > 100 AND stock > 50 (se esperan ${expectedRows.length} filas, recibiste ${execResult.rows.length}).`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Muy bien! Combinaste ambas condiciones con AND y obtuviste exactamente los productos con precio > 100 y stock > 50.',
  };
}

export function validateWhereReto3(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesWhere = hasWhereClause(normalized);
  const whereMatch = normalized.match(/\bwhere\b(.*)$/i);
  const wherePart = whereMatch ? whereMatch[1] : '';
  const usesExprInWhere = /precio\s*\*\s*stock|stock\s*\*\s*precio/i.test(wherePart);

  const expectedRows = TIENDA_PRODUCTOS.filter(
    (p) => p.precio * p.stock > 50000
  );

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'WHERE usa la expresión precio * stock', ok: usesExprInWhere },
        { label: 'Alias valor_inventario presente', ok: false },
        {
          label: `Filas coincidentes (${expectedRows.length} productos > 50000)`,
          ok: false,
        },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT con WHERE precio * stock > 50000.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const nombreIdx = lowerCols.indexOf('nombre');
  const precioIdx = lowerCols.indexOf('precio');
  const stockIdx = lowerCols.indexOf('stock');
  const valorIdx = lowerCols.indexOf('valor_inventario');
  const hasAlias = valorIdx !== -1;
  const hasBaseCols = nombreIdx !== -1 && precioIdx !== -1 && stockIdx !== -1;

  const rowsMatch =
    hasBaseCols &&
    hasAlias &&
    execResult.rows.length === expectedRows.length &&
    expectedRows.every((prod, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[nombreIdx]] === prod.nombre &&
        closeNumber(row?.[execResult.columns[precioIdx]], prod.precio, 0.01) &&
        row?.[execResult.columns[stockIdx]] === prod.stock &&
        closeNumber(
          row?.[execResult.columns[valorIdx]],
          prod.precio * prod.stock,
          0.01
        )
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'WHERE usa la expresión precio * stock', ok: usesWhere && usesExprInWhere },
    { label: 'Alias valor_inventario presente', ok: hasAlias },
    {
      label: `Filas coincidentes (${expectedRows.length} productos > 50000)`,
      ok: rowsMatch,
    },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste la tabla "${fromTable}", pero este reto trabaja con "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!usesWhere || !usesExprInWhere) {
    return failResult(
      checks,
      'Filtrá en el WHERE repitiendo la expresión original precio * stock > 50000 (recordá que el alias no existe todavía en el WHERE).',
      priorFailedAttempts
    );
  }

  if (!hasAlias) {
    return failResult(
      checks,
      `Falta el alias "valor_inventario" en el SELECT (columnas actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!hasBaseCols) {
    return failResult(
      checks,
      'Incluí también las columnas nombre, precio y stock junto con valor_inventario.',
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Revisá la condición: deben aparecer los ${expectedRows.length} productos cuyo precio * stock supere 50000.`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Impecable! Usaste la expresión precio * stock en el WHERE (respetando el orden FROM → WHERE → SELECT) y calculaste valor_inventario.',
  };
}

function hasOrderByClause(normalizedSql: string): boolean {
  return /\border\s+by\b/i.test(normalizedSql);
}

export function validateOrderByReto1(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesOrderBy = hasOrderByClause(normalized);
  const usesDesc = /\border\s+by\b[\s\S]*\bdesc\b/i.test(normalized);

  const expected = [...TIENDA_PRODUCTOS].sort((a, b) => b.precio - a.precio);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Usa ORDER BY ... DESC', ok: usesOrderBy && usesDesc },
        { label: 'Columnas exactas (nombre, precio)', ok: false },
        { label: 'Orden descendente por precio correcto', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT con ORDER BY precio DESC.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const hasCols =
    lowerCols.length === 2 &&
    lowerCols[0] === 'nombre' &&
    lowerCols[1] === 'precio';

  const orderMatches =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((prod, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === prod.nombre &&
        closeNumber(row?.[execResult.columns[1]], prod.precio, 0.01)
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Usa ORDER BY ... DESC', ok: usesOrderBy && usesDesc },
    { label: 'Columnas exactas (nombre, precio)', ok: hasCols },
    { label: 'Orden descendente por precio correcto', ok: orderMatches },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto usa la tabla "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!usesOrderBy) {
    return failResult(
      checks,
      'Falta agregar la cláusula ORDER BY para ordenar los resultados.',
      priorFailedAttempts
    );
  }

  if (!usesDesc) {
    return failResult(
      checks,
      'Sin DESC, MySQL ordena de menor a mayor (ASC). Agregá DESC después de precio.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente las columnas nombre y precio (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!orderMatches) {
    return failResult(
      checks,
      'El resultado no quedó ordenado por precio de mayor a menor (el primero debería ser ASUS ROG Zephyrus).',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Excelente! Ordenaste los productos del más caro al más barato con ORDER BY precio DESC.',
  };
}

export function validateOrderByReto2(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesOrderBy = hasOrderByClause(normalized);
  const orderMatch = normalized.match(/\border\s+by\b(.*)$/i);
  const orderPart = orderMatch ? orderMatch[1] : '';
  const hasMultiCol = orderPart.includes(',');

  const expected = [...TIENDA_EMPLEADOS].sort((a, b) => {
    if (b.salario !== a.salario) return b.salario - a.salario;
    return a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
  });

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'empleados';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (empleados)', ok: isTableOk },
        { label: 'ORDER BY con dos columnas (salario y nombre)', ok: usesOrderBy && hasMultiCol },
        { label: 'Columnas exactas (nombre, puesto, salario)', ok: false },
        { label: 'Orden y desempate alfabético correctos', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT sobre empleados con ORDER BY salario DESC, nombre ASC.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const hasCols =
    lowerCols.length === 3 &&
    lowerCols[0] === 'nombre' &&
    lowerCols[1] === 'puesto' &&
    lowerCols[2] === 'salario';

  const orderMatches =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((emp, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === emp.nombre &&
        row?.[execResult.columns[1]] === emp.puesto &&
        closeNumber(row?.[execResult.columns[2]], emp.salario, 0.01)
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (empleados)', ok: isTableOk },
    { label: 'ORDER BY con dos columnas (salario y nombre)', ok: usesOrderBy && hasMultiCol },
    { label: 'Columnas exactas (nombre, puesto, salario)', ok: hasCols },
    { label: 'Orden y desempate alfabético correctos', ok: orderMatches },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "empleados".`
        : 'Falta indicar FROM empleados.',
      priorFailedAttempts
    );
  }

  if (!usesOrderBy || !hasMultiCol) {
    return failResult(
      checks,
      'Ordená por dos columnas separadas por coma: salario DESC, nombre ASC.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente nombre, puesto y salario (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!orderMatches) {
    return failResult(
      checks,
      'Revisá las direcciones: salario debe ser DESC (mayor a menor) y nombre ASC (A–Z para desempatar Daniel/Patricia e Inés/Marcos).',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Muy bien! Aplicaste orden multinivel correctamente: primero salario DESC y después nombre ASC para los empates.',
  };
}

export function validateOrderByReto3(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesOrderBy = hasOrderByClause(normalized);
  const usesDesc = /\border\s+by\b[\s\S]*\bdesc\b/i.test(normalized);
  const usesAliasInOrder = /\border\s+by\b[\s\S]*\bvalor_inventario\b/i.test(normalized);

  const expected = [...TIENDA_PRODUCTOS].sort(
    (a, b) => b.precio * b.stock - a.precio * a.stock
  );

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Alias valor_inventario en SELECT', ok: false },
        { label: 'Usa ORDER BY ... DESC', ok: usesOrderBy && usesDesc },
        { label: 'Orden descendente por valor_inventario correcto', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá un SELECT con precio * stock AS valor_inventario ordenado por valor_inventario DESC.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const nombreIdx = lowerCols.indexOf('nombre');
  const valorIdx = lowerCols.indexOf('valor_inventario');
  const hasAlias = valorIdx !== -1;
  const hasNombre = nombreIdx !== -1;

  const orderMatches =
    hasNombre &&
    hasAlias &&
    execResult.rows.length === expected.length &&
    expected.every((prod, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[nombreIdx]] === prod.nombre &&
        closeNumber(
          row?.[execResult.columns[valorIdx]],
          prod.precio * prod.stock,
          0.01
        )
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Alias valor_inventario en SELECT', ok: hasAlias },
    { label: 'Usa ORDER BY ... DESC', ok: usesOrderBy && usesDesc },
    { label: 'Orden descendente por valor_inventario correcto', ok: orderMatches },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!hasAlias) {
    return failResult(
      checks,
      'Falta calcular precio * stock AS valor_inventario en el SELECT.',
      priorFailedAttempts
    );
  }

  if (!hasNombre) {
    return failResult(
      checks,
      'Incluí la columna nombre junto con valor_inventario.',
      priorFailedAttempts
    );
  }

  if (!usesOrderBy || !usesDesc) {
    return failResult(
      checks,
      'Ordená con ORDER BY valor_inventario DESC para mostrar los de mayor valor primero.',
      priorFailedAttempts
    );
  }

  if (!orderMatches) {
    return failResult(
      checks,
      'El orden no coincide con valor_inventario de mayor a menor (debería empezar con iPhone 15 Pro).',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback: usesAliasInOrder
      ? '¡Impecable! Aprovechaste que ORDER BY se ejecuta después de SELECT para ordenar directo por el alias valor_inventario DESC.'
      : '¡Correcto! Ordenaste de mayor a menor por valor_inventario. Como tip: en ORDER BY también podés usar directo el alias valor_inventario DESC para evitar repetir la fórmula.',
  };
}

function hasLimitClause(normalizedSql: string): boolean {
  return /\blimit\b/i.test(normalizedSql);
}

export function validateLimitReto1(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesOrderBy = hasOrderByClause(normalized);
  const usesDesc = /\border\s+by\b[\s\S]*\bdesc\b/i.test(normalized);
  const usesLimit = hasLimitClause(normalized);

  const expected = [...TIENDA_PRODUCTOS]
    .sort((a, b) => b.precio - a.precio)
    .slice(0, 3);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Usa ORDER BY precio DESC', ok: usesOrderBy && usesDesc },
        { label: 'Usa cláusula LIMIT', ok: usesLimit },
        { label: 'Devuelve exactamente los 3 más caros', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta SELECT con ORDER BY precio DESC LIMIT 3.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const hasCols =
    lowerCols.length === 2 &&
    lowerCols[0] === 'nombre' &&
    lowerCols[1] === 'precio';

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((prod, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === prod.nombre &&
        closeNumber(row?.[execResult.columns[1]], prod.precio, 0.01)
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Usa ORDER BY precio DESC', ok: usesOrderBy && usesDesc },
    { label: 'Usa cláusula LIMIT', ok: usesLimit },
    { label: 'Devuelve exactamente los 3 más caros', ok: rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto pide la tabla "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!usesOrderBy || !usesDesc) {
    return failResult(
      checks,
      'Primero ordená por precio de mayor a menor con ORDER BY precio DESC antes de aplicar LIMIT.',
      priorFailedAttempts
    );
  }

  if (!usesLimit) {
    return failResult(
      checks,
      'Falta agregar LIMIT 3 al final para devolver solo los 3 productos más caros.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente nombre y precio (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Se esperaban los 3 productos más caros (recibiste ${execResult.rows.length} ${execResult.rows.length === 1 ? 'fila' : 'filas'}). Revisá que uses LIMIT 3.`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Excelente! Obtuviste exactamente los 3 productos más caros combinando ORDER BY precio DESC con LIMIT 3.',
  };
}

export function validateLimitReto2(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesOrderBy = hasOrderByClause(normalized);
  const usesLimit = hasLimitClause(normalized);
  const usesOffsetKeyword = /\boffset\b/i.test(normalized);

  const expected = [...TIENDA_PRODUCTOS]
    .sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })
    )
    .slice(5, 10);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Ordenada por nombre', ok: usesOrderBy },
        { label: 'Usa LIMIT con desplazamiento (5, 5 o 5 OFFSET 5)', ok: usesLimit },
        { label: 'Devuelve exactamente la página 2 (5 filas)', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta con ORDER BY nombre y LIMIT 5 OFFSET 5 (o LIMIT 5, 5).',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const nombreIdx = lowerCols.indexOf('nombre');
  const precioIdx = lowerCols.indexOf('precio');
  const hasCols = nombreIdx !== -1 && precioIdx !== -1;

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((prod, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[nombreIdx]] === prod.nombre &&
        closeNumber(row?.[execResult.columns[precioIdx]], prod.precio, 0.01)
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Ordenada por nombre', ok: usesOrderBy },
    { label: 'Usa LIMIT con desplazamiento (5, 5 o 5 OFFSET 5)', ok: usesLimit },
    { label: 'Devuelve exactamente la página 2 (5 filas)', ok: rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!usesOrderBy) {
    return failResult(
      checks,
      'Ordená primero con ORDER BY nombre para que la paginación sea determinista.',
      priorFailedAttempts
    );
  }

  if (!usesLimit) {
    return failResult(
      checks,
      'Usá LIMIT 5, 5 o LIMIT 5 OFFSET 5 para saltar las primeras 5 filas y traer las 5 siguientes.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Incluí las columnas nombre y precio (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      'No coincide con la página 2 (productos 6 al 10 ordenados alfabéticamente por nombre). Recordá: desplazamiento = (2 - 1) * 5 = 5.',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback: usesOffsetKeyword
      ? '¡Impecable! Paginaste correctamente con LIMIT 5 OFFSET 5 (la forma más legible).'
      : '¡Muy bien! Paginaste correctamente con LIMIT 5, 5. También podés escribir LIMIT 5 OFFSET 5 para que quede aún más claro.',
  };
}

export function validateLimitReto3(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesWhere = hasWhereClause(normalized);
  const usesOrderBy = hasOrderByClause(normalized);
  const usesDesc = /\border\s+by\b[\s\S]*\bdesc\b/i.test(normalized);
  const usesLimit = hasLimitClause(normalized);

  const expected = [...TIENDA_PEDIDOS]
    .filter((p) => p.estado !== 'cancelado')
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'pedidos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (pedidos)', ok: isTableOk },
        { label: "Filtra cancelados con WHERE estado != 'cancelado'", ok: usesWhere },
        { label: 'Ordena por total DESC y aplica LIMIT 5', ok: usesOrderBy && usesDesc && usesLimit },
        { label: 'Devuelve exactamente los 5 pedidos esperados', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : "Ejecutá SELECT id, fecha_pedido, estado, total FROM pedidos WHERE estado != 'cancelado' ORDER BY total DESC LIMIT 5;",
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['id', 'fecha_pedido', 'estado', 'total'];
  const hasCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((ped, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === ped.id &&
        row?.[execResult.columns[1]] === ped.fecha_pedido &&
        row?.[execResult.columns[2]] === ped.estado &&
        closeNumber(row?.[execResult.columns[3]], ped.total, 0.01)
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (pedidos)', ok: isTableOk },
    { label: "Filtra cancelados con WHERE estado != 'cancelado'", ok: usesWhere },
    { label: 'Ordena por total DESC y aplica LIMIT 5', ok: usesOrderBy && usesDesc && usesLimit },
    { label: 'Devuelve exactamente los 5 pedidos esperados', ok: rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "pedidos".`
        : 'Falta indicar FROM pedidos.',
      priorFailedAttempts
    );
  }

  if (!usesWhere) {
    return failResult(
      checks,
      "Agregá WHERE estado != 'cancelado' (o <>) para excluir los pedidos cancelados.",
      priorFailedAttempts
    );
  }

  if (!usesOrderBy || !usesDesc) {
    return failResult(
      checks,
      'Ordená con ORDER BY total DESC para mostrar los importes más grandes primero.',
      priorFailedAttempts
    );
  }

  if (!usesLimit) {
    return failResult(
      checks,
      'Agregá LIMIT 5 al final de la consulta.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente id, fecha_pedido, estado y total en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      'Los pedidos devueltos no coinciden con los 5 mayores no cancelados. Revisá WHERE, ORDER BY total DESC y LIMIT 5.',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Perfecto! Combinaste WHERE, ORDER BY y LIMIT en el orden exacto para obtener los 5 pedidos más grandes no cancelados.',
  };
}

function hasDistinctKeyword(normalizedSql: string): boolean {
  return /\bdistinct\b/i.test(normalizedSql);
}

function hasSelectDistinct(normalizedSql: string): boolean {
  return /^select\s+distinct\b/i.test(normalizedSql);
}

export function validateDistinctReto1(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesDistinct = hasSelectDistinct(normalized);
  const usesOrderBy = hasOrderByClause(normalized);

  const expectedCities = Array.from(
    new Set(TIENDA_CLIENTES.map((c) => c.ciudad))
  ).sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }));

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'clientes';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (clientes)', ok: isTableOk },
        { label: 'Usa SELECT DISTINCT', ok: usesDistinct },
        { label: 'Ordenada alfabéticamente por ciudad', ok: usesOrderBy },
        { label: 'Devuelve las ciudades únicas esperadas', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta con SELECT DISTINCT ciudad FROM clientes ORDER BY ciudad;',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const hasCiudadCol = lowerCols.length === 1 && lowerCols[0] === 'ciudad';

  const rowsMatch =
    hasCiudadCol &&
    execResult.rows.length === expectedCities.length &&
    expectedCities.every((city, idx) => {
      return execResult.rows[idx]?.[execResult.columns[0]] === city;
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (clientes)', ok: isTableOk },
    { label: 'Usa SELECT DISTINCT', ok: usesDistinct },
    { label: 'Ordenada alfabéticamente por ciudad', ok: usesOrderBy },
    { label: 'Devuelve las ciudades únicas esperadas', ok: rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "clientes".`
        : 'Falta indicar FROM clientes.',
      priorFailedAttempts
    );
  }

  if (!usesDistinct) {
    return failResult(
      checks,
      'Agregá DISTINCT justo después de SELECT para eliminar las ciudades repetidas.',
      priorFailedAttempts
    );
  }

  if (!usesOrderBy) {
    return failResult(
      checks,
      'Agregá ORDER BY ciudad al final para mostrar las ciudades en orden alfabético.',
      priorFailedAttempts
    );
  }

  if (!hasCiudadCol) {
    return failResult(
      checks,
      `Mostrá únicamente la columna ciudad (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      'Las ciudades devueltas no coinciden con la lista única ordenada alfabéticamente (A → Z). Revisá ORDER BY ciudad.',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback: `¡Excelente! Obtuviste las ${expectedCities.length} ciudades únicas de clientes ordenadas alfabéticamente sin repeticiones.`,
  };
}

export function validateDistinctReto2(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesDistinct = hasSelectDistinct(normalized);

  const expectedSet = new Set(
    TIENDA_PEDIDOS.map((p) => `${p.estado}||${p.empleado_id}`)
  );

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'pedidos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (pedidos)', ok: isTableOk },
        { label: 'Usa SELECT DISTINCT', ok: usesDistinct },
        { label: 'Columnas estado y empleado_id', ok: false },
        { label: 'Combinaciones únicas completas', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá SELECT DISTINCT estado, empleado_id FROM pedidos;',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const hasCols =
    lowerCols.length === 2 &&
    lowerCols[0] === 'estado' &&
    lowerCols[1] === 'empleado_id';

  const actualKeys = hasCols
    ? execResult.rows.map(
        (r) => `${String(r[execResult.columns[0]])}||${String(r[execResult.columns[1]])}`
      )
    : [];
  const actualSet = new Set(actualKeys);

  const rowsMatch =
    hasCols &&
    actualKeys.length === expectedSet.size &&
    actualSet.size === expectedSet.size &&
    Array.from(expectedSet).every((key) => actualSet.has(key));

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (pedidos)', ok: isTableOk },
    { label: 'Usa SELECT DISTINCT', ok: usesDistinct },
    { label: 'Columnas estado y empleado_id', ok: hasCols },
    { label: 'Combinaciones únicas completas', ok: rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "pedidos".`
        : 'Falta indicar FROM pedidos.',
      priorFailedAttempts
    );
  }

  if (!usesDistinct) {
    return failResult(
      checks,
      'Agregá DISTINCT justo después de SELECT para evaluar combinaciones únicas de (estado, empleado_id).',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente estado y empleado_id en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Las combinaciones devueltas no coinciden con las ${expectedSet.size} parejas únicas de estado y empleado_id en pedidos.`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback: `¡Muy bien! DISTINCT evaluó la combinación completa y devolvió las ${expectedSet.size} parejas únicas de estado y empleado.`,
  };
}

export function validateDistinctReto3(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesCountDistinct = /\bcount\s*\(\s*distinct\s+/i.test(normalized);
  const usesDistinct = hasDistinctKeyword(normalized);

  const expectedCount = new Set(TIENDA_PEDIDOS.map((p) => p.cliente_id)).size;

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'pedidos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (pedidos)', ok: isTableOk },
        { label: 'Usa COUNT(DISTINCT cliente_id)', ok: usesCountDistinct },
        { label: 'Alias clientes_con_pedidos', ok: false },
        { label: 'Conteo único correcto', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá SELECT COUNT(DISTINCT cliente_id) AS clientes_con_pedidos FROM pedidos;',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const hasAlias =
    lowerCols.length === 1 && lowerCols[0] === 'clientes_con_pedidos';

  const countMatches =
    execResult.rows.length === 1 &&
    closeNumber(execResult.rows[0]?.[execResult.columns[0]], expectedCount, 0.001);

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (pedidos)', ok: isTableOk },
    { label: 'Usa COUNT(DISTINCT cliente_id)', ok: usesCountDistinct && usesDistinct },
    { label: 'Alias clientes_con_pedidos', ok: hasAlias },
    { label: 'Conteo único correcto', ok: countMatches },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "pedidos".`
        : 'Falta indicar FROM pedidos.',
      priorFailedAttempts
    );
  }

  if (!usesCountDistinct) {
    return failResult(
      checks,
      'Usá COUNT(DISTINCT cliente_id) para contar cuántos clientes diferentes hicieron al menos un pedido.',
      priorFailedAttempts
    );
  }

  if (!hasAlias) {
    return failResult(
      checks,
      `Renombrá el resultado con AS clientes_con_pedidos (actual: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!countMatches) {
    return failResult(
      checks,
      `El conteo esperado es ${expectedCount} clientes distintos. Revisá que estés contando cliente_id dentro de COUNT(DISTINCT ...).`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback: `¡Impecable! Hay exactamente ${expectedCount} clientes diferentes con pedidos registrados.`,
  };
}

export function validateAliasReto1(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesAs = /\bas\b/i.test(normalized);
  const usesOrderBy = hasOrderByClause(normalized);
  const usesLimit = hasLimitClause(normalized);

  const expected = [...TIENDA_PRODUCTOS]
    .map((p) => ({
      producto: p.nombre,
      precio_base: p.precio,
      precio_con_iva: Number((p.precio * 1.21).toFixed(2)),
    }))
    .sort((a, b) => b.precio_con_iva - a.precio_con_iva)
    .slice(0, 5);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Usa alias explícitos con AS', ok: usesAs },
        { label: 'Alias producto, precio_base y precio_con_iva', ok: false },
        { label: 'Top 5 ordenados por precio_con_iva DESC', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Ejecutá una consulta con AS para definir producto, precio_base y precio_con_iva.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['producto', 'precio_base', 'precio_con_iva'];
  const hasCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((item, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === item.producto &&
        closeNumber(row?.[execResult.columns[1]], item.precio_base, 0.01) &&
        closeNumber(row?.[execResult.columns[2]], item.precio_con_iva, 0.02)
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Usa alias explícitos con AS', ok: usesAs },
    { label: 'Alias producto, precio_base y precio_con_iva', ok: hasCols },
    { label: 'Top 5 ordenados por precio_con_iva DESC', ok: usesOrderBy && usesLimit && rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!usesAs) {
    return failResult(
      checks,
      'Usá la palabra clave AS para definir alias explícitos y claros (producto, precio_base, precio_con_iva).',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Los encabezados esperados son producto, precio_base y precio_con_iva en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!usesOrderBy || !usesLimit) {
    return failResult(
      checks,
      'Ordená con ORDER BY precio_con_iva DESC (aprovechando el alias) y agregá LIMIT 5.',
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      'Los valores no coinciden con los 5 productos de mayor precio con IVA (ROUND(precio * 1.21, 2)). Revisá la fórmula y el orden DESC.',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Excelente! Definiste alias claros con AS y usaste precio_con_iva directamente dentro de ORDER BY.',
  };
}

export function validateAliasReto2(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const usesConcat = /\bconcat(_ws)?\s*\(/i.test(normalized);
  const usesUpper = /\bupper\s*\(/i.test(normalized);
  const usesLimit = hasLimitClause(normalized);

  const expected = TIENDA_CLIENTES.slice(0, 5).map((c) => ({
    nombre_completo: `${c.nombre} ${c.apellidos}`,
    ciudad_mayusculas: c.ciudad.toUpperCase(),
  }));

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'clientes';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (clientes)', ok: isTableOk },
        { label: 'Usa CONCAT() y UPPER()', ok: usesConcat && usesUpper },
        { label: 'Alias nombre_completo y ciudad_mayusculas', ok: false },
        { label: 'Devuelve las 5 filas esperadas', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : "Ejecutá SELECT CONCAT(nombre, ' ', apellidos) AS nombre_completo, UPPER(ciudad) AS ciudad_mayusculas FROM clientes LIMIT 5;",
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['nombre_completo', 'ciudad_mayusculas'];
  const hasCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((item, idx) => {
      const row = execResult.rows[idx];
      return (
        String(row?.[execResult.columns[0]] ?? '').trim() === item.nombre_completo &&
        String(row?.[execResult.columns[1]] ?? '').trim() === item.ciudad_mayusculas
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (clientes)', ok: isTableOk },
    { label: 'Usa CONCAT() y UPPER()', ok: usesConcat && usesUpper },
    { label: 'Alias nombre_completo y ciudad_mayusculas', ok: hasCols },
    { label: 'Devuelve las 5 filas esperadas', ok: usesLimit && rowsMatch },
  ];

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "clientes".`
        : 'Falta indicar FROM clientes.',
      priorFailedAttempts
    );
  }

  if (!usesConcat) {
    return failResult(
      checks,
      "Usá CONCAT(nombre, ' ', apellidos) para armar el nombre completo.",
      priorFailedAttempts
    );
  }

  if (!usesUpper) {
    return failResult(
      checks,
      'Usá UPPER(ciudad) para convertir la ciudad a mayúsculas.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Usá los alias nombre_completo y ciudad_mayusculas en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!usesLimit || !rowsMatch) {
    return failResult(
      checks,
      'Mostrá las primeras 5 filas con LIMIT 5 y verificá el espacio dentro de CONCAT(nombre, \' \', apellidos).',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Muy bien! Reemplazaste los encabezados largos de CONCAT() y UPPER() por alias limpios y legibles.',
  };
}

export function validateAliasReto3(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const usesJoin = /\bjoin\b/i.test(normalized);
  const hasProductos = /\bproductos\b/i.test(normalized);
  const hasCategorias = /\bcategorias\b/i.test(normalized);
  const usesTableAliases = /\bfrom\s+productos\s+(?:as\s+)?([a-z_][a-z0-9_]*)\s+[\s\S]*\bjoin\s+categorias\s+(?:as\s+)?([a-z_][a-z0-9_]*)\b/i.test(
    normalized
  );

  const isSelectOk = execResult.ok && execResult.kind === 'rows';

  const catNameById: Record<number, string> = {
    6: 'Smartphones',
    7: 'Portátiles',
    8: 'Accesorios electrónicos',
    9: 'Camisetas',
  };
  const expected = TIENDA_PRODUCTOS.slice(0, 5).map((p) => ({
    producto: p.nombre,
    precio: p.precio,
    categoria: catNameById[p.categoria_id] ?? '',
  }));

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Usa JOIN entre productos y categorias', ok: usesJoin && hasProductos && hasCategorias },
        { label: 'Asigna alias de tabla (ej: p y c)', ok: usesTableAliases },
        { label: 'Columnas producto, precio y categoria', ok: false },
        { label: 'Devuelve las 5 filas esperadas', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Usá alias de tabla p y c: SELECT p.nombre AS producto, p.precio, c.nombre AS categoria FROM productos p JOIN categorias c ON p.categoria_id = c.id LIMIT 5;',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['producto', 'precio', 'categoria'];
  const hasCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((item, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === item.producto &&
        closeNumber(row?.[execResult.columns[1]], item.precio, 0.01) &&
        row?.[execResult.columns[2]] === item.categoria
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Usa JOIN entre productos y categorias', ok: usesJoin && hasProductos && hasCategorias },
    { label: 'Asigna alias de tabla (ej: p y c)', ok: usesTableAliases },
    { label: 'Columnas producto, precio y categoria', ok: hasCols },
    { label: 'Devuelve las 5 filas esperadas', ok: rowsMatch },
  ];

  if (!usesJoin || !hasProductos || !hasCategorias) {
    return failResult(
      checks,
      'Combiná las tablas productos y categorias con JOIN ... ON p.categoria_id = c.id.',
      priorFailedAttempts
    );
  }

  if (!usesTableAliases) {
    return failResult(
      checks,
      'Asigná un alias corto a cada tabla (por ejemplo: FROM productos p JOIN categorias c) para evitar ambigüedad en la columna nombre.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente producto, precio y categoria en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      'Las filas no coinciden con los primeros 5 productos y su categoría. Revisá la condición ON p.categoria_id = c.id y LIMIT 5.',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Impecable! Usaste alias de tabla y de columna juntos para resolver la ambigüedad de nombre y mostrar un resultado súper claro.',
  };
}

function hasDoubleDashSpaceComment(rawSql: string): boolean {
  return /(^|\s)--[ \t]+\S/.test(rawSql);
}

function hasBlockComment(rawSql: string): boolean {
  return /\/\*[\s\S]*?\S[\s\S]*?\*\//.test(rawSql);
}

function hasHashComment(rawSql: string): boolean {
  return /(^|\n)\s*#\s*\S|[\t ]#\s*\S/.test(rawSql);
}

export function validateComentariosReto1(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const hasComment = hasDoubleDashSpaceComment(rawSql);
  const usesOrderBy = hasOrderByClause(normalized);
  const usesLimit = hasLimitClause(normalized);

  const expected = [...TIENDA_PRODUCTOS]
    .sort((a, b) => b.precio - a.precio)
    .slice(0, 5);

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'productos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Incluye comentario -- con espacio', ok: hasComment },
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (productos)', ok: isTableOk },
        { label: 'Columnas nombre, precio y precio_con_iva', ok: false },
        { label: 'Top 5 ordenados por precio DESC', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : 'Escribí un comentario -- seguido de un espacio y ejecutá la consulta sobre productos.',
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['nombre', 'precio', 'precio_con_iva'];
  const hasCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const rowsMatch =
    hasCols &&
    execResult.rows.length === expected.length &&
    expected.every((p, idx) => {
      const row = execResult.rows[idx];
      return (
        row?.[execResult.columns[0]] === p.nombre &&
        closeNumber(row?.[execResult.columns[1]], p.precio, 0.01) &&
        closeNumber(row?.[execResult.columns[2]], p.precio * 1.21, 0.02)
      );
    });

  const checks: ChallengeCheckItem[] = [
    { label: 'Incluye comentario -- con espacio', ok: hasComment },
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (productos)', ok: isTableOk },
    { label: 'Columnas nombre, precio y precio_con_iva', ok: hasCols },
    { label: 'Top 5 ordenados por precio DESC', ok: usesOrderBy && usesLimit && rowsMatch },
  ];

  if (!hasComment) {
    return failResult(
      checks,
      'Agregá al menos un comentario de una línea con -- seguido de un espacio (ej. -- Top 5 productos para el catálogo premium).',
      priorFailedAttempts
    );
  }

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "productos".`
        : 'Falta indicar FROM productos.',
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá nombre, precio y precio_con_iva en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!usesOrderBy || !usesLimit || !rowsMatch) {
    return failResult(
      checks,
      'Ordená por precio DESC, aplicá LIMIT 5 y verificá el cálculo precio * 1.21 AS precio_con_iva.',
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Excelente! Documentaste correctamente la consulta con -- y espacio, y MySQL ejecutó solo el SELECT devolviendo los 5 productos más caros.',
  };
}

export function validateComentariosReto2(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const hasBlock = hasBlockComment(rawSql);
  const usesWhere = hasWhereClause(normalized);

  const expected = TIENDA_PEDIDOS.filter((p) => p.estado !== 'cancelado');

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'pedidos';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Incluye comentario de bloque /* ... */', ok: hasBlock },
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (pedidos)', ok: isTableOk },
        { label: "Filtra WHERE estado != 'cancelado'", ok: usesWhere },
        { label: 'Columnas id, estado, total y filas correctas', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : "Agregá un comentario /* ... */ y ejecutá SELECT id, estado, total FROM pedidos WHERE estado != 'cancelado';",
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['id', 'estado', 'total'];
  const hasCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const actualIds = hasCols
    ? execResult.rows.map((r) => Number(r[execResult.columns[0]])).sort((a, b) => a - b)
    : [];
  const expectedIds = expected.map((p) => p.id).sort((a, b) => a - b);
  const rowsMatch =
    hasCols &&
    actualIds.length === expectedIds.length &&
    expectedIds.every((id, idx) => actualIds[idx] === id);

  const checks: ChallengeCheckItem[] = [
    { label: 'Incluye comentario de bloque /* ... */', ok: hasBlock },
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (pedidos)', ok: isTableOk },
    { label: "Filtra WHERE estado != 'cancelado'", ok: usesWhere },
    { label: 'Columnas id, estado, total y filas correctas', ok: rowsMatch },
  ];

  if (!hasBlock) {
    return failResult(
      checks,
      'Incluí un comentario de bloque entre /* y */ explicando por qué se excluyen los pedidos cancelados.',
      priorFailedAttempts
    );
  }

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "pedidos".`
        : 'Falta indicar FROM pedidos.',
      priorFailedAttempts
    );
  }

  if (!usesWhere) {
    return failResult(
      checks,
      "Agregá WHERE estado != 'cancelado' para excluir los pedidos cancelados.",
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente id, estado y total en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Se esperaban ${expected.length} pedidos no cancelados. Revisá la condición WHERE estado != 'cancelado'.`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Muy bien! Usaste un comentario de bloque /* ... */ claro y obtuviste exactamente los pedidos no cancelados.',
  };
}

export function validateComentariosReto3(
  rawSql: string,
  execResult: SqlExecutionResult,
  priorFailedAttempts: number
): ChallengeValidationResult {
  const normalized = normalizeSqlForChecks(rawSql);
  const fromTable = extractFromTable(normalized);
  const hasHash = hasHashComment(rawSql);
  const usesLike = /\blike\b/i.test(normalized);

  const expected = TIENDA_EMPLEADOS.filter((e) =>
    e.puesto.toLowerCase().includes('vend')
  );

  const isSelectOk = execResult.ok && execResult.kind === 'rows';
  const isTableOk = fromTable === 'empleados';

  if (!isSelectOk) {
    return failResult(
      [
        { label: 'Incluye comentario MySQL con #', ok: hasHash },
        { label: 'Consulta SELECT válida', ok: false },
        { label: 'Tabla correcta (empleados)', ok: isTableOk },
        { label: "Usa WHERE puesto LIKE '%Vend%'", ok: usesLike },
        { label: 'Columnas nombre, puesto, salario y filas esperadas', ok: false },
      ],
      !execResult.ok
        ? execResult.error
        : "Agregá un comentario con # y ejecutá SELECT nombre, puesto, salario FROM empleados WHERE puesto LIKE '%Vend%';",
      priorFailedAttempts
    );
  }

  const lowerCols = execResult.columns.map((c) => c.toLowerCase());
  const expectedCols = ['nombre', 'puesto', 'salario'];
  const hasCols =
    lowerCols.length === expectedCols.length &&
    expectedCols.every((c, idx) => lowerCols[idx] === c);

  const actualNames = hasCols
    ? execResult.rows.map((r) => String(r[execResult.columns[0]])).sort()
    : [];
  const expectedNames = expected.map((e) => e.nombre).sort();
  const rowsMatch =
    hasCols &&
    actualNames.length === expectedNames.length &&
    expectedNames.every((name, idx) => actualNames[idx] === name);

  const checks: ChallengeCheckItem[] = [
    { label: 'Incluye comentario MySQL con #', ok: hasHash },
    { label: 'Consulta SELECT válida', ok: true },
    { label: 'Tabla correcta (empleados)', ok: isTableOk },
    { label: "Usa WHERE puesto LIKE '%Vend%'", ok: usesLike },
    { label: 'Columnas nombre, puesto, salario y filas esperadas', ok: rowsMatch },
  ];

  if (!hasHash) {
    return failResult(
      checks,
      'Agregá un comentario al estilo MySQL usando # (por ejemplo: # Equipo de ventas).',
      priorFailedAttempts
    );
  }

  if (!isTableOk) {
    return failResult(
      checks,
      fromTable
        ? `Consultaste "${fromTable}", pero este reto trabaja con "empleados".`
        : 'Falta indicar FROM empleados.',
      priorFailedAttempts
    );
  }

  if (!usesLike) {
    return failResult(
      checks,
      "Filtrá el equipo de ventas usando WHERE puesto LIKE '%Vend%'.",
      priorFailedAttempts
    );
  }

  if (!hasCols) {
    return failResult(
      checks,
      `Mostrá exactamente nombre, puesto y salario en ese orden (actuales: ${execResult.columns.join(', ')}).`,
      priorFailedAttempts
    );
  }

  if (!rowsMatch) {
    return failResult(
      checks,
      `Se esperaban los ${expected.length} empleados cuyo puesto incluye "Vend". Revisá el patrón '%Vend%' en el WHERE.`,
      priorFailedAttempts
    );
  }

  return {
    passed: true,
    checks,
    feedback:
      '¡Impecable! Combinaste comentarios con # (propios de MySQL) y LIKE para listar al equipo de ventas. Recordá usar -- si necesitás portabilidad.',
  };
}


