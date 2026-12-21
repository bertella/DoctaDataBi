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

interface JoinsValidatorSpec {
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

function createJoinsValidator(spec: JoinsValidatorSpec) {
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
        `Revisá las tablas usadas en FROM / JOIN: este reto trabaja con ${spec.expectedTableHint}.`,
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
// 7.1 INNER JOIN
// ---------------------------------------------------------------------------
export const validateInnerJoinReto1 = createJoinsValidator({
  expectedTableHint: 'productos y categorias',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bjoin\s+categorias\b|\bfrom\s+categorias\b[\s\S]*\bjoin\s+productos\b/i,
  expectedColumns: ['producto', 'precio', 'categoria'],
  requiredPatterns: [
    {
      label: 'Usa JOIN ... ON',
      regex: /\bjoin\b[\s\S]*\bon\b/i,
      failMsg: 'Usá sintaxis explícita INNER JOIN categorias c ON p.categoria_id = c.id.',
    },
  ],
  referenceSql:
    'SELECT p.nombre AS producto, p.precio, c.nombre AS categoria FROM productos p INNER JOIN categorias c ON p.categoria_id = c.id;',
  successFeedback:
    '¡Excelente! Uniste productos con categorias usando INNER JOIN ... ON y alias de columna claros.',
  failRowsMsg:
    'Revisá los alias producto, precio y categoria y la condición ON p.categoria_id = c.id.',
  emptyExecHint:
    'Escribí SELECT p.nombre AS producto, p.precio, c.nombre AS categoria FROM productos p INNER JOIN categorias c ON p.categoria_id = c.id;',
});

export const validateInnerJoinReto2 = createJoinsValidator({
  expectedTableHint: 'pedidos, clientes y empleados',
  tableRegex: /\bfrom\s+pedidos\b[\s\S]*\bjoin\s+clientes\b[\s\S]*\bjoin\s+empleados\b|\bfrom\s+pedidos\b[\s\S]*\bjoin\s+empleados\b[\s\S]*\bjoin\s+clientes\b/i,
  expectedColumns: ['pedido', 'cliente', 'empleado', 'total'],
  requiredPatterns: [
    {
      label: 'Encadena dos JOIN ... ON',
      regex: /\bjoin\b[\s\S]*\bon\b[\s\S]*\bjoin\b[\s\S]*\bon\b/i,
      failMsg: 'Encadená dos INNER JOIN: uno con clientes cl y otro con empleados e.',
    },
    {
      label: "Filtra WHERE p.estado = 'entregado'",
      regex: /\bwhere\b[\s\S]*entregado/i,
      failMsg: "Filtrá únicamente los pedidos con estado 'entregado'.",
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT p.id AS pedido, cl.nombre AS cliente, e.nombre AS empleado, p.total FROM pedidos p INNER JOIN clientes cl ON p.cliente_id = cl.id INNER JOIN empleados e ON p.empleado_id = e.id WHERE p.estado = 'entregado' ORDER BY p.total DESC;",
  successFeedback:
    '¡Muy bien! Combinaste tres tablas en una sola consulta y filtraste los pedidos entregados.',
  failRowsMsg:
    "Revisá las columnas pedido, cliente, empleado y total, el filtro 'entregado' y ORDER BY p.total DESC.",
  emptyExecHint:
    "Uní pedidos p con clientes cl y empleados e, filtrá p.estado = 'entregado' y ordená por p.total DESC.",
});

export const validateInnerJoinReto3 = createJoinsValidator({
  expectedTableHint: 'pedidos y empleados',
  tableRegex: /\bfrom\s+pedidos\b[\s\S]*\bjoin\s+empleados\b|\bfrom\s+empleados\b[\s\S]*\bjoin\s+pedidos\b/i,
  expectedColumns: ['empleado', 'puesto', 'pedidos', 'ingresos'],
  requiredPatterns: [
    {
      label: 'Usa JOIN y GROUP BY',
      regex: /\bjoin\b[\s\S]*\bon\b[\s\S]*\bgroup\s+by\b/i,
      failMsg: 'Uní pedidos con empleados y agrupá por e.id, e.nombre, e.puesto.',
    },
    {
      label: 'Usa SUM()',
      regex: /\bsum\s*\(/i,
      failMsg: 'Calculá los ingresos totales con ROUND(SUM(p.total), 2) AS ingresos.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT e.nombre AS empleado, e.puesto, COUNT(*) AS pedidos, ROUND(SUM(p.total), 2) AS ingresos FROM pedidos p INNER JOIN empleados e ON p.empleado_id = e.id GROUP BY e.id, e.nombre, e.puesto ORDER BY ingresos DESC;',
  successFeedback:
    '¡Impecable! Cruzaste INNER JOIN con GROUP BY para calcular los ingresos por empleado.',
  failRowsMsg:
    'Verificá empleado, puesto, pedidos e ingresos, GROUP BY e.id, e.nombre, e.puesto y ORDER BY ingresos DESC.',
  emptyExecHint:
    'Uní pedidos p con empleados e ON p.empleado_id = e.id, agrupá y ordená por ingresos DESC.',
});

// ---------------------------------------------------------------------------
// 7.2 LEFT JOIN
// ---------------------------------------------------------------------------
export const validateLeftJoinReto1 = createJoinsValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bleft\s+(?:outer\s+)?join\s+pedidos\b/i,
  expectedColumns: ['nombre', 'apellidos', 'email'],
  requiredPatterns: [
    {
      label: 'Usa LEFT JOIN',
      regex: /\bleft\s+(?:outer\s+)?join\b/i,
      failMsg: 'Usá LEFT JOIN para conservar todos los clientes aunque no tengan pedidos.',
    },
    {
      label: 'Filtra con IS NULL',
      regex: /\bis\s+null\b/i,
      failMsg: 'Filtrá los clientes sin compras con WHERE p.id IS NULL.',
    },
  ],
  referenceSql:
    'SELECT cl.nombre, cl.apellidos, cl.email FROM clientes cl LEFT JOIN pedidos p ON cl.id = p.cliente_id WHERE p.id IS NULL;',
  successFeedback:
    '¡Excelente! Usaste el patrón LEFT JOIN + WHERE ... IS NULL para detectar los clientes sin pedidos.',
  failRowsMsg:
    'Verificá LEFT JOIN pedidos p ON cl.id = p.cliente_id y WHERE p.id IS NULL.',
  emptyExecHint:
    'Escribí SELECT cl.nombre, cl.apellidos, cl.email FROM clientes cl LEFT JOIN pedidos p ON cl.id = p.cliente_id WHERE p.id IS NULL;',
});

export const validateLeftJoinReto2 = createJoinsValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bleft\s+(?:outer\s+)?join\s+pedidos\b/i,
  expectedColumns: ['nombre', 'total_pedidos', 'gasto_total'],
  requiredPatterns: [
    {
      label: 'Usa COUNT(p.id) (no COUNT(*))',
      regex: /\bcount\s*\(\s*p\.id\s*\)/i,
      failMsg: 'Usá COUNT(p.id) para que los clientes sin pedidos muestren 0 y no 1.',
    },
    {
      label: 'Usa COALESCE o IFNULL',
      regex: /\b(coalesce|ifnull)\s*\(/i,
      failMsg: 'Reemplazá el NULL del gasto total con COALESCE(SUM(p.total), 0).',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT cl.nombre, COUNT(p.id) AS total_pedidos, ROUND(COALESCE(SUM(p.total), 0), 2) AS gasto_total FROM clientes cl LEFT JOIN pedidos p ON cl.id = p.cliente_id GROUP BY cl.id, cl.nombre ORDER BY gasto_total DESC, cl.nombre;',
  successFeedback:
    '¡Muy bien! Evitaste la trampa de COUNT(*) y convertiste los NULL en 0 con COALESCE.',
  failRowsMsg:
    'Revisá COUNT(p.id), COALESCE(SUM(p.total), 0), GROUP BY cl.id, cl.nombre y ORDER BY gasto_total DESC, cl.nombre.',
  emptyExecHint:
    'Usá LEFT JOIN pedidos p, COUNT(p.id) y COALESCE(SUM(p.total), 0) AS gasto_total.',
});

export const validateLeftJoinReto3 = createJoinsValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bleft\s+(?:outer\s+)?join\s+pedidos\b/i,
  expectedColumns: ['nombre', 'pedidos_entregados'],
  requiredPatterns: [
    {
      label: "Pone estado = 'entregado' en el ON",
      regex: /\bon\b[\s\S]*\band\b[\s\S]*entregado/i,
      failMsg: "Poné AND p.estado = 'entregado' dentro de la cláusula ON (no en WHERE) para no perder clientes con 0.",
    },
    {
      label: 'Usa COUNT(p.id)',
      regex: /\bcount\s*\(\s*p\.id\s*\)/i,
      failMsg: 'Contá con COUNT(p.id) AS pedidos_entregados.',
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT cl.nombre, COUNT(p.id) AS pedidos_entregados FROM clientes cl LEFT JOIN pedidos p ON cl.id = p.cliente_id AND p.estado = 'entregado' GROUP BY cl.id, cl.nombre ORDER BY pedidos_entregados DESC, cl.nombre;",
  successFeedback:
    '¡Impecable! Filtrar dentro del ON preservó a todos los clientes mostrando 0 cuando no tienen entregados.',
  failRowsMsg:
    "Revisá que AND p.estado = 'entregado' esté en el ON y ordená por pedidos_entregados DESC, cl.nombre.",
  emptyExecHint:
    "Poné AND p.estado = 'entregado' en el ON del LEFT JOIN y contá COUNT(p.id).",
});

// ---------------------------------------------------------------------------
// 7.3 RIGHT JOIN
// ---------------------------------------------------------------------------
export const validateRightJoinReto1 = createJoinsValidator({
  expectedTableHint: 'productos y categorias',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bright\s+(?:outer\s+)?join\s+categorias\b/i,
  expectedColumns: ['producto', 'categoria'],
  requiredPatterns: [
    {
      label: 'Usa RIGHT JOIN',
      regex: /\bright\s+(?:outer\s+)?join\b/i,
      failMsg: 'Usá RIGHT JOIN categorias c para preservar todas las categorías aunque no tengan productos.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT p.nombre AS producto, c.nombre AS categoria FROM productos p RIGHT JOIN categorias c ON p.categoria_id = c.id ORDER BY c.nombre, p.nombre;',
  successFeedback:
    '¡Excelente! RIGHT JOIN conservó todas las categorías, incluidas las que no tienen productos directos.',
  failRowsMsg:
    'Verificá: FROM productos p RIGHT JOIN categorias c ON p.categoria_id = c.id ORDER BY c.nombre, p.nombre.',
  emptyExecHint:
    'Escribí FROM productos p RIGHT JOIN categorias c ON p.categoria_id = c.id ORDER BY c.nombre, p.nombre;',
});

export const validateRightJoinReto2 = createJoinsValidator({
  expectedTableHint: 'productos y categorias',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bright\s+(?:outer\s+)?join\s+categorias\b/i,
  expectedColumns: ['categoria'],
  requiredPatterns: [
    {
      label: 'Usa RIGHT JOIN',
      regex: /\bright\s+(?:outer\s+)?join\b/i,
      failMsg: 'Usá RIGHT JOIN categorias c.',
    },
    {
      label: 'Filtra WHERE p.id IS NULL',
      regex: /\bwhere\b[\s\S]*\bis\s+null\b/i,
      failMsg: 'Filtrá las categorías sin productos con WHERE p.id IS NULL.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT c.nombre AS categoria FROM productos p RIGHT JOIN categorias c ON p.categoria_id = c.id WHERE p.id IS NULL ORDER BY c.nombre;',
  successFeedback:
    '¡Muy bien! Identificaste las categorías sin productos directos usando RIGHT JOIN + IS NULL.',
  failRowsMsg:
    'Revisá WHERE p.id IS NULL y ORDER BY c.nombre.',
  emptyExecHint:
    'Filtrá con WHERE p.id IS NULL después de RIGHT JOIN categorias c.',
});

export const validateRightJoinReto3 = createJoinsValidator({
  expectedTableHint: 'clientes, pedidos y empleados',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bjoin\s+pedidos\b[\s\S]*\bright\s+(?:outer\s+)?join\s+empleados\b/i,
  expectedColumns: ['cliente', 'pedido', 'empleado', 'puesto'],
  requiredPatterns: [
    {
      label: 'Encadena INNER JOIN con RIGHT JOIN',
      regex: /\bjoin\b[\s\S]*\bon\b[\s\S]*\bright\s+(?:outer\s+)?join\b[\s\S]*\bon\b/i,
      failMsg: 'Encadená INNER JOIN pedidos p con RIGHT JOIN empleados e.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT cl.nombre AS cliente, p.id AS pedido, e.nombre AS empleado, e.puesto FROM clientes cl INNER JOIN pedidos p ON cl.id = p.cliente_id RIGHT JOIN empleados e ON p.empleado_id = e.id ORDER BY e.nombre;',
  successFeedback:
    '¡Impecable! Encadenaste INNER JOIN + RIGHT JOIN para conservar a todos los empleados incluso sin pedidos.',
  failRowsMsg:
    'Revisá las columnas cliente, pedido, empleado y puesto y ORDER BY e.nombre.',
  emptyExecHint:
    'Uní clientes cl INNER JOIN pedidos p y luego RIGHT JOIN empleados e ON p.empleado_id = e.id.',
});

// ---------------------------------------------------------------------------
// 7.4 UNION
// ---------------------------------------------------------------------------
export const validateUnionReto1 = createJoinsValidator({
  expectedTableHint: 'clientes y empleados',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bunion\b[\s\S]*\bfrom\s+empleados\b/i,
  expectedColumns: ['nombre', 'email', 'tipo'],
  requiredPatterns: [
    {
      label: 'Usa UNION',
      regex: /\bunion\b/i,
      failMsg: 'Combiná ambas consultas usando el operador UNION.',
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT nombre, email, 'cliente' AS tipo FROM clientes UNION SELECT nombre, email, 'empleado' FROM empleados ORDER BY tipo, nombre;",
  successFeedback:
    '¡Excelente! Armaste un directorio unificado de clientes y empleados usando UNION.',
  failRowsMsg:
    "Revisá las columnas nombre, email y 'cliente' AS tipo / 'empleado', y ORDER BY tipo, nombre.",
  emptyExecHint:
    "Combiná SELECT nombre, email, 'cliente' AS tipo FROM clientes UNION SELECT nombre, email, 'empleado' FROM empleados ORDER BY tipo, nombre;",
});

export const validateUnionReto2 = createJoinsValidator({
  expectedTableHint: 'productos',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bunion\s+all\b[\s\S]*\bfrom\s+productos\b/i,
  expectedColumns: ['nombre', 'precio', 'rango'],
  requiredPatterns: [
    {
      label: 'Usa UNION ALL',
      regex: /\bunion\s+all\b/i,
      failMsg: 'Usá UNION ALL para combinar ambos rangos sin deduplicar.',
    },
    {
      label: 'Ordena por precio DESC',
      regex: /\border\s+by\s+precio\s+desc\b/i,
      failMsg: 'Ordená el resultado combinado con ORDER BY precio DESC.',
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT nombre, precio, 'caro' AS rango FROM productos WHERE precio > 1000 UNION ALL SELECT nombre, precio, 'barato' FROM productos WHERE precio < 50 ORDER BY precio DESC;",
  successFeedback:
    '¡Muy bien! Combinaste productos caros y baratos en un solo listado ordenado por precio.',
  failRowsMsg:
    "Revisá precio > 1000 con 'caro' AS rango, precio < 50 con 'barato', UNION ALL y ORDER BY precio DESC.",
  emptyExecHint:
    "Combiná los productos > 1000 ('caro') y < 50 ('barato') con UNION ALL ORDER BY precio DESC;",
});

export const validateUnionReto3 = createJoinsValidator({
  expectedTableHint: 'pedidos',
  tableRegex: /\bfrom\s+pedidos\b[\s\S]*\bunion\s+all\b[\s\S]*\bfrom\s+pedidos\b/i,
  expectedColumns: ['periodo', 'pedidos', 'ingresos'],
  requiredPatterns: [
    {
      label: 'Usa UNION ALL',
      regex: /\bunion\s+all\b/i,
      failMsg: 'Uní los dos periodos con UNION ALL.',
    },
    {
      label: 'Usa COUNT(*) y SUM()',
      regex: /\bcount\s*\(\s*\*\s*\)[\s\S]*\bsum\s*\(/i,
      failMsg: 'Calculá COUNT(*) AS pedidos y ROUND(COALESCE(SUM(total), 0), 2) AS ingresos en ambos SELECT.',
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT 'Q4 2025' AS periodo, COUNT(*) AS pedidos, ROUND(COALESCE(SUM(total), 0), 2) AS ingresos FROM pedidos WHERE fecha_pedido BETWEEN '2025-10-01' AND '2025-12-31 23:59:59' UNION ALL SELECT 'Q1 2026', COUNT(*), ROUND(COALESCE(SUM(total), 0), 2) FROM pedidos WHERE fecha_pedido BETWEEN '2026-01-01' AND '2026-03-31 23:59:59';",
  successFeedback:
    '¡Impecable! Consolidaste dos trimestres distintos en un solo informe ejecutivo con UNION ALL.',
  failRowsMsg:
    "Revisá los alias periodo, pedidos e ingresos, los rangos de Q4 2025 y Q1 2026, y COALESCE(..., 0) para Q1 2026.",
  emptyExecHint:
    "Combiná Q4 2025 y Q1 2026 con UNION ALL usando COALESCE(SUM(total), 0) para evitar NULL.",
});
