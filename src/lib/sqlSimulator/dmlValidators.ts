import { executeSqlQuery, type SqlExecutionResult } from './sqlEngine';
import { createDmlSession, type DmlSession } from './dmlSession';
import {
  normalizeSqlForChecks,
  type ChallengeCheckItem,
  type ChallengeValidationResult,
} from './challengeValidator';

interface RequiredPattern {
  label: string;
  regex: RegExp;
  failMsg: string;
}

interface DmlValidatorSpec {
  requiredPatterns: RequiredPattern[];
  verifyState: (session: DmlSession, execResult: SqlExecutionResult) => {
    ok: boolean;
    label: string;
    failMsg: string;
  };
  successFeedback: string;
  emptyExecHint: string;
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

function createDmlValidator(spec: DmlValidatorSpec) {
  return (
    rawSql: string,
    execResult: SqlExecutionResult,
    priorFailedAttempts: number
  ): ChallengeValidationResult => {
    const normalized = normalizeSqlForChecks(rawSql);
    const patternResults = spec.requiredPatterns.map((p) => ({
      ...p,
      ok: p.regex.test(normalized),
    }));

    if (!execResult.ok) {
      return makeFail(
        [
          { label: 'Sentencia SQL válida', ok: false },
          ...patternResults.map((p) => ({ label: p.label, ok: p.ok })),
          { label: 'Estado final en tienda_mysql', ok: false },
        ],
        execResult.error || spec.emptyExecHint,
        priorFailedAttempts
      );
    }

    // Re-run user SQL cleanly on a fresh sandbox session to verify final state deterministically
    const freshSession = createDmlSession();
    const freshExec = executeSqlQuery(rawSql, freshSession);
    const stateCheck = freshExec.ok
      ? spec.verifyState(freshSession, freshExec)
      : { ok: false, label: 'Estado final en tienda_mysql', failMsg: freshExec.error };

    const checks: ChallengeCheckItem[] = [
      { label: 'Sentencia SQL válida', ok: true },
      ...patternResults.map((p) => ({ label: p.label, ok: p.ok })),
      { label: stateCheck.label, ok: stateCheck.ok },
    ];

    const firstFailedPattern = patternResults.find((p) => !p.ok);
    if (firstFailedPattern) {
      return makeFail(checks, firstFailedPattern.failMsg, priorFailedAttempts);
    }

    if (!stateCheck.ok) {
      return makeFail(checks, stateCheck.failMsg, priorFailedAttempts);
    }

    return {
      passed: true,
      checks,
      feedback: spec.successFeedback,
    };
  };
}

// ---------------------------------------------------------------------------
// 9.1 INSERT
// ---------------------------------------------------------------------------
export const validateInsertReto1 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa INSERT INTO categorias',
      regex: /\binsert\s+into\s+categorias\b/i,
      failMsg: 'Escribí INSERT INTO categorias (nombre, descripcion, categoria_padre_id) VALUES (...).',
    },
  ],
  verifyState: (s) => {
    const row = s.tables.categorias.find(
      (r) => String(r.nombre).toLowerCase() === 'tablets'
    );
    const ok = Boolean(row && Number(row.categoria_padre_id) === 1);
    return {
      ok,
      label: "Inserta 'Tablets' con categoria_padre_id = 1",
      failMsg: "Asegurate de insertar la categoría 'Tablets' con descripcion y categoria_padre_id = 1.",
    };
  },
  successFeedback:
    '¡Excelente! Insertaste la nueva categoría Tablets y MySQL le asignó automáticamente su ID.',
  emptyExecHint:
    "Usá INSERT INTO categorias (nombre, descripcion, categoria_padre_id) VALUES ('Tablets', 'Tablets y accesorios', 1);",
});

