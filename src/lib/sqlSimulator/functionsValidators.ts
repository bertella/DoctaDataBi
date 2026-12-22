import type { SqlExecutionResult } from './sqlEngine';
import type { SqlRow } from './tiendaDataset';
import type {
  ChallengeCheckItem,
  ChallengeValidationResult,
} from './challengeValidator';

interface PatternCheck {
  label: string;
  regex: RegExp;
  failMsg: string;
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

function createFnValidator(opts: {
  requiredPatterns?: PatternCheck[];
  verifyRows: (
    rows: SqlRow[],
    columns: string[]
  ) => { ok: boolean; label: string; failMsg: string };
  successFeedback: string;
  emptyHint: string;
}) {
  return (
    sql: string,
    result: SqlExecutionResult,
    priorFailedAttempts = 0
  ): ChallengeValidationResult => {
    const clean = sql
      .replace(/--[^\n]*/g, '')
      .replace(/#[^\n]*/g, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .trim();

    if (!clean) {
      return makeFail(
        [{ label: 'Consulta ingresada', ok: false }],
        opts.emptyHint,
        priorFailedAttempts
      );
    }

    const checks: ChallengeCheckItem[] = [];
    const errors: string[] = [];

    for (const p of opts.requiredPatterns ?? []) {
      const ok = p.regex.test(clean);
      checks.push({ label: p.label, ok });
      if (!ok) errors.push(p.failMsg);
    }

    if (!result.ok || result.kind !== 'rows') {
      checks.push({ label: 'Consulta SELECT válida', ok: false });
      return makeFail(
        checks,
        result.ok ? 'Se esperaba una consulta SELECT.' : result.error,
        priorFailedAttempts
      );
    }
    checks.push({ label: 'Ejecución sin errores', ok: true });

    const rowCheck = opts.verifyRows(result.rows, result.columns);
    checks.push({ label: rowCheck.label, ok: rowCheck.ok });
    if (!rowCheck.ok) errors.push(rowCheck.failMsg);

    const passed = checks.every((c) => c.ok);
    if (passed) {
      return {
        passed: true,
        feedback: opts.successFeedback,
        checks,
      };
    }
    return makeFail(
      checks,
      errors[0] || 'Revisá tu consulta y volvé a intentar.',
      priorFailedAttempts
    );
  };
}

function firstRowNum(rows: SqlRow[], colHint?: string): number | null {
  if (rows.length === 0) return null;
  const r = rows[0];
  if (colHint) {
    const k = Object.keys(r).find((key) => key.toLowerCase() === colHint.toLowerCase());
    if (k && r[k] !== null && r[k] !== undefined) return Number(r[k]);
  }
  const vals = Object.values(r);
  return vals[0] !== null && vals[0] !== undefined ? Number(vals[0]) : null;
}

// ---------------------------------------------------------------------------
// 11.1 · COUNT, COUNT DISTINCT, COUNT IF
// ---------------------------------------------------------------------------
export const validateCountReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa COUNT(*) y COUNT(telefono)',
      regex: /(?=[\s\S]*\bcount\s*\(\s*\*\s*\))(?=[\s\S]*\bcount\s*\(\s*telefono\s*\))/i,
      failMsg: 'Incluí COUNT(*) y COUNT(telefono) sobre la tabla clientes.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok =
      rows.length === 1 &&
      cols.length >= 2 &&
      Number(rows[0][cols[0]]) === 9 &&
      Number(rows[0][cols[1]]) === 7;
    return {
      ok,
      label: 'Devuelve 9 clientes totales y 7 con teléfono',
      failMsg: 'Revisá que estés consultando FROM clientes con COUNT(*) y COUNT(telefono).',
    };
  },
  successFeedback:
    '¡Exacto! COUNT(*) cuenta las 9 filas y COUNT(telefono) ignora automáticamente los 2 NULL.',
  emptyHint: 'Calculá COUNT(*) AS total_clientes y COUNT(telefono) AS con_telefono FROM clientes.',
});

