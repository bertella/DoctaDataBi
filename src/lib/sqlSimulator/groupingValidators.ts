import type { SqlExecutionResult } from './sqlEngine';
import { executeSqlQuery } from './sqlEngine';
import {
  normalizeSqlForChecks,
  type ChallengeCheckItem,
  type ChallengeValidationResult,
} from './challengeValidator';
import type { SqlPrimitive, SqlRow } from './tiendaDataset';

interface RequiredPattern {
  label: string;
  regex: RegExp;
  failMsg: string;
}

interface GroupingValidatorSpec {
  expectedTableHint: string;
  tableRegex: RegExp;
  expectedColumns: string[];
  requiredPatterns: RequiredPattern[];
  referenceSql: string;
  orderMatters?: boolean;
  numericTolerance?: number;
  successFeedback: string;
  failRowsMsg: string;
  emptyExecHint: string;
}

function valuesEqual(
  a: SqlPrimitive | undefined,
  b: SqlPrimitive | undefined,
  tolerance: number
): boolean {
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

function canonicalRowKey(
  row: SqlRow,
  columns: string[],
  tolerance: number
): string {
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

function createGroupingValidator(spec: GroupingValidatorSpec) {
  const tolerance = spec.numericTolerance ?? 0.05;

  return (
    rawSql: string,
    execResult: SqlExecutionResult,
    priorFailedAttempts: number
  ): ChallengeValidationResult => {
    const normalized = normalizeSqlForChecks(rawSql);
    const isSelectOk = execResult.ok && execResult.kind === 'rows';
    const isTableOk = spec.tableRegex.test(normalized);

    const patternResults = spec.requiredPatterns.map((p) => ({
      ...p,
      ok: p.regex.test(normalized),
    }));

    if (!isSelectOk) {
      return makeFail(
        [
          { label: 'Consulta SELECT válida', ok: false },
          { label: `Usa ${spec.expectedTableHint}`, ok: isTableOk },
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

    const refRes = executeSqlQuery(spec.referenceSql);
    const expectedRows = refRes.ok ? refRes.rows : [];
    const expectedRefCols = refRes.ok ? refRes.columns : spec.expectedColumns;

    let rowsMatch = false;
    if (hasCols && execResult.rows.length === expectedRows.length) {
      if (spec.orderMatters) {
        rowsMatch = expectedRows.every((expRow, idx) => {
          const actualRow = execResult.rows[idx];
          return spec.expectedColumns.every((_col, cIdx) =>
            valuesEqual(
              actualRow?.[execResult.columns[cIdx]],
              expRow[expectedRefCols[cIdx]],
              tolerance
            )
          );
        });
      } else {
        const expectedKeys = expectedRows
          .map((r) => {
            const norm: SqlRow = {};
            spec.expectedColumns.forEach((col, cIdx) => {
              norm[col] = r[expectedRefCols[cIdx]];
            });
            return canonicalRowKey(norm, spec.expectedColumns, tolerance);
          })
          .sort();
        const actualKeys = execResult.rows
          .map((r) => {
            const norm: SqlRow = {};
            spec.expectedColumns.forEach((col, cIdx) => {
              norm[col] = r[execResult.columns[cIdx]];
            });
            return canonicalRowKey(norm, spec.expectedColumns, tolerance);
          })
          .sort();
        rowsMatch = expectedKeys.every((k, idx) => actualKeys[idx] === k);
      }
    }

    const checks: ChallengeCheckItem[] = [
      { label: 'Consulta SELECT válida', ok: true },
      { label: `Usa ${spec.expectedTableHint}`, ok: isTableOk },
      ...patternResults.map((p) => ({ label: p.label, ok: p.ok })),
      { label: 'Columnas y filas esperadas', ok: rowsMatch },
    ];

    if (!isTableOk) {
      return makeFail(
        checks,
        `Revisá las tablas en FROM / JOIN: este reto trabaja con ${spec.expectedTableHint}.`,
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
// 6.1 GROUP BY
// ---------------------------------------------------------------------------
export const validateGroupByReto1 = createGroupingValidator({
  expectedTableHint: 'productos',
  tableRegex: /\bfrom\s+productos\b/i,
  expectedColumns: ['categoria_id', 'total_productos'],
  requiredPatterns: [
    {
      label: 'Usa COUNT(*)',
      regex: /\bcount\s*\(\s*\*\s*\)/i,
      failMsg: 'Contá los productos de cada grupo usando COUNT(*) AS total_productos.',
    },
    {
      label: 'Usa GROUP BY categoria_id',
      regex: /\bgroup\s+by\s+categoria_id\b/i,
      failMsg: 'Agrupá por categoría con GROUP BY categoria_id.',
    },
  ],
  referenceSql:
    'SELECT categoria_id, COUNT(*) AS total_productos FROM productos GROUP BY categoria_id;',
  successFeedback:
    '¡Excelente! Agrupaste los productos por categoria_id y contaste cuántos hay en cada grupo.',
  failRowsMsg:
    'Las filas no coinciden. Verificá SELECT categoria_id, COUNT(*) AS total_productos FROM productos GROUP BY categoria_id;',
  emptyExecHint:
    'Escribí SELECT categoria_id, COUNT(*) AS total_productos FROM productos GROUP BY categoria_id;',
});

export const validateGroupByReto2 = createGroupingValidator({
  expectedTableHint: 'productos y categorias',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bjoin\s+categorias\b|\bfrom\s+categorias\b[\s\S]*\bjoin\s+productos\b/i,
  expectedColumns: ['categoria', 'total', 'precio_medio'],
  requiredPatterns: [
    {
      label: 'Usa GROUP BY',
      regex: /\bgroup\s+by\b/i,
      failMsg: 'Agrupá por el nombre de la categoría (GROUP BY c.nombre).',
    },
    {
      label: 'Usa AVG(precio)',
      regex: /\bavg\s*\(/i,
      failMsg: 'Calculá el precio promedio usando AVG(p.precio) (podés envolverlo en ROUND).',
    },
    {
      label: 'Ordena por total DESC',
      regex: /\border\s+by\s+total\s+desc\b/i,
      failMsg: 'Ordená de mayor a menor cantidad con ORDER BY total DESC.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT c.nombre AS categoria, COUNT(*) AS total, ROUND(AVG(p.precio), 2) AS precio_medio FROM productos p JOIN categorias c ON p.categoria_id = c.id GROUP BY c.nombre ORDER BY total DESC;',
  successFeedback:
    '¡Muy bien! Combinaste JOIN, GROUP BY, COUNT(*) y AVG() ordenando por total descendente.',
  failRowsMsg:
    'Revisá los alias categoria, total y precio_medio, el GROUP BY c.nombre y ORDER BY total DESC.',
  emptyExecHint:
    'Uní productos p con categorias c ON p.categoria_id = c.id y agrupá por c.nombre.',
});

export const validateGroupByReto3 = createGroupingValidator({
  expectedTableHint: 'pedidos',
  tableRegex: /\bfrom\s+pedidos\b/i,
  expectedColumns: ['anio', 'mes', 'total_pedidos', 'ingresos'],
  requiredPatterns: [
    {
      label: 'Usa YEAR() y MONTH()',
      regex: /\byear\s*\([\s\S]*\bmonth\s*\(/i,
      failMsg: 'Extraé el año y el mes con YEAR(fecha_pedido) y MONTH(fecha_pedido).',
    },
    {
      label: 'Usa GROUP BY',
      regex: /\bgroup\s+by\b/i,
      failMsg: 'Agrupá por año y mes con GROUP BY YEAR(fecha_pedido), MONTH(fecha_pedido).',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT YEAR(fecha_pedido) AS anio, MONTH(fecha_pedido) AS mes, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos FROM pedidos GROUP BY YEAR(fecha_pedido), MONTH(fecha_pedido) ORDER BY anio, mes;',
  successFeedback:
    '¡Impecable! Agrupaste pedidos por año y mes para armar un resumen mensual de ingresos.',
  failRowsMsg:
    'Verificá los alias anio, mes, total_pedidos e ingresos, y ordená por anio, mes.',
  emptyExecHint:
    'Agrupá pedidos por YEAR(fecha_pedido) y MONTH(fecha_pedido) calculando COUNT(*) y SUM(total).',
});

// ---------------------------------------------------------------------------
// 6.2 HAVING
// ---------------------------------------------------------------------------
export const validateHavingReto1 = createGroupingValidator({
  expectedTableHint: 'productos y categorias',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bjoin\s+categorias\b|\bfrom\s+categorias\b[\s\S]*\bjoin\s+productos\b/i,
  expectedColumns: ['categoria', 'total_productos'],
  requiredPatterns: [
    {
      label: 'Usa GROUP BY',
      regex: /\bgroup\s+by\b/i,
      failMsg: 'Agrupá primero por c.nombre usando GROUP BY.',
    },
    {
      label: 'Usa HAVING',
      regex: /\bhaving\b/i,
      failMsg: 'Filtrá los grupos con más de 2 productos usando HAVING (no WHERE).',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT c.nombre AS categoria, COUNT(*) AS total_productos FROM productos p JOIN categorias c ON p.categoria_id = c.id GROUP BY c.nombre HAVING total_productos > 2 ORDER BY total_productos DESC;',
  successFeedback:
    '¡Excelente! Filtraste solo las categorías con más de 2 productos usando HAVING.',
  failRowsMsg:
    'Verificá HAVING total_productos > 2 (o COUNT(*) > 2) y ORDER BY total_productos DESC.',
  emptyExecHint:
    'Agrupá por c.nombre, filtrá con HAVING total_productos > 2 y ordená por total_productos DESC.',
});

export const validateHavingReto2 = createGroupingValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bjoin\s+pedidos\b|\bfrom\s+pedidos\b[\s\S]*\bjoin\s+clientes\b/i,
  expectedColumns: ['nombre', 'apellidos', 'pedidos', 'gasto_total'],
  requiredPatterns: [
    {
      label: 'Usa SUM()',
      regex: /\bsum\s*\(/i,
      failMsg: 'Sumá el gasto de cada cliente con SUM(p.total) AS gasto_total.',
    },
    {
      label: 'Usa HAVING',
      regex: /\bhaving\b/i,
      failMsg: 'Filtrá clientes con gasto mayor a 500 usando HAVING.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT cl.nombre, cl.apellidos, COUNT(p.id) AS pedidos, ROUND(SUM(p.total), 2) AS gasto_total FROM clientes cl JOIN pedidos p ON cl.id = p.cliente_id GROUP BY cl.id, cl.nombre, cl.apellidos HAVING gasto_total > 500 ORDER BY gasto_total DESC;',
  successFeedback:
    '¡Muy bien! Combinaste JOIN, GROUP BY y HAVING con SUM() para identificar a los mejores compradores.',
  failRowsMsg:
    'Revisá las columnas nombre, apellidos, pedidos y gasto_total, HAVING gasto_total > 500 y ORDER BY gasto_total DESC.',
  emptyExecHint:
    'Uní clientes cl con pedidos p, agrupá por cl.id, cl.nombre, cl.apellidos y filtrá HAVING gasto_total > 500.',
});

export const validateHavingReto3 = createGroupingValidator({
  expectedTableHint: 'pedidos',
  tableRegex: /\bfrom\s+pedidos\b/i,
  expectedColumns: ['estado', 'total', 'media'],
  requiredPatterns: [
    {
      label: 'Usa WHERE para excluir cancelado',
      regex: /\bwhere\b[\s\S]*cancelado/i,
      failMsg: "Primero filtrá las filas individuales con WHERE estado != 'cancelado'.",
    },
    {
      label: 'Usa GROUP BY estado',
      regex: /\bgroup\s+by\s+estado\b/i,
      failMsg: 'Agrupá por estado después del WHERE.',
    },
    {
      label: 'Usa HAVING',
      regex: /\bhaving\b/i,
      failMsg: 'Filtrá los grupos con al menos 2 pedidos usando HAVING total >= 2.',
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT estado, COUNT(*) AS total, ROUND(AVG(total), 2) AS media FROM pedidos WHERE estado != 'cancelado' GROUP BY estado HAVING total >= 2 ORDER BY total DESC;",
  successFeedback:
    '¡Impecable! Usaste WHERE antes de agrupar y HAVING después de agrupar en la misma consulta.',
  failRowsMsg:
    "Revisá WHERE estado != 'cancelado', GROUP BY estado, HAVING total >= 2 y ORDER BY total DESC.",
  emptyExecHint:
    "Combiná WHERE estado != 'cancelado', GROUP BY estado y HAVING total >= 2.",
});

// ---------------------------------------------------------------------------
// 6.3 HAVING COUNT
// ---------------------------------------------------------------------------
export const validateHavingCountReto1 = createGroupingValidator({
  expectedTableHint: 'clientes',
  tableRegex: /\bfrom\s+clientes\b/i,
  expectedColumns: ['ciudad', 'total_clientes'],
  requiredPatterns: [
    {
      label: 'Usa COUNT(*)',
      regex: /\bcount\s*\(\s*\*\s*\)/i,
      failMsg: 'Contá cuántos clientes hay por ciudad con COUNT(*) AS total_clientes.',
    },
    {
      label: 'Usa GROUP BY ciudad',
      regex: /\bgroup\s+by\s+ciudad\b/i,
      failMsg: 'Agrupá por ciudad usando GROUP BY ciudad.',
    },
    {
      label: 'Usa HAVING',
      regex: /\bhaving\b/i,
      failMsg: 'Quedate solo con ciudades duplicadas usando HAVING total_clientes > 1.',
    },
  ],
  referenceSql:
    'SELECT ciudad, COUNT(*) AS total_clientes FROM clientes GROUP BY ciudad HAVING total_clientes > 1 ORDER BY total_clientes DESC;',
  successFeedback:
    '¡Excelente! Detectaste las ciudades con más de un cliente usando el patrón clásico de duplicados.',
  failRowsMsg:
    'Verificá GROUP BY ciudad y HAVING total_clientes > 1 (o COUNT(*) > 1).',
  emptyExecHint:
    'Agrupá clientes por ciudad y filtrá con HAVING total_clientes > 1.',
});

export const validateHavingCountReto2 = createGroupingValidator({
  expectedTableHint: 'pedidos y empleados',
  tableRegex: /\bfrom\s+pedidos\b[\s\S]*\bjoin\s+empleados\b|\bfrom\s+empleados\b[\s\S]*\bjoin\s+pedidos\b/i,
  expectedColumns: ['empleado', 'clientes_atendidos'],
  requiredPatterns: [
    {
      label: 'Usa COUNT(DISTINCT ...)',
      regex: /\bcount\s*\(\s*distinct\b/i,
      failMsg: 'Contá clientes únicos dentro de cada grupo con COUNT(DISTINCT p.cliente_id).',
    },
    {
      label: 'Usa HAVING',
      regex: /\bhaving\b/i,
      failMsg: 'Filtrá los empleados con 3 o más clientes distintos usando HAVING.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT e.nombre AS empleado, COUNT(DISTINCT p.cliente_id) AS clientes_atendidos FROM pedidos p JOIN empleados e ON p.empleado_id = e.id GROUP BY e.id, e.nombre HAVING clientes_atendidos >= 3 ORDER BY clientes_atendidos DESC;',
  successFeedback:
    '¡Muy bien! Usaste COUNT(DISTINCT) dentro de HAVING para contar clientes únicos por vendedor.',
  failRowsMsg:
    'Revisá COUNT(DISTINCT p.cliente_id) AS clientes_atendidos, HAVING clientes_atendidos >= 3 y ORDER BY clientes_atendidos DESC.',
  emptyExecHint:
    'Uní pedidos p con empleados e, agrupá por e.id, e.nombre y filtrá HAVING clientes_atendidos >= 3.',
});

export const validateHavingCountReto3 = createGroupingValidator({
  expectedTableHint: 'productos y categorias',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bjoin\s+categorias\b|\bfrom\s+categorias\b[\s\S]*\bjoin\s+productos\b/i,
  expectedColumns: ['categoria', 'precio_min', 'precio_max', 'rango_precios'],
  requiredPatterns: [
    {
      label: 'Usa MIN() y MAX()',
      regex: /\bmin\s*\([\s\S]*\bmax\s*\(|\bmax\s*\([\s\S]*\bmin\s*\(/i,
      failMsg: 'Calculá MIN(p.precio), MAX(p.precio) y su diferencia MAX(p.precio) - MIN(p.precio).',
    },
    {
      label: 'Usa HAVING',
      regex: /\bhaving\b/i,
      failMsg: 'Filtrá las categorías con rango mayor a 100 usando HAVING rango_precios > 100.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT c.nombre AS categoria, MIN(p.precio) AS precio_min, MAX(p.precio) AS precio_max, ROUND(MAX(p.precio) - MIN(p.precio), 2) AS rango_precios FROM productos p JOIN categorias c ON p.categoria_id = c.id GROUP BY c.nombre HAVING rango_precios > 100 ORDER BY rango_precios DESC;',
  successFeedback:
    '¡Impecable! Comparaste dos agregaciones (MAX - MIN) y filtraste el resultado con HAVING.',
  failRowsMsg:
    'Revisá los alias categoria, precio_min, precio_max, rango_precios, HAVING rango_precios > 100 y ORDER BY rango_precios DESC.',
  emptyExecHint:
    'Calculá MIN(p.precio), MAX(p.precio) y MAX(p.precio) - MIN(p.precio) AS rango_precios agrupando por c.nombre.',
});

// ---------------------------------------------------------------------------
// 6.4 ROLLUP
// ---------------------------------------------------------------------------
export const validateRollupReto1 = createGroupingValidator({
  expectedTableHint: 'pedidos',
  tableRegex: /\bfrom\s+pedidos\b/i,
  expectedColumns: ['estado', 'total_pedidos', 'ingresos'],
  requiredPatterns: [
    {
      label: 'Usa WITH ROLLUP',
      regex: /\bwith\s+rollup\b/i,
      failMsg: 'Agregá WITH ROLLUP al final de GROUP BY estado.',
    },
  ],
  referenceSql:
    'SELECT estado, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos FROM pedidos GROUP BY estado WITH ROLLUP;',
  successFeedback:
    '¡Excelente! WITH ROLLUP generó automáticamente la fila del total general (con estado NULL).',
  failRowsMsg:
    'Revisá: SELECT estado, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos FROM pedidos GROUP BY estado WITH ROLLUP;',
  emptyExecHint:
    'Agrupá pedidos por estado agregando WITH ROLLUP al final del GROUP BY.',
});

export const validateRollupReto2 = createGroupingValidator({
  expectedTableHint: 'pedidos',
  tableRegex: /\bfrom\s+pedidos\b/i,
  expectedColumns: ['estado', 'total_pedidos', 'ingresos'],
  requiredPatterns: [
    {
      label: 'Usa IFNULL o COALESCE',
      regex: /\b(ifnull|coalesce)\s*\(/i,
      failMsg: "Reemplazá el NULL del total con IFNULL(estado, 'TOTAL') AS estado (o COALESCE).",
    },
    {
      label: 'Usa WITH ROLLUP',
      regex: /\bwith\s+rollup\b/i,
      failMsg: 'Agregá WITH ROLLUP después de GROUP BY estado.',
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT IFNULL(estado, 'TOTAL') AS estado, COUNT(*) AS total_pedidos, ROUND(SUM(total), 2) AS ingresos FROM pedidos GROUP BY estado WITH ROLLUP;",
  successFeedback:
    '¡Muy bien! Etiquetaste el total general como "TOTAL" en lugar de NULL.',
  failRowsMsg:
    "Asegurate de usar IFNULL(estado, 'TOTAL') AS estado (o COALESCE) y GROUP BY estado WITH ROLLUP.",
  emptyExecHint:
    "Reemplazá el NULL con IFNULL(estado, 'TOTAL') AS estado usando GROUP BY estado WITH ROLLUP.",
});

export const validateRollupReto3 = createGroupingValidator({
  expectedTableHint: 'pedidos',
  tableRegex: /\bfrom\s+pedidos\b/i,
  expectedColumns: ['estado', 'pedidos', 'ingresos'],
  requiredPatterns: [
    {
      label: 'Usa GROUPING()',
      regex: /\bgrouping\s*\(/i,
      failMsg: "Usá IF(GROUPING(estado), 'TOTAL', estado) AS estado para distinguir el total del ROLLUP.",
    },
    {
      label: 'Usa WITH ROLLUP',
      regex: /\bwith\s+rollup\b/i,
      failMsg: 'Agregá WITH ROLLUP al final de GROUP BY estado.',
    },
    {
      label: 'Ordena usando GROUPING()',
      regex: /\border\s+by[\s\S]*\bgrouping\s*\(/i,
      failMsg: 'Ordená manteniendo el total al final con ORDER BY GROUPING(estado), estado.',
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT IF(GROUPING(estado), 'TOTAL', estado) AS estado, COUNT(*) AS pedidos, ROUND(SUM(total), 2) AS ingresos FROM pedidos GROUP BY estado WITH ROLLUP ORDER BY GROUPING(estado), estado;",
  successFeedback:
    '¡Impecable! Dominaste GROUPING() tanto para etiquetar el total como para mantenerlo al final al ordenar.',
  failRowsMsg:
    "Revisá: IF(GROUPING(estado), 'TOTAL', estado) AS estado, GROUP BY estado WITH ROLLUP y ORDER BY GROUPING(estado), estado.",
  emptyExecHint:
    "Usá IF(GROUPING(estado), 'TOTAL', estado) AS estado junto con WITH ROLLUP y ORDER BY GROUPING(estado), estado.",
});