export const validateInsertReto2 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa INSERT INTO productos',
      regex: /\binsert\s+into\s+productos\b/i,
      failMsg: 'Escribí INSERT INTO productos (nombre, precio, stock, categoria_id) VALUES (...).',
    },
    {
      label: 'Usa una expresión aritmética o precio 699',
      regex: /\bvalues\s*\(/i,
      failMsg: 'Indicá los valores entre paréntesis después de VALUES.',
    },
  ],
  verifyState: (s) => {
    const row = s.tables.productos.find(
      (r) => String(r.nombre).toLowerCase() === 'ipad air'
    );
    const ok = Boolean(
      row &&
        Math.abs(Number(row.precio) - 699) < 0.01 &&
        Number(row.stock) === 30 &&
        Number(row.categoria_id) === 6
    );
    return {
      ok,
      label: "Inserta 'iPad Air' (699, stock 30, categoria_id 6)",
      failMsg: "Verificá los valores: ('iPad Air', 699.00, 30, 6).",
    };
  },
  successFeedback:
    '¡Muy bien! Insertaste el producto iPad Air con las columnas explícitas y su ID autoincremental.',
  emptyExecHint:
    "Usá INSERT INTO productos (nombre, precio, stock, categoria_id) VALUES ('iPad Air', 699.00, 30, 6);",
});

export const validateInsertReto3 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa INSERT IGNORE INTO clientes',
      regex: /\binsert\s+ignore\s+into\s+clientes\b/i,
      failMsg: 'Usá INSERT IGNORE INTO clientes para convertir el error de duplicado en advertencia.',
    },
  ],
  verifyState: (s) => {
    const hasWarn = s.warnings.some((w) => w.Code === 1062);
    const ok = hasWarn && s.tables.clientes.length === 9;
    return {
      ok,
      label: 'Omite el email duplicado generando Warning 1062',
      failMsg:
        "Intentá insertar el email existente 'maria.garcia@email.com' con INSERT IGNORE para ver el Warning 1062.",
    };
  },
  successFeedback:
    '¡Impecable! INSERT IGNORE evitó el error de clave duplicada y registró la advertencia 1062.',
  emptyExecHint:
    "Usá INSERT IGNORE INTO clientes (nombre, apellidos, email) VALUES ('María', 'García López', 'maria.garcia@email.com');",
});

// ---------------------------------------------------------------------------
// 9.2 INSERT múltiples filas
// ---------------------------------------------------------------------------
export const validateInsertMultiReto1 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa INSERT INTO categorias con 3 filas',
      regex: /\binsert\s+into\s+categorias\b[\s\S]*\bvalues\s*\([^)]*\)\s*,\s*\([^)]*\)\s*,\s*\([^)]*\)/i,
      failMsg: 'Insertá las 3 categorías en una única sentencia VALUES (...), (...), (...).',
    },
  ],
  verifyState: (s) => {
    const names = new Set(
      s.tables.categorias
        .filter((r) => Number(r.categoria_padre_id) === 4)
        .map((r) => String(r.nombre).toLowerCase())
    );
    const ok = names.has('natación') && names.has('ciclismo') && names.has('yoga');
    return {
      ok,
      label: "Inserta 'Natación', 'Ciclismo' y 'Yoga' bajo Deportes (4)",
      failMsg:
        "Asegurate de insertar exactamente 'Natación', 'Ciclismo' y 'Yoga' con categoria_padre_id = 4.",
    };
  },
  successFeedback:
    '¡Excelente! Insertaste tres subcategorías de Deportes en una sola operación atómica.',
  emptyExecHint:
    "Usá INSERT INTO categorias (nombre, descripcion, categoria_padre_id) VALUES ('Natación', ..., 4), ('Ciclismo', ..., 4), ('Yoga', ..., 4);",
});

export const validateInsertMultiReto2 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa INSERT INTO productos multi-fila',
      regex: /\binsert\s+into\s+productos\b[\s\S]*\bvalues\s*\([^)]*\)\s*,\s*\([^)]*\)/i,
      failMsg: 'Insertá al menos 2 productos en una sola sentencia VALUES (...), (...).',
    },
  ],
  verifyState: (s) => {
    const tab = s.tables.productos.find(
      (r) => String(r.nombre).toLowerCase() === 'samsung galaxy tab s9'
    );
    const len = s.tables.productos.find(
      (r) => String(r.nombre).toLowerCase() === 'lenovo tab p12'
    );
    const ok = Boolean(
      tab &&
        Math.abs(Number(tab.precio) - 549) < 0.01 &&
        len &&
        Math.abs(Number(len.precio) - 349) < 0.01
    );
    return {
      ok,
      label: "Inserta 'Samsung Galaxy Tab S9' (549) y 'Lenovo Tab P12' (349)",
      failMsg:
        "Verificá los nombres y precios: ('Samsung Galaxy Tab S9', 549.00, 25, 6) y ('Lenovo Tab P12', 349.00, 40, 6).",
    };
  },
  successFeedback:
    '¡Muy bien! Agregaste ambos productos en un único INSERT multi-fila mucho más eficiente.',
  emptyExecHint:
    "Insertá 'Samsung Galaxy Tab S9' y 'Lenovo Tab P12' en una misma sentencia VALUES (...), (...).",
});