export const validateCountReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa COUNT(DISTINCT ciudad)',
      regex: /\bcount\s*\(\s*distinct\s+ciudad\s*\)/i,
      failMsg: 'Usá COUNT(DISTINCT ciudad) sobre la tabla clientes.',
    },
  ],
  verifyRows: (rows) => {
    const n = firstRowNum(rows);
    return {
      ok: rows.length === 1 && n === 7,
      label: 'Devuelve 7 ciudades distintas',
      failMsg: 'En clientes hay 9 filas distribuidas en 7 ciudades únicas (Madrid y Barcelona se repiten).',
    };
  },
  successFeedback:
    '¡Muy bien! COUNT(DISTINCT ciudad) elimina duplicados antes de contar.',
  emptyHint: 'Usá SELECT COUNT(DISTINCT ciudad) AS ciudades_unicas FROM clientes;',
});

export const validateCountReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa conteo condicional (IF o CASE o SUM booleano)',
      regex: /\b(count\s*\(\s*(?:if|case)\b|sum\s*\(\s*(?:precio\s*[><=]|case\b|if\b))/i,
      failMsg: 'Usá COUNT(IF(precio > 1000, 1, NULL)) o SUM(precio > 1000) o SUM(CASE WHEN ...).',
    },
  ],
  verifyRows: (rows, cols) => {
    const hasFour =
      rows.length === 1 &&
      cols.some((c) => Number(rows[0][c]) === 4) &&
      cols.some((c) => Number(rows[0][c]) === 11);
    return {
      ok: hasFour,
      label: 'Devuelve 11 productos totales y 4 con precio > 1000',
      failMsg: 'Incluí COUNT(*) AS total y el conteo condicional para precio > 1000.',
    };
  },
  successFeedback:
    '¡Excelente! Con el patrón COUNT IF podés obtener múltiples conteos en una sola pasada.',
  emptyHint: 'Usá COUNT(*) y COUNT(IF(precio > 1000, 1, NULL)) FROM productos.',
});

// ---------------------------------------------------------------------------
// 11.2 · SUM y SUM IF
// ---------------------------------------------------------------------------
export const validateSumReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa SUM(precio * stock)',
      regex: /\bsum\s*\(\s*precio\s*\*\s*stock\s*\)/i,
      failMsg: 'Multiplicá precio * stock dentro de SUM().',
    },
  ],
  verifyRows: (rows) => {
    const n = firstRowNum(rows);
    return {
      ok: rows.length === 1 && n !== null && Math.abs(n - 308405.51) < 1,
      label: 'Calcula el valor total exacto del inventario (308405.51)',
      failMsg: 'Ejecutá SELECT SUM(precio * stock) AS valor_inventario FROM productos;',
    };
  },
  successFeedback:
    '¡Impecable! SUM evalúa precio * stock fila por fila y después acumula el total.',
  emptyHint: 'Usá SELECT SUM(precio * stock) AS valor_inventario FROM productos;',
});

export const validateSumReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa SUM con IF o CASE por estado',
      regex: /\bsum\s*\(\s*(if|case)\b[\s\S]*\bentregado\b/i,
      failMsg: "Usá SUM(IF(estado = 'entregado', total, 0)) o SUM(CASE WHEN estado = 'entregado' THEN total ELSE 0 END).",
    },
  ],
  verifyRows: (rows, cols) => {
    const hasEntregado =
      rows.length === 1 &&
      cols.some((c) => Math.abs(Number(rows[0][c]) - 4244.93) < 0.5) &&
      cols.some((c) => Math.abs(Number(rows[0][c]) - 49.99) < 0.5);
    return {
      ok: hasEntregado,
      label: 'Calcula ingresos entregados (4244.93) y cancelados (49.99)',
      failMsg: "Mostrá ambas sumas condicionales para 'entregado' y 'cancelado' sobre pedidos.",
    };
  },
  successFeedback:
    '¡Excelente! Resolviste el desglose de ingresos confirmados y cancelados en una sola consulta.',
  emptyHint: 'Usá SUM(IF(estado = \'entregado\', total, 0)) y SUM(IF(estado = \'cancelado\', total, 0)) FROM pedidos.',
});

