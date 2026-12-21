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

interface SubqueryValidatorSpec {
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

function createSubqueryValidator(spec: SubqueryValidatorSpec) {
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
        `Revisá las tablas usadas en tu consulta: este reto trabaja con ${spec.expectedTableHint}.`,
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
// 8.1 Subconsultas
// ---------------------------------------------------------------------------
export const validateSubqReto1 = createSubqueryValidator({
  expectedTableHint: 'productos',
  tableRegex: /\bfrom\s+productos\b/i,
  expectedColumns: ['nombre', 'precio'],
  requiredPatterns: [
    {
      label: 'Usa una subconsulta con AVG(precio)',
      regex: /\(\s*select\b[\s\S]*\bavg\s*\(\s*precio\s*\)[\s\S]*\bfrom\s+productos\b/i,
      failMsg: 'Compará precio > (SELECT AVG(precio) FROM productos).',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT nombre, precio FROM productos WHERE precio > (SELECT AVG(precio) FROM productos) ORDER BY precio DESC;',
  successFeedback:
    '¡Excelente! Resolviste tu primera subconsulta escalar en WHERE comparando contra el promedio global.',
  failRowsMsg:
    'Verificá WHERE precio > (SELECT AVG(precio) FROM productos) y ORDER BY precio DESC.',
  emptyExecHint:
    'Escribí SELECT nombre, precio FROM productos WHERE precio > (SELECT AVG(precio) FROM productos) ORDER BY precio DESC;',
});

export const validateSubqReto2 = createSubqueryValidator({
  expectedTableHint: 'productos',
  tableRegex: /\bfrom\s+productos\b/i,
  expectedColumns: ['nombre', 'precio', 'categoria_id'],
  requiredPatterns: [
    {
      label: 'Usa IN (SELECT ...)',
      regex: /\bin\s*\(\s*select\b/i,
      failMsg: 'Usá WHERE categoria_id IN (SELECT categoria_id FROM productos GROUP BY categoria_id HAVING COUNT(*) > 3).',
    },
    {
      label: 'Agrupa en la subconsulta con HAVING COUNT(*)',
      regex: /\bgroup\s+by\b[\s\S]*\bhaving\s+count\s*\(\s*\*\s*\)\s*>\s*3\b/i,
      failMsg: 'Dentro de la subconsulta agrupá por categoria_id y filtrá HAVING COUNT(*) > 3.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT nombre, precio, categoria_id FROM productos WHERE categoria_id IN (SELECT categoria_id FROM productos GROUP BY categoria_id HAVING COUNT(*) > 3) ORDER BY nombre;',
  successFeedback:
    '¡Muy bien! Combinaste una subconsulta de columna con IN, GROUP BY y HAVING.',
  failRowsMsg:
    'Revisá nombre, precio, categoria_id, HAVING COUNT(*) > 3 y ORDER BY nombre.',
  emptyExecHint:
    'Usá categoria_id IN (SELECT categoria_id FROM productos GROUP BY categoria_id HAVING COUNT(*) > 3) ORDER BY nombre;',
});

export const validateSubqReto3 = createSubqueryValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /\bfrom\s*\(\s*select\b[\s\S]*\bclientes\b[\s\S]*\bpedidos\b/i,
  expectedColumns: ['nombre', 'total_pedidos', 'gasto_total'],
  requiredPatterns: [
    {
      label: 'Usa una tabla derivada en FROM con alias',
      regex: /\bfrom\s*\(\s*select\b[\s\S]*\)\s+(?:as\s+)?[a-z_][a-z0-9_]*\b/i,
      failMsg: 'Envolvé la consulta agrupada en FROM (SELECT ...) AS resumen.',
    },
    {
      label: 'Filtra el alias gasto_total > 1000 en el WHERE externo',
      regex: /\bwhere\s+gasto_total\s*>\s*1000\b/i,
      failMsg: 'Filtrá la tabla derivada con WHERE gasto_total > 1000.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT nombre, total_pedidos, gasto_total FROM (SELECT cl.nombre, COUNT(p.id) AS total_pedidos, ROUND(SUM(p.total), 2) AS gasto_total FROM clientes cl JOIN pedidos p ON cl.id = p.cliente_id GROUP BY cl.id, cl.nombre) AS resumen WHERE gasto_total > 1000 ORDER BY gasto_total DESC;',
  successFeedback:
    '¡Impecable! Pre-agregaste con una tabla derivada en FROM y filtraste el alias gasto_total afuera.',
  failRowsMsg:
    'Revisá las columnas nombre, total_pedidos, gasto_total, WHERE gasto_total > 1000 y ORDER BY gasto_total DESC.',
  emptyExecHint:
    'Usá FROM (SELECT cl.nombre, COUNT(p.id) AS total_pedidos, ROUND(SUM(p.total), 2) AS gasto_total ...) AS resumen WHERE gasto_total > 1000;',
});

// ---------------------------------------------------------------------------
// 8.2 Subconsultas correlacionadas
// ---------------------------------------------------------------------------
export const validateCorrSubqReto1 = createSubqueryValidator({
  expectedTableHint: 'productos y categorias',
  tableRegex: /\bfrom\s+productos\b[\s\S]*\bjoin\s+categorias\b/i,
  expectedColumns: ['producto', 'precio', 'categoria'],
  requiredPatterns: [
    {
      label: 'Usa subconsulta correlacionada por categoria_id',
      regex: /\(\s*select\b[\s\S]*\bavg\s*\([\s\S]*\bwhere\b[\s\S]*categoria_id\s*=\s*[a-z_][a-z0-9_]*\.categoria_id/i,
      failMsg: 'Relacioná la subconsulta con la fila externa usando WHERE p2.categoria_id = p.categoria_id.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT p.nombre AS producto, p.precio, c.nombre AS categoria FROM productos p JOIN categorias c ON p.categoria_id = c.id WHERE p.precio > (SELECT AVG(p2.precio) FROM productos p2 WHERE p2.categoria_id = p.categoria_id) ORDER BY c.nombre, p.precio DESC;',
  successFeedback:
    '¡Excelente! Filtraste cada producto comparándolo únicamente contra el promedio de su propia categoría.',
  failRowsMsg:
    'Revisá los alias producto, precio, categoria y ORDER BY c.nombre, p.precio DESC.',
  emptyExecHint:
    'Compará p.precio > (SELECT AVG(p2.precio) FROM productos p2 WHERE p2.categoria_id = p.categoria_id).',
});

export const validateCorrSubqReto2 = createSubqueryValidator({
  expectedTableHint: 'empleados',
  tableRegex: /\bfrom\s+empleados\b/i,
  expectedColumns: ['nombre', 'puesto', 'salario'],
  requiredPatterns: [
    {
      label: 'Usa subconsulta correlacionada por supervisor_id',
      regex: /\(\s*select\b[\s\S]*\bavg\s*\([\s\S]*\bwhere\b[\s\S]*supervisor_id\s*=\s*[a-z_][a-z0-9_]*\.supervisor_id/i,
      failMsg: 'Compará e2.supervisor_id = e.supervisor_id dentro de la subconsulta correlacionada.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT e.nombre, e.puesto, e.salario FROM empleados e WHERE e.salario > (SELECT AVG(e2.salario) FROM empleados e2 WHERE e2.supervisor_id = e.supervisor_id) ORDER BY e.salario DESC;',
  successFeedback:
    '¡Muy bien! Identificaste a quienes ganan más que el promedio de los empleados con su mismo supervisor.',
  failRowsMsg:
    'Verificá e.nombre, e.puesto, e.salario, la correlación supervisor_id y ORDER BY e.salario DESC.',
  emptyExecHint:
    'Usá WHERE e.salario > (SELECT AVG(e2.salario) FROM empleados e2 WHERE e2.supervisor_id = e.supervisor_id) ORDER BY e.salario DESC;',
});

export const validateCorrSubqReto3 = createSubqueryValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /^(?=[\s\S]*\bfrom\s+clientes\b)(?=[\s\S]*\bfrom\s+pedidos\b)/i,
  expectedColumns: ['nombre', 'total_pedidos', 'pedido_mayor'],
  requiredPatterns: [
    {
      label: 'Usa dos subconsultas correlacionadas en SELECT',
      regex: /\(\s*select\s+count\s*\(\s*\*\s*\)[\s\S]*\)\s+as\s+total_pedidos[\s\S]*\(\s*select\s+max\s*\([\s\S]*\)\s+as\s+pedido_mayor/i,
      failMsg: 'Escribí dos subconsultas correlacionadas en SELECT: una con COUNT(*) AS total_pedidos y otra con MAX(p.total) AS pedido_mayor.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT cl.nombre, (SELECT COUNT(*) FROM pedidos p WHERE p.cliente_id = cl.id) AS total_pedidos, (SELECT MAX(p.total) FROM pedidos p WHERE p.cliente_id = cl.id) AS pedido_mayor FROM clientes cl ORDER BY total_pedidos DESC, cl.nombre LIMIT 5;',
  successFeedback:
    '¡Impecable! Calculaste métricas por cliente usando subconsultas correlacionadas directo en el SELECT.',
  failRowsMsg:
    'Revisá los alias total_pedidos y pedido_mayor, ORDER BY total_pedidos DESC, cl.nombre y LIMIT 5.',
  emptyExecHint:
    'Usá SELECT cl.nombre, (SELECT COUNT(*) ...) AS total_pedidos, (SELECT MAX(p.total) ...) AS pedido_mayor FROM clientes cl ORDER BY total_pedidos DESC, cl.nombre LIMIT 5;',
});

// ---------------------------------------------------------------------------
// 8.3 EXISTS
// ---------------------------------------------------------------------------
export const validateExistsReto1 = createSubqueryValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bexists\s*\(\s*select\b[\s\S]*\bfrom\s+pedidos\b/i,
  expectedColumns: ['nombre', 'apellidos', 'email'],
  requiredPatterns: [
    {
      label: 'Usa NOT EXISTS',
      regex: /\bnot\s+exists\s*\(\s*select\b/i,
      failMsg: 'Usá WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = cl.id).',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT cl.nombre, cl.apellidos, cl.email FROM clientes cl WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = cl.id) ORDER BY cl.nombre;',
  successFeedback:
    '¡Excelente! NOT EXISTS es el patrón más seguro contra NULLs para detectar clientes sin pedidos.',
  failRowsMsg:
    'Verificá nombre, apellidos, email, NOT EXISTS con p.cliente_id = cl.id y ORDER BY cl.nombre.',
  emptyExecHint:
    'Escribí SELECT cl.nombre, cl.apellidos, cl.email FROM clientes cl WHERE NOT EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = cl.id) ORDER BY cl.nombre;',
});

export const validateExistsReto2 = createSubqueryValidator({
  expectedTableHint: 'categorias y productos',
  tableRegex: /\bfrom\s+categorias\b[\s\S]*\bexists\s*\(\s*select\b[\s\S]*\bfrom\s+productos\b/i,
  expectedColumns: ['nombre'],
  requiredPatterns: [
    {
      label: 'Usa NOT EXISTS',
      regex: /\bnot\s+exists\s*\(\s*select\b/i,
      failMsg: 'Usá WHERE NOT EXISTS (SELECT 1 FROM productos p WHERE p.categoria_id = c.id).',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT c.nombre FROM categorias c WHERE NOT EXISTS (SELECT 1 FROM productos p WHERE p.categoria_id = c.id) ORDER BY c.nombre;',
  successFeedback:
    '¡Muy bien! Encontraste todas las categorías vacías (sin productos directos) usando NOT EXISTS.',
  failRowsMsg:
    'Revisá la correlación p.categoria_id = c.id y ORDER BY c.nombre.',
  emptyExecHint:
    'Escribí SELECT c.nombre FROM categorias c WHERE NOT EXISTS (SELECT 1 FROM productos p WHERE p.categoria_id = c.id) ORDER BY c.nombre;',
});

export const validateExistsReto3 = createSubqueryValidator({
  expectedTableHint: 'clientes y pedidos',
  tableRegex: /\bfrom\s+clientes\b[\s\S]*\bexists\s*\(\s*select\b[\s\S]*\bfrom\s+pedidos\b/i,
  expectedColumns: ['nombre', 'apellidos'],
  requiredPatterns: [
    {
      label: 'Usa EXISTS con condiciones compuestas',
      regex: /\bexists\s*\(\s*select\b[\s\S]*\btotal\s*>\s*500\b[\s\S]*entregado|\bexists\s*\(\s*select\b[\s\S]*entregado[\s\S]*\btotal\s*>\s*500\b/i,
      failMsg: "Dentro del EXISTS combiná p.cliente_id = cl.id AND p.total > 500 AND p.estado = 'entregado'.",
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT cl.nombre, cl.apellidos FROM clientes cl WHERE EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = cl.id AND p.total > 500 AND p.estado = 'entregado') ORDER BY cl.nombre;",
  successFeedback:
    '¡Impecable! Usaste EXISTS con múltiples condiciones para encontrar clientes con pedidos entregados > 500.',
  failRowsMsg:
    "Verificá p.total > 500, p.estado = 'entregado' y ORDER BY cl.nombre.",
  emptyExecHint:
    "Filtrá con EXISTS (SELECT 1 FROM pedidos p WHERE p.cliente_id = cl.id AND p.total > 500 AND p.estado = 'entregado').",
});

// ---------------------------------------------------------------------------
// 8.4 ANY / ALL
// ---------------------------------------------------------------------------
export const validateAnyAllReto1 = createSubqueryValidator({
  expectedTableHint: 'productos',
  tableRegex: /\bfrom\s+productos\b/i,
  expectedColumns: ['nombre', 'precio'],
  requiredPatterns: [
    {
      label: 'Usa > ANY o > SOME',
      regex: />\s*(?:any|some)\s*\(\s*select\b/i,
      failMsg: 'Compará precio > ANY (SELECT precio FROM productos WHERE categoria_id = 6).',
    },
    {
      label: 'Excluye categoria_id = 6',
      regex: /\bcategoria_id\s*(?:!=|<>)\s*6\b/i,
      failMsg: 'Agregá AND categoria_id != 6 para ver solo productos fuera de Smartphones.',
    },
  ],
  orderMatters: true,
  referenceSql:
    'SELECT nombre, precio FROM productos WHERE precio > ANY (SELECT precio FROM productos WHERE categoria_id = 6) AND categoria_id != 6 ORDER BY precio DESC;',
  successFeedback:
    '¡Excelente! > ANY compara contra el mínimo del conjunto (599.99) y devuelve los productos de otras categorías que lo superan.',
  failRowsMsg:
    'Revisá > ANY (SELECT precio FROM productos WHERE categoria_id = 6), AND categoria_id != 6 y ORDER BY precio DESC.',
  emptyExecHint:
    'Usá WHERE precio > ANY (SELECT precio FROM productos WHERE categoria_id = 6) AND categoria_id != 6 ORDER BY precio DESC;',
});

export const validateAnyAllReto2 = createSubqueryValidator({
  expectedTableHint: 'empleados',
  tableRegex: /\bfrom\s+empleados\b/i,
  expectedColumns: ['nombre', 'puesto', 'salario'],
  requiredPatterns: [
    {
      label: 'Usa < ALL (SELECT ...)',
      regex: /<\s*all\s*\(\s*select\b/i,
      failMsg: "Usá WHERE salario < ALL (SELECT salario FROM empleados WHERE puesto LIKE 'Director%').",
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT nombre, puesto, salario FROM empleados WHERE salario < ALL (SELECT salario FROM empleados WHERE puesto LIKE 'Director%') ORDER BY salario DESC;",
  successFeedback:
    '¡Muy bien! < ALL exige ser menor que todos los directores (menor que el mínimo, 52000).',
  failRowsMsg:
    "Revisá < ALL (SELECT salario FROM empleados WHERE puesto LIKE 'Director%') y ORDER BY salario DESC.",
  emptyExecHint:
    "Escribí SELECT nombre, puesto, salario FROM empleados WHERE salario < ALL (SELECT salario FROM empleados WHERE puesto LIKE 'Director%') ORDER BY salario DESC;",
});

export const validateAnyAllReto3 = createSubqueryValidator({
  expectedTableHint: 'pedidos',
  tableRegex: /\bfrom\s+pedidos\b/i,
  expectedColumns: ['id', 'total', 'estado'],
  requiredPatterns: [
    {
      label: 'Usa > ALL (SELECT ...)',
      regex: />\s*all\s*\(\s*select\b/i,
      failMsg: "Usá WHERE total > ALL (SELECT total FROM pedidos WHERE estado = 'cancelado').",
    },
  ],
  orderMatters: true,
  referenceSql:
    "SELECT id, total, estado FROM pedidos WHERE total > ALL (SELECT total FROM pedidos WHERE estado = 'cancelado') ORDER BY total DESC;",
  successFeedback:
    '¡Impecable! Comparaste el importe de cada pedido contra todos los pedidos cancelados usando > ALL.',
  failRowsMsg:
    "Revisá id, total, estado, WHERE total > ALL (... 'cancelado') y ORDER BY total DESC.",
  emptyExecHint:
    "Escribí SELECT id, total, estado FROM pedidos WHERE total > ALL (SELECT total FROM pedidos WHERE estado = 'cancelado') ORDER BY total DESC;",
});