export const validateInsertMultiReto3 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa INSERT INTO clientes multi-fila',
      regex: /\binsert\s+into\s+clientes\b[\s\S]*\bvalues\s*\([^)]*\)\s*,\s*\([^)]*\)/i,
      failMsg: 'Insertá ambos clientes en una sola sentencia INSERT INTO clientes ... VALUES (...), (...).',
    },
    {
      label: 'Usa NULL para el teléfono faltante',
      regex: /\bnull\b/i,
      failMsg: 'Pasá explícitamente NULL en la columna telefono de Tomás.',
    },
  ],
  verifyState: (s) => {
    const raquel = s.tables.clientes.find(
      (r) => String(r.email).toLowerCase() === 'raquel.iglesias@email.com'
    );
    const tomas = s.tables.clientes.find(
      (r) => String(r.email).toLowerCase() === 'tomas.pardo@email.com'
    );
    const ok = Boolean(raquel && tomas && tomas.telefono === null);
    return {
      ok,
      label: "Inserta Raquel y Tomás (con telefono = NULL)",
      failMsg:
        "Verificá ambos emails ('raquel.iglesias@email.com', 'tomas.pardo@email.com') y NULL en telefono de Tomás.",
    };
  },
  successFeedback:
    '¡Impecable! Insertaste múltiples clientes manejando valores opcionales explícitamente con NULL.',
  emptyExecHint:
    "Insertá a Raquel Iglesias ('raquel.iglesias@email.com') y Tomás Pardo ('tomas.pardo@email.com', NULL en telefono).",
});

// ---------------------------------------------------------------------------
// 9.3 UPDATE
// ---------------------------------------------------------------------------
export const validateUpdateReto1 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa UPDATE productos SET ... WHERE',
      regex: /\bupdate\s+productos\b[\s\S]*\bset\b[\s\S]*\bwhere\b/i,
      failMsg: 'Usá UPDATE productos SET precio = 1199.99 WHERE id = 1;.',
    },
  ],
  verifyState: (s) => {
    const p1 = s.tables.productos.find((r) => Number(r.id) === 1);
    const othersUnchanged = s.tables.productos
      .filter((r) => Number(r.id) !== 1)
      .every((r) => Number(r.precio) !== 1199.99);
    const ok = Boolean(p1 && Math.abs(Number(p1.precio) - 1199.99) < 0.01 && othersUnchanged);
    return {
      ok,
      label: 'Actualiza solo el precio del producto id = 1 a 1199.99',
      failMsg: 'Revisá que solo el producto id = 1 quede con precio 1199.99.',
    };
  },
  successFeedback:
    '¡Excelente! Actualizaste únicamente el iPhone 15 Pro gracias al filtro WHERE id = 1.',
  emptyExecHint: 'Escribí UPDATE productos SET precio = 1199.99 WHERE id = 1;',
});

export const validateUpdateReto2 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa expresión sobre precio en SET',
      regex: /\bset\s+precio\s*=\s*precio\s*\*\s*1\.1/i,
      failMsg: 'Usá SET precio = precio * 1.10 WHERE categoria_id = 6.',
    },
    {
      label: 'Filtra WHERE categoria_id = 6',
      regex: /\bwhere\s+categoria_id\s*=\s*6\b/i,
      failMsg: 'Filtrá únicamente los smartphones con WHERE categoria_id = 6.',
    },
  ],
  verifyState: (s) => {
    const p1 = s.tables.productos.find((r) => Number(r.id) === 1);
    const p4 = s.tables.productos.find((r) => Number(r.id) === 4);
    const p5 = s.tables.productos.find((r) => Number(r.id) === 5);
    const ok = Boolean(
      p1 &&
        Math.abs(Number(p1.precio) - 1429.99) < 0.05 &&
        p4 &&
        Math.abs(Number(p4.precio) - 659.99) < 0.05 &&
        p5 &&
        Math.abs(Number(p5.precio) - 1399) < 0.05
    );
    return {
      ok,
      label: 'Aumenta 10% solo los smartphones (categoria_id = 6)',
      failMsg: 'Verificá SET precio = precio * 1.10 WHERE categoria_id = 6.',
    };
  },
  successFeedback:
    '¡Muy bien! Aplicaste un aumento porcentual sobre los 4 smartphones sin tocar otras categorías.',
  emptyExecHint: 'Escribí UPDATE productos SET precio = precio * 1.10 WHERE categoria_id = 6;',
});