export const validateSumReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa GROUP BY y HAVING SUM',
      regex: /\bgroup\s+by\b[\s\S]*\bhaving\b[\s\S]*\bsum\s*\(/i,
      failMsg: 'Agrupá por cliente_id y filtrá HAVING SUM(total) > 1000.',
    },
  ],
  verifyRows: (rows) => {
    const ok = rows.length === 3;
    return {
      ok,
      label: 'Devuelve los 3 clientes con gasto > 1000',
      failMsg: 'Revisá que estés agrupando pedidos por cliente con HAVING SUM(total) > 1000.',
    };
  },
  successFeedback:
    '¡Perfecto! Identificaste a los clientes VIP combinando GROUP BY, SUM y HAVING.',
  emptyHint: 'Agrupá pedidos por cliente_id y filtrá HAVING SUM(total) > 1000.',
});

// ---------------------------------------------------------------------------
// 11.3 · AVG
// ---------------------------------------------------------------------------
export const validateAvgReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa ROUND y AVG',
      regex: /\bround\s*\(\s*avg\s*\(\s*precio\s*\)\s*,\s*2\s*\)/i,
      failMsg: 'Usá ROUND(AVG(precio), 2) sobre productos.',
    },
  ],
  verifyRows: (rows) => {
    const n = firstRowNum(rows);
    return {
      ok: rows.length === 1 && n !== null && Math.abs(n - 770.72) < 0.05,
      label: 'Devuelve el precio promedio redondeado (770.72)',
      failMsg: 'Ejecutá SELECT ROUND(AVG(precio), 2) AS precio_medio FROM productos;',
    };
  },
  successFeedback:
    '¡Muy bien! Combinar ROUND(..., 2) con AVG() deja el resultado listo para informes.',
  emptyHint: 'Usá SELECT ROUND(AVG(precio), 2) AS precio_medio FROM productos;',
});

export const validateAvgReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa GROUP BY y HAVING AVG',
      regex: /\bgroup\s+by\b[\s\S]*\bhaving\b[\s\S]*\bavg\s*\(/i,
      failMsg: 'Agrupá por categoría y filtrá HAVING AVG(p.precio) > 500.',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 2,
      label: 'Devuelve las 2 categorías con promedio > 500 (Portátiles y Smartphones)',
      failMsg: 'Uní productos con categorias y filtrá HAVING AVG(p.precio) > 500.',
    };
  },
  successFeedback:
    '¡Excelente! Solo Portátiles y Smartphones superan los 500 de precio promedio.',
  emptyHint: 'Agrupá por c.nombre y filtrá HAVING AVG(p.precio) > 500.',
});

export const validateAvgReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa AVG y IFNULL o COALESCE',
      regex: /\bavg\s*\(\s*(ifnull|coalesce)\s*\(/i,
      failMsg: 'Compará AVG(supervisor_id) con AVG(IFNULL(supervisor_id, 0)) en empleados.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok = rows.length === 1 && cols.length >= 2 && Number(rows[0][cols[0]]) !== Number(rows[0][cols[1]]);
    return {
      ok,
      label: 'Muestra la diferencia entre ignorar NULL y reemplazarlos por 0',
      failMsg: 'Calculá ambas medias sobre empleados.supervisor_id (tiene 1 NULL).',
    };
  },
  successFeedback:
    '¡Crack! Comprobaste en vivo cómo AVG() cambia cuando los NULL cuentan como cero.',
  emptyHint: 'Calculá ROUND(AVG(supervisor_id), 2) y ROUND(AVG(IFNULL(supervisor_id, 0)), 2) FROM empleados.',
});

// ---------------------------------------------------------------------------
// 11.4 · MIN
// ---------------------------------------------------------------------------
export const validateMinReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa MIN(precio) y MAX(precio)',
      regex: /(?=[\s\S]*\bmin\s*\(\s*precio\s*\))(?=[\s\S]*\bmax\s*\(\s*precio\s*\))/i,
      failMsg: 'Calculá MIN(precio), MAX(precio) y MAX(precio) - MIN(precio) AS rango.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok =
      rows.length === 1 &&
      cols.some((c) => Math.abs(Number(rows[0][c]) - 19.99) < 0.05) &&
      cols.some((c) => Math.abs(Number(rows[0][c]) - 1899.99) < 0.05) &&
      cols.some((c) => Math.abs(Number(rows[0][c]) - 1880) < 0.5);
    return {
      ok,
      label: 'Devuelve mínimo (19.99), máximo (1899.99) y rango (1880)',
      failMsg: 'Incluí MIN(precio), MAX(precio) y MAX(precio) - MIN(precio) FROM productos.',
    };
  },
  successFeedback:
    '¡Perfecto! El rango de 1880 muestra la amplitud real del catálogo.',
  emptyHint: 'Usá MIN(precio), MAX(precio) y MAX(precio) - MIN(precio) AS rango FROM productos.',
});