export const validateUpdateReto3 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa UPDATE con ORDER BY y LIMIT 1',
      regex: /\bupdate\s+productos\b[\s\S]*\border\s+by\s+precio\s+desc\b[\s\S]*\blimit\s+1\b/i,
      failMsg: 'Usá ORDER BY precio DESC LIMIT 1 para descontar solo al portátil más caro.',
    },
  ],
  verifyState: (s) => {
    const p7 = s.tables.productos.find((r) => Number(r.id) === 7);
    const p6 = s.tables.productos.find((r) => Number(r.id) === 6);
    const ok = Boolean(
      p7 &&
        Math.abs(Number(p7.precio) - 1709.99) < 0.05 &&
        p6 &&
        Math.abs(Number(p6.precio) - 1549) < 0.05
    );
    return {
      ok,
      label: 'Aplica 10% de descuento solo al portátil más caro (id = 7)',
      failMsg: 'Verificá SET precio = precio * 0.90 WHERE categoria_id = 7 ORDER BY precio DESC LIMIT 1.',
    };
  },
  successFeedback:
    '¡Impecable! Solo el ASUS ROG Zephyrus recibió el descuento del 10% gracias a ORDER BY ... LIMIT 1.',
  emptyExecHint:
    'Escribí UPDATE productos SET precio = precio * 0.90 WHERE categoria_id = 7 ORDER BY precio DESC LIMIT 1;',
});

// ---------------------------------------------------------------------------
// 9.4 DELETE
// ---------------------------------------------------------------------------
export const validateDeleteReto1 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa DELETE FROM pedidos WHERE',
      regex: /\bdelete\s+from\s+pedidos\b[\s\S]*\bwhere\b/i,
      failMsg: 'Usá DELETE FROM pedidos WHERE id = 10;.',
    },
  ],
  verifyState: (s) => {
    const p10 = s.tables.pedidos.find((r) => Number(r.id) === 10);
    const ok = !p10 && s.tables.pedidos.length === 9;
    return {
      ok,
      label: 'Elimina únicamente el pedido id = 10',
      failMsg: 'Asegurate de eliminar solo el pedido con id = 10.',
    };
  },
  successFeedback:
    '¡Excelente! Eliminaste el pedido cancelado 10 y conservaste intactos los otros 9 pedidos.',
  emptyExecHint: 'Escribí DELETE FROM pedidos WHERE id = 10;',
});

export const validateDeleteReto2 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa WHERE con condición compuesta (AND)',
      regex: /\bwhere\b[\s\S]*\band\b/i,
      failMsg: "Combiná dos condiciones con AND: estado = 'pendiente' AND total < 50.",
    },
  ],
  verifyState: (s) => {
    const p8 = s.tables.pedidos.find((r) => Number(r.id) === 8);
    const p9 = s.tables.pedidos.find((r) => Number(r.id) === 9);
    const ok = !p8 && Boolean(p9) && s.tables.pedidos.length === 9;
    return {
      ok,
      label: "Elimina solo los pedidos 'pendiente' con total < 50",
      failMsg: "Verificá WHERE estado = 'pendiente' AND total < 50.",
    };
  },
  successFeedback:
    '¡Muy bien! El filtro compuesto eliminó únicamente el pedido 8 (39.99) y mantuvo el pedido 9 (79.98).',
  emptyExecHint: "Escribí DELETE FROM pedidos WHERE estado = 'pendiente' AND total < 50;",
});