export const validateMinReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa subconsulta escalar con MIN(precio)',
      regex: /\bwhere\s+precio\s*=\s*\(\s*select\s+min\s*\(\s*precio\s*\)/i,
      failMsg: 'Usá WHERE precio = (SELECT MIN(precio) FROM productos) para obtener la fila completa.',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 1 && Number(rows[0].precio) === 19.99,
      label: 'Devuelve la fila completa del producto más barato',
      failMsg: 'Filtrá productos donde precio sea igual a (SELECT MIN(precio) FROM productos).',
    };
  },
  successFeedback:
    '¡Genial! Como MIN() solo devuelve un valor, la subconsulta te permite traer el nombre y demás columnas.',
  emptyHint: 'Mostrá nombre y precio del producto con precio = (SELECT MIN(precio) FROM productos).',
});

export const validateMinReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa GROUP BY y MIN(precio)',
      regex: /\bmin\s*\([\s\S]*\bgroup\s+by\b/i,
      failMsg: 'Agrupá por categoría con MIN(p.precio).',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 4,
      label: 'Devuelve el precio mínimo de las 4 categorías con productos',
      failMsg: 'Uní productos y categorias y agrupá por c.nombre.',
    };
  },
  successFeedback:
    '¡Excelente! Ahora sabés cuál es el precio de entrada en cada categoría.',
  emptyHint: 'Uní productos p con categorias c y agrupá por c.nombre mostrando MIN(p.precio).',
});

// ---------------------------------------------------------------------------
// 11.5 · MAX
// ---------------------------------------------------------------------------
export const validateMaxReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa MAX(fecha_pedido) y MIN(fecha_pedido)',
      regex: /(?=[\s\S]*\bmin\s*\(\s*fecha_pedido\s*\))(?=[\s\S]*\bmax\s*\(\s*fecha_pedido\s*\))/i,
      failMsg: 'Calculá MIN(fecha_pedido) y MAX(fecha_pedido) sobre pedidos.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok =
      rows.length === 1 &&
      cols.some((c) => String(rows[0][c]).startsWith('2025-10-05')) &&
      cols.some((c) => String(rows[0][c]).startsWith('2025-12-12'));
    return {
      ok,
      label: 'Devuelve primer pedido (2025-10-05) y último (2025-12-12)',
      failMsg: 'Usá MIN(fecha_pedido) y MAX(fecha_pedido) FROM pedidos.',
    };
  },
  successFeedback:
    '¡Muy bien! MAX funciona perfecto con fechas para detectar la última actividad.',
  emptyHint: 'Calculá MIN(fecha_pedido) y MAX(fecha_pedido) FROM pedidos.',
});

export const validateMaxReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa subconsulta con MAX(precio)',
      regex: /\(\s*select\s+max\s*\(\s*precio\s*\)\s+from\s+productos\s*\)/i,
      failMsg: 'Dividí precio entre (SELECT MAX(precio) FROM productos) * 100.',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 3,
      label: 'Devuelve el top 3 de productos con su % respecto al máximo',
      failMsg: 'Ordená por precio DESC y agregá LIMIT 3.',
    };
  },
  successFeedback:
    '¡Excelente! Comparar cada producto contra el máximo global da perspectiva inmediata.',
  emptyHint: 'Mostrá nombre, precio y ROUND(precio / (SELECT MAX(precio) FROM productos) * 100, 1) con LIMIT 3.',
});

export const validateMaxReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa HAVING MAX(p.precio) > 500',
      regex: /\bhaving\s+max\s*\([\s\S]*>\s*500/i,
      failMsg: 'Usá HAVING MAX(p.precio) > 500 después de GROUP BY.',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 2,
      label: 'Devuelve solo Portátiles y Smartphones',
      failMsg: 'Agrupá por categoría y filtrá HAVING MAX(p.precio) > 500.',
    };
  },
  successFeedback:
    '¡Impecable! HAVING MAX() te permite aislar las categorías con productos de alta gama.',
  emptyHint: 'Uní productos y categorias, agrupá por c.nombre y filtrá HAVING MAX(p.precio) > 500.',
});

// ---------------------------------------------------------------------------
// 11.6 · GROUP_CONCAT
// ---------------------------------------------------------------------------
export const validateGroupConcatReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa GROUP_CONCAT con SEPARATOR',
      regex: /\bgroup_concat\s*\([\s\S]*\bseparator\b/i,
      failMsg: "Incluí SEPARATOR ' | ' dentro de GROUP_CONCAT().",
    },
  ],
  verifyRows: (rows) => {
    const hasPipe = rows.some((r) =>
      Object.values(r).some((v) => String(v ?? '').includes(' | '))
    );
    return {
      ok: rows.length === 4 && hasPipe,
      label: 'Devuelve las 4 categorías con sus productos separados por " | "',
      failMsg: "Usá GROUP_CONCAT(p.nombre SEPARATOR ' | ') agrupando por c.nombre.",
    };
  },
  successFeedback:
    '¡Excelente! Lograste condensar todos los productos de cada categoría en una sola celda legible.',
  emptyHint: "Usá GROUP_CONCAT(p.nombre SEPARATOR ' | ') agrupando por c.nombre.",
});

export const validateGroupConcatReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa ORDER BY dentro de GROUP_CONCAT',
      regex: /\bgroup_concat\s*\([\s\S]*\border\s+by\b/i,
      failMsg: 'Ordená los nombres dentro de GROUP_CONCAT usando ORDER BY p.precio DESC.',
    },
  ],
  verifyRows: (rows) => {
    const text = rows.map((r) => Object.values(r).join(' ')).join(' ');
    const ok =
      rows.length === 1 &&
      text.indexOf('iPhone 15 Pro') < text.indexOf('Xiaomi 14');
    return {
      ok,
      label: 'Smartphones listados de mayor a menor precio (iPhone 15 Pro primero)',
      failMsg: "Filtrá c.nombre = 'Smartphones' y usá ORDER BY p.precio DESC dentro de GROUP_CONCAT.",
    };
  },
  successFeedback:
    '¡Perfecto! El ORDER BY interno de GROUP_CONCAT ordena la lista dentro de cada grupo.',
  emptyHint: "Filtrá WHERE c.nombre = 'Smartphones' y ordená por p.precio DESC dentro de GROUP_CONCAT.",
});

export const validateGroupConcatReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa GROUP_CONCAT(DISTINCT ...)',
      regex: /\bgroup_concat\s*\(\s*distinct\b/i,
      failMsg: 'Incluí DISTINCT dentro de GROUP_CONCAT para evitar estados repetidos.',
    },
  ],
  verifyRows: (rows) => {
    const hasDup = rows.some((r) => {
      const val = String(Object.values(r).find((v) => String(v ?? '').includes(',')) ?? '');
      if (!val) return false;
      const parts = val.split(',').map((s) => s.trim());
      return new Set(parts).size !== parts.length;
    });
    return {
      ok: rows.length >= 4 && !hasDup,
      label: 'Lista estados únicos por cliente sin duplicados',
      failMsg: 'Agrupá pedidos por cliente_id y usá GROUP_CONCAT(DISTINCT estado ...).',
    };
  },
  successFeedback:
    '¡Muy bien! Con DISTINCT eliminás repeticiones antes de armar la lista concatenada.',
  emptyHint: "Usá GROUP_CONCAT(DISTINCT estado ORDER BY estado SEPARATOR ', ') FROM pedidos GROUP BY cliente_id.",
});