export const validateDeleteReto3 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa DELETE FROM productos con LIMIT 1',
      regex: /\bdelete\s+from\s+productos\b[\s\S]*\border\s+by\b[\s\S]*\blimit\s+1\b/i,
      failMsg: 'Usá ORDER BY precio ASC LIMIT 1 en tu DELETE FROM productos.',
    },
  ],
  verifyState: (s) => {
    const p10 = s.tables.productos.find((r) => Number(r.id) === 10);
    const ok = !p10 && s.tables.productos.length === 10;
    return {
      ok,
      label: 'Elimina únicamente el producto más barato (id = 10)',
      failMsg: 'Usá DELETE FROM productos ORDER BY precio ASC LIMIT 1.',
    };
  },
  successFeedback:
    '¡Impecable! Eliminaste solo el Cable USB-C a Lightning (19.99) controlando la operación con LIMIT 1.',
  emptyExecHint: 'Escribí DELETE FROM productos ORDER BY precio ASC LIMIT 1;',
});

// ---------------------------------------------------------------------------
// 9.5 REPLACE
// ---------------------------------------------------------------------------
export const validateReplaceReto1 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa REPLACE INTO categorias',
      regex: /\breplace\s+into\s+categorias\b/i,
      failMsg: 'Usá REPLACE INTO categorias (id, nombre, descripcion, categoria_padre_id) VALUES (...).',
    },
  ],
  verifyState: (s, execRes) => {
    const c10 = s.tables.categorias.find((r) => Number(r.id) === 10);
    const ok = Boolean(
      c10 &&
        String(c10.nombre).toLowerCase() === 'muebles de oficina' &&
        execRes.ok &&
        execRes.kind === 'info' &&
        /2 rows affected/i.test(execRes.message ?? '')
    );
    return {
      ok,
      label: "Reemplaza la categoría 10 por 'Muebles de oficina' (2 rows affected)",
      failMsg:
        "Usá REPLACE INTO categorias (id, nombre, descripcion, categoria_padre_id) VALUES (10, 'Muebles de oficina', 'Escritorios y sillas', 3);",
    };
  },
  successFeedback:
    '¡Excelente! Viste en vivo por qué REPLACE informa "2 rows affected": elimina la fila vieja e inserta la nueva.',
  emptyExecHint:
    "Usá REPLACE INTO categorias (id, nombre, descripcion, categoria_padre_id) VALUES (10, 'Muebles de oficina', 'Escritorios y sillas', 3);",
});

export const validateReplaceReto2 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa REPLACE INTO productos',
      regex: /\breplace\s+into\s+productos\b/i,
      failMsg: 'Usá REPLACE INTO productos (id, nombre, precio, stock, categoria_id) VALUES (...).',
    },
  ],
  verifyState: (s) => {
    const p11 = s.tables.productos.find((r) => Number(r.id) === 11);
    const ok = Boolean(
      p11 &&
        String(p11.nombre).toLowerCase() === 'camiseta algodón premium' &&
        Math.abs(Number(p11.precio) - 29.99) < 0.01 &&
        Number(p11.stock) === 400
    );
    return {
      ok,
      label: "Reemplaza el producto 11 por 'Camiseta algodón premium' (29.99, stock 400)",
      failMsg:
        "Verificá: (11, 'Camiseta algodón premium', 29.99, 400, 9).",
    };
  },
  successFeedback:
    '¡Muy bien! REPLACE reemplazó el registro existente 11 de forma atómica.',
  emptyExecHint:
    "Usá REPLACE INTO productos (id, nombre, precio, stock, categoria_id) VALUES (11, 'Camiseta algodón premium', 29.99, 400, 9);",
});

export const validateReplaceReto3 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Usa REPLACE INTO clientes',
      regex: /\breplace\s+into\s+clientes\b/i,
      failMsg: 'Usá REPLACE INTO clientes para insertar un nuevo registro sin conflicto.',
    },
  ],
  verifyState: (s, execRes) => {
    const sofia = s.tables.clientes.find(
      (r) => String(r.email).toLowerCase() === 'sofia.nuevo@email.com'
    );
    const ok = Boolean(
      sofia &&
        execRes.ok &&
        execRes.kind === 'info' &&
        /1 row affected/i.test(execRes.message ?? '')
    );
    return {
      ok,
      label: "Inserta 'sofia.nuevo@email.com' (1 row affected)",
      failMsg:
        "Insertá un cliente nuevo con email 'sofia.nuevo@email.com' usando REPLACE INTO clientes.",
    };
  },
  successFeedback:
    '¡Impecable! Cuando no existe conflicto de clave, REPLACE reporta "1 row affected" igual que un INSERT.',
  emptyExecHint:
    "Usá REPLACE INTO clientes (nombre, apellidos, email, ciudad) VALUES ('Sofía', 'Núñez', 'sofia.nuevo@email.com', 'Córdoba');",
});