// ---------------------------------------------------------------------------
// 11.7 · NOW y CURDATE
// ---------------------------------------------------------------------------
export const validateNowCurdateReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa NOW() y CURDATE()',
      regex: /(?=[\s\S]*\bnow\s*\(\s*\))(?=[\s\S]*\bcurdate\s*\(\s*\))/i,
      failMsg: 'Mostrá NOW() y CURDATE() en la misma consulta SELECT.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok =
      rows.length === 1 &&
      cols.length >= 2 &&
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(String(rows[0][cols[0]])) &&
      /^\d{4}-\d{2}-\d{2}$/.test(String(rows[0][cols[1]]));
    return {
      ok,
      label: 'Devuelve fecha+hora actual (NOW) y solo fecha (CURDATE)',
      failMsg: 'Escribí SELECT NOW() AS ahora, CURDATE() AS hoy;',
    };
  },
  successFeedback:
    '¡Perfecto! NOW() captura fecha y hora, mientras CURDATE() devuelve únicamente la fecha.',
  emptyHint: 'Escribí SELECT NOW() AS ahora, CURDATE() AS hoy;',
});

export const validateNowCurdateReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa CURRENT_DATE o CURDATE()',
      regex: /\b(current_date|curdate)\b/i,
      failMsg: 'Usá DATEDIFF(CURDATE(), fecha_contratacion) o CURRENT_DATE sobre empleados.',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 10,
      label: 'Devuelve los 10 empleados con sus días en la empresa',
      failMsg: 'Consultá FROM empleados sin limitar filas.',
    };
  },
  successFeedback:
    '¡Genial! Usar CURDATE() asegura que la antigüedad siempre se calcule al día de hoy.',
  emptyHint: 'Mostrá nombre y DATEDIFF(CURDATE(), fecha_contratacion) AS dias_empresa FROM empleados;',
});

export const validateNowCurdateReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa LAST_DAY con CURDATE()',
      regex: /\blast_day\s*\(\s*(curdate\s*\(\s*\)|current_date)/i,
      failMsg: 'Usá LAST_DAY(CURDATE()) para obtener el último día del mes actual.',
    },
  ],
  verifyRows: (rows, cols) => {
    const ok =
      rows.length === 1 &&
      cols.some((c) => /^\d{4}-\d{2}-\d{2}$/.test(String(rows[0][c])));
    return {
      ok,
      label: 'Devuelve la fecha del último día del mes actual',
      failMsg: 'Combiná CURDATE() y LAST_DAY(CURDATE()) en el SELECT.',
    };
  },
  successFeedback:
    '¡Impecable! LAST_DAY(CURDATE()) es súper útil para cierres y vencimientos mensuales.',
  emptyHint: 'Escribí SELECT CURDATE() AS hoy, LAST_DAY(CURDATE()) AS fin_de_mes;',
});

// ---------------------------------------------------------------------------
// 11.8 · DATE y DATEDIFF
// ---------------------------------------------------------------------------
export const validateDateDiffReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa DATE(fecha_pedido)',
      regex: /\bdate\s*\(\s*fecha_pedido\s*\)/i,
      failMsg: 'Aplicá DATE(fecha_pedido) en la consulta sobre pedidos.',
    },
  ],
  verifyRows: (rows) => {
    const ok =
      rows.length >= 1 &&
      rows.every((r) =>
        Object.values(r).some((v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v)))
      );
    return {
      ok,
      label: 'Extrae solo la parte YYYY-MM-DD de fecha_pedido',
      failMsg: 'Mostrá DATE(fecha_pedido) AS dia FROM pedidos.',
    };
  },
  successFeedback:
    '¡Excelente! DATE() descarta horas, minutos y segundos para comparar o agrupar por día.',
  emptyHint: 'Escribí SELECT id, DATE(fecha_pedido) AS dia FROM pedidos;',
});

export const validateDateDiffReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa DATEDIFF',
      regex: /\bdatediff\s*\(/i,
      failMsg: 'Usá DATEDIFF(fecha1, fecha2) para calcular los días de diferencia.',
    },
  ],
  verifyRows: (rows) => {
    const n = firstRowNum(rows);
    return {
      ok: rows.length === 1 && n === 10,
      label: 'Devuelve exactamente 10 días entre 2026-03-25 y 2026-03-15',
      failMsg: "Recordá el orden: DATEDIFF('2026-03-25', '2026-03-15') = primera - segunda.",
    };
  },
  successFeedback:
    '¡Muy bien! DATEDIFF siempre calcula fecha1 menos fecha2 en días enteros.',
  emptyHint: "Escribí SELECT DATEDIFF('2026-03-25', '2026-03-15') AS diferencia;",
});

export const validateDateDiffReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa DATEDIFF con GROUP BY o ABS',
      regex: /\bdatediff\s*\(/i,
      failMsg: 'Usá DATEDIFF(MAX(fecha_pedido), MIN(fecha_pedido)) FROM pedidos.',
    },
  ],
  verifyRows: (rows) => {
    const n = firstRowNum(rows);
    return {
      ok: rows.length === 1 && n === 68,
      label: 'Calcula los 68 días entre el primer y el último pedido',
      failMsg: 'Usá DATEDIFF(MAX(fecha_pedido), MIN(fecha_pedido)) AS dias_operacion FROM pedidos.',
    };
  },
  successFeedback:
    '¡Crack! Combinaste funciones de agregación y DATEDIFF para medir el período de operación.',
  emptyHint: 'SELECT DATEDIFF(MAX(fecha_pedido), MIN(fecha_pedido)) AS dias_operacion FROM pedidos;',
});

// ---------------------------------------------------------------------------
// 11.9 · YEAR, MONTH y DAY
// ---------------------------------------------------------------------------
export const validateYmdReto1 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa YEAR(fecha_contratacion) con GROUP BY',
      regex: /\byear\s*\(\s*fecha_contratacion\s*\)[\s\S]*\bgroup\s+by\b/i,
      failMsg: 'Agrupá empleados por YEAR(fecha_contratacion) mostrando COUNT(*).',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 4,
      label: 'Devuelve los 4 años de contratación (2020 a 2023)',
      failMsg: 'Consultá FROM empleados GROUP BY YEAR(fecha_contratacion) ORDER BY anio.',
    };
  },
  successFeedback:
    '¡Excelente! YEAR() es ideal para resúmenes anuales con GROUP BY.',
  emptyHint: 'Agrupá empleados por YEAR(fecha_contratacion) y contá cuántos ingresaron cada año.',
});

export const validateYmdReto2 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa MONTH(fecha_pedido) con GROUP BY',
      regex: /\bmonth\s*\(\s*fecha_pedido\s*\)[\s\S]*\bgroup\s+by\b/i,
      failMsg: 'Agrupá pedidos por MONTH(fecha_pedido) sumando total.',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 3,
      label: 'Devuelve los 3 meses con pedidos (10, 11 y 12)',
      failMsg: 'Mostrá MONTH(fecha_pedido) AS mes y SUM(total) AS ingresos FROM pedidos GROUP BY MONTH(fecha_pedido).',
    };
  },
  successFeedback:
    '¡Muy bien! Con MONTH() ya tenés la base de cualquier reporte mensual de ventas.',
  emptyHint: 'Agrupá pedidos por MONTH(fecha_pedido) mostrando COUNT(*) y SUM(total).',
});

export const validateYmdReto3 = createFnValidator({
  requiredPatterns: [
    {
      label: 'Usa DAY o DAYOFMONTH',
      regex: /\b(day|dayofmonth)\s*\(\s*fecha_pedido\s*\)/i,
      failMsg: 'Usá DAY(fecha_pedido) o DAYOFMONTH(fecha_pedido) en la consulta.',
    },
  ],
  verifyRows: (rows) => {
    return {
      ok: rows.length === 10,
      label: 'Extrae el día del mes para los 10 pedidos',
      failMsg: 'Mostrá id, fecha_pedido y DAY(fecha_pedido) AS dia FROM pedidos.',
    };
  },
  successFeedback:
    '¡Impecable! DAY() y DAYOFMONTH() son sinónimos exactos para analizar patrones por día del mes.',
  emptyHint: 'SELECT id, fecha_pedido, DAY(fecha_pedido) AS dia FROM pedidos;',
});