// ---------------------------------------------------------------------------
// 9.6 TRUNCATE TABLE
// ---------------------------------------------------------------------------
export const validateTruncateReto1 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Crea la tabla log_temporal',
      regex: /\bcreate\s+table\b[\s\S]*\blog_temporal\b/i,
      failMsg: 'Empezá creando la tabla temporal con CREATE TABLE log_temporal (...).',
    },
    {
      label: 'Ejecuta INSERT y luego TRUNCATE TABLE',
      regex: /\binsert\s+into\s+log_temporal\b[\s\S]*\btruncate\s+(?:table\s+)?log_temporal\b/i,
      failMsg: 'Insertá al menos una fila en log_temporal y después vaciala con TRUNCATE TABLE log_temporal;.',
    },
  ],
  verifyState: (s) => {
    const ok = Boolean(
      s.schemas.log_temporal &&
        s.tables.log_temporal.length === 0 &&
        s.nextAutoId.log_temporal === 1
    );
    return {
      ok,
      label: 'Deja log_temporal vacía con AUTO_INCREMENT reiniciado a 1',
      failMsg: 'Ejecutá CREATE TABLE, INSERT y TRUNCATE TABLE log_temporal; en el mismo bloque.',
    };
  },
  successFeedback:
    '¡Excelente! Creaste log_temporal, cargaste datos y TRUNCATE la vació reiniciando el AUTO_INCREMENT a 1.',
  emptyExecHint:
    "CREATE TABLE log_temporal (id INT AUTO_INCREMENT PRIMARY KEY, mensaje VARCHAR(200)); INSERT INTO log_temporal (mensaje) VALUES ('Test'); TRUNCATE TABLE log_temporal;",
});

export const validateTruncateReto2 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Vacía log_temporal con TRUNCATE y vuelve a insertar',
      regex: /\btruncate\s+(?:table\s+)?log_temporal\b[\s\S]*\binsert\s+into\s+log_temporal\b/i,
      failMsg: 'Después del TRUNCATE TABLE log_temporal; insertá una nueva fila para comprobar el reinicio del id.',
    },
  ],
  verifyState: (s) => {
    const rows = s.tables.log_temporal ?? [];
    const ok = rows.length === 1 && Number(rows[0].id) === 1;
    return {
      ok,
      label: 'La fila insertada tras TRUNCATE recibe id = 1',
      failMsg: 'Después del TRUNCATE insertá exactamente 1 fila y verificá que su id sea 1.',
    };
  },
  successFeedback:
    '¡Muy bien! Confirmaste la diferencia clave entre TRUNCATE y DELETE: el nuevo registro vuelve a tener id = 1.',
  emptyExecHint:
    "CREATE TABLE log_temporal (id INT AUTO_INCREMENT PRIMARY KEY, mensaje VARCHAR(200)); INSERT INTO log_temporal (mensaje) VALUES ('A'), ('B'); TRUNCATE TABLE log_temporal; INSERT INTO log_temporal (mensaje) VALUES ('Después'); SELECT * FROM log_temporal;",
});

export const validateTruncateReto3 = createDmlValidator({
  requiredPatterns: [
    {
      label: 'Crea y elimina con DROP TABLE IF EXISTS',
      regex: /\bdrop\s+table\s+if\s+exists\s+log_temporal\b/i,
      failMsg: 'Usá DROP TABLE IF EXISTS log_temporal; para limpiar la tabla temporal.',
    },
  ],
  verifyState: (s) => {
    const ok = !s.schemas.log_temporal;
    return {
      ok,
      label: 'La tabla log_temporal no existe al finalizar',
      failMsg: 'Ejecutá DROP TABLE IF EXISTS log_temporal; al final de tu script.',
    };
  },
  successFeedback:
    '¡Impecable! Completaste el ciclo completo de una tabla temporal de staging y la limpiaste con DROP TABLE IF EXISTS.',
  emptyExecHint:
    'DROP TABLE IF EXISTS log_temporal;',
});
