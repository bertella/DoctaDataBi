import { executeSqlQuery, type SqlExecutionResult } from './sqlEngine';
import { createDmlSession, type DmlSession } from './dmlSession';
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

function createDdlValidator(opts: {
  requiredPatterns?: PatternCheck[];
  setupSql?: string;
  verifyState: (
    session: DmlSession,
    execRes: SqlExecutionResult,
    sql: string
  ) => { ok: boolean; label: string; failMsg: string };
  successFeedback: string;
  emptyExecHint: string;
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
        [{ label: 'Sentencia SQL ingresada', ok: false }],
        opts.emptyExecHint,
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

    if (!result.ok) {
      checks.push({ label: 'Ejecución sin errores', ok: false });
      return makeFail(
        checks,
        result.error || 'La sentencia produjo un error.',
        priorFailedAttempts
      );
    }
    checks.push({ label: 'Ejecución sin errores', ok: true });

    const freshSession = createDmlSession();
    if (opts.setupSql) {
      executeSqlQuery(opts.setupSql, freshSession);
    }
    const reExec = executeSqlQuery(sql, freshSession);
    const stateCheck = opts.verifyState(freshSession, reExec, clean);
    checks.push({ label: stateCheck.label, ok: stateCheck.ok });
    if (!stateCheck.ok) errors.push(stateCheck.failMsg);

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
      errors[0] || 'Revisá la estructura y volvé a intentar.',
      priorFailedAttempts
    );
  };
}

// ---------------------------------------------------------------------------
// 10.1 · CREATE TABLE
// ---------------------------------------------------------------------------
export const validateCreateTableReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE TABLE tareas',
      regex: /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?tareas\b/i,
      failMsg: 'Escribí CREATE TABLE tareas (...) con las columnas id, titulo y completada.',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.tareas;
    const ok = Boolean(
      sc &&
        sc.primaryKey === 'id' &&
        sc.autoIncrementCol === 'id' &&
        sc.columns.includes('titulo') &&
        sc.notNullCols.includes('titulo') &&
        sc.columns.includes('completada')
    );
    return {
      ok,
      label: 'Tabla tareas con id PK AUTO_INCREMENT, titulo NOT NULL y completada',
      failMsg:
        'Asegurate de incluir: id INT AUTO_INCREMENT PRIMARY KEY, titulo VARCHAR(200) NOT NULL, completada BOOLEAN DEFAULT FALSE.',
    };
  },
  successFeedback:
    '¡Excelente! Definiste la tabla tareas con clave primaria autoincremental, columna obligatoria y valor por defecto.',
  emptyExecHint: 'Creá la tabla tareas con id, titulo y completada.',
});

export const validateCreateTableReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE TABLE ... AS SELECT',
      regex: /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?productos_caros\b[\s\S]*\bselect\b/i,
      failMsg: 'Usá CREATE TABLE productos_caros AS SELECT ... FROM productos WHERE precio > 500;',
    },
  ],
  verifyState: (s) => {
    const rows = s.tables.productos_caros;
    const ok = Boolean(rows && rows.length === 7);
    return {
      ok,
      label: 'Tabla productos_caros creada con las 7 filas de precio > 500',
      failMsg: 'Filtrá WHERE precio > 500 sobre productos para guardar los 7 productos más caros.',
    };
  },
  successFeedback:
    '¡Muy bien! Creaste productos_caros directamente desde un SELECT. Recordá que AS SELECT no copia claves ni índices.',
  emptyExecHint: 'Usá CREATE TABLE productos_caros AS SELECT id, nombre, precio, stock FROM productos WHERE precio > 500;',
});

export const validateCreateTableReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE TABLE ... LIKE productos',
      regex: /\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?productos_backup\s+like\s+productos\b/i,
      failMsg: 'Usá CREATE TABLE productos_backup LIKE productos;',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.productos_backup;
    const rows = s.tables.productos_backup;
    const ok = Boolean(sc && sc.primaryKey === 'id' && rows && rows.length === 0);
    return {
      ok,
      label: 'Tabla productos_backup vacía con la estructura completa de productos',
      failMsg: 'Ejecutá CREATE TABLE productos_backup LIKE productos; para clonar estructura sin datos.',
    };
  },
  successFeedback:
    '¡Impecable! LIKE copia toda la estructura (tipos, PK, restricciones e índices) dejando la tabla vacía.',
  emptyExecHint: 'Usá CREATE TABLE productos_backup LIKE productos;',
});

// ---------------------------------------------------------------------------
// 10.2 · ALTER TABLE
// ---------------------------------------------------------------------------
export const validateAlterTableReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa ALTER TABLE empleados',
      regex: /\balter\s+table\s+empleados\b/i,
      failMsg: 'Usá ALTER TABLE empleados ADD COLUMN ...',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.empleados;
    const ok = Boolean(
      sc &&
        sc.columns.includes('departamento') &&
        sc.defaults.departamento === 'General'
    );
    return {
      ok,
      label: "Agrega columna departamento con DEFAULT 'General'",
      failMsg: "Agregá: ADD COLUMN departamento VARCHAR(50) DEFAULT 'General';",
    };
  },
  successFeedback:
    '¡Perfecto! Todas las filas existentes recibieron automáticamente el valor por defecto General.',
  emptyExecHint: "Usá ALTER TABLE empleados ADD COLUMN departamento VARCHAR(50) DEFAULT 'General';",
});

export const validateAlterTableReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa RENAME COLUMN o CHANGE COLUMN',
      regex: /\balter\s+table\s+empleados\b[\s\S]*\b(rename\s+column|change)\b/i,
      failMsg: 'Usá ALTER TABLE empleados RENAME COLUMN puesto TO cargo;',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.empleados;
    const ok = Boolean(sc && !sc.columns.includes('puesto') && sc.columns.includes('cargo'));
    return {
      ok,
      label: 'Renombra la columna puesto a cargo en empleados',
      failMsg: 'Asegurate de renombrar puesto a cargo dentro de empleados.',
    };
  },
  successFeedback:
    '¡Genial! Con RENAME COLUMN cambiaste el nombre sin riesgo de alterar el tipo de dato.',
  emptyExecHint: 'Usá ALTER TABLE empleados RENAME COLUMN puesto TO cargo;',
});

export const validateAlterTableReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa ADD CONSTRAINT ... CHECK',
      regex: /\balter\s+table\s+empleados\b[\s\S]*\badd\s+constraint\b[\s\S]*\bcheck\b/i,
      failMsg: 'Usá ALTER TABLE empleados ADD CONSTRAINT chk_salario CHECK (salario > 0);',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.empleados;
    const ok = Boolean(
      sc?.checks?.some((c) => c.name === 'chk_salario' && /salario\s*>\s*0/i.test(c.expr))
    );
    return {
      ok,
      label: 'Agrega restricción chk_salario CHECK (salario > 0)',
      failMsg: 'Nombrá la restricción chk_salario con la condición CHECK (salario > 0).',
    };
  },
  successFeedback:
    '¡Excelente! Darle nombre explícito a las restricciones facilita mantenerlas o eliminarlas después.',
  emptyExecHint: 'Usá ALTER TABLE empleados ADD CONSTRAINT chk_salario CHECK (salario > 0);',
});

// ---------------------------------------------------------------------------
// 10.3 · ALTER TABLE ADD COLUMN
// ---------------------------------------------------------------------------
export const validateAddColumnReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa ADD COLUMN ... AFTER nombre',
      regex: /\balter\s+table\s+productos\b[\s\S]*\badd\b[\s\S]*\bafter\s+nombre\b/i,
      failMsg: 'Usá ALTER TABLE productos ADD COLUMN descripcion TEXT AFTER nombre;',
    },
  ],
  verifyState: (s) => {
    const cols = s.schemas.productos?.columns ?? [];
    const ok = cols.indexOf('descripcion') === cols.indexOf('nombre') + 1;
    return {
      ok,
      label: 'Columna descripcion ubicada inmediatamente después de nombre',
      failMsg: 'Verificá que descripcion quede justo AFTER nombre.',
    };
  },
  successFeedback:
    '¡Muy bien! Usaste AFTER para mantener el orden lógico de las columnas en el esquema.',
  emptyExecHint: 'Usá ALTER TABLE productos ADD COLUMN descripcion TEXT AFTER nombre;',
});

export const validateAddColumnReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa FIRST en ADD COLUMN',
      regex: /\balter\s+table\s+clientes\b[\s\S]*\badd\b[\s\S]*\bfirst\b/i,
      failMsg: 'Usá ALTER TABLE clientes ADD COLUMN codigo CHAR(5) FIRST;',
    },
  ],
  verifyState: (s) => {
    const cols = s.schemas.clientes?.columns ?? [];
    const ok = cols[0] === 'codigo';
    return {
      ok,
      label: 'Columna codigo agregada en la primera posición',
      failMsg: 'Verificá que codigo sea la primera columna usando FIRST.',
    };
  },
  successFeedback:
    '¡Perfecto! FIRST coloca la nueva columna antes que id.',
  emptyExecHint: 'Usá ALTER TABLE clientes ADD COLUMN codigo CHAR(5) FIRST;',
});

export const validateAddColumnReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa NOT NULL y DEFAULT juntos',
      regex: /\balter\s+table\s+productos\b[\s\S]*\bnot\s+null\b[\s\S]*\bdefault\b/i,
      failMsg: 'Agregá activo BOOLEAN NOT NULL DEFAULT TRUE en productos.',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.productos;
    const ok = Boolean(
      sc &&
        sc.columns.includes('activo') &&
        sc.notNullCols.includes('activo') &&
        sc.defaults.activo !== undefined
    );
    return {
      ok,
      label: 'Columna activo NOT NULL con DEFAULT definida en productos',
      failMsg: 'Recordá incluir NOT NULL DEFAULT TRUE (o 1) porque la tabla ya contiene filas.',
    };
  },
  successFeedback:
    '¡Excelente! Al combinar NOT NULL con DEFAULT evitaste el ERROR 1138 en tablas con datos.',
  emptyExecHint: 'Usá ALTER TABLE productos ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE;',
});

// ---------------------------------------------------------------------------
// 10.4 · ALTER TABLE MODIFY COLUMN
// ---------------------------------------------------------------------------
export const validateModifyColumnReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa MODIFY COLUMN en clientes',
      regex: /\balter\s+table\s+clientes\b[\s\S]*\bmodify\b/i,
      failMsg: 'Usá ALTER TABLE clientes MODIFY COLUMN nombre VARCHAR(150) NOT NULL;',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.clientes;
    const ok = Boolean(
      sc &&
        sc.columnTypes?.nombre === 'varchar(150)' &&
        sc.notNullCols.includes('nombre')
    );
    return {
      ok,
      label: 'nombre ampliada a varchar(150) manteniendo NOT NULL',
      failMsg: 'Incluí VARCHAR(150) NOT NULL para no perder la restricción obligatoria.',
    };
  },
  successFeedback:
    '¡Impecable! Recordaste repetir NOT NULL en MODIFY COLUMN para no volverla anulable.',
  emptyExecHint: 'Usá ALTER TABLE clientes MODIFY COLUMN nombre VARCHAR(150) NOT NULL;',
});

export const validateModifyColumnReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa ALTER COLUMN ... SET DEFAULT',
      regex: /\balter\s+table\s+pedidos\b[\s\S]*\balter\b[\s\S]*\bset\s+default\b/i,
      failMsg: "Usá ALTER TABLE pedidos ALTER COLUMN estado SET DEFAULT 'procesando';",
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.pedidos;
    const ok = Boolean(sc && sc.defaults.estado === 'procesando');
    return {
      ok,
      label: "Default de pedidos.estado actualizado a 'procesando'",
      failMsg: "Cambiá el default de estado a 'procesando'.",
    };
  },
  successFeedback:
    '¡Muy bien! ALTER COLUMN SET DEFAULT cambia el valor por defecto sin reconstruir la tabla.',
  emptyExecHint: "Usá ALTER TABLE pedidos ALTER COLUMN estado SET DEFAULT 'procesando';",
});

export const validateModifyColumnReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa UPDATE previo y MODIFY COLUMN ... NOT NULL',
      regex: /\bupdate\s+clientes\b[\s\S]*\balter\s+table\s+clientes\b[\s\S]*\bmodify\b[\s\S]*\bnot\s+null\b/i,
      failMsg: "Primero hacé UPDATE clientes SET telefono = 'Sin teléfono' WHERE telefono IS NULL; y luego MODIFY COLUMN telefono VARCHAR(20) NOT NULL;",
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.clientes;
    const hasNull = s.tables.clientes.some((r) => r.telefono === null);
    const ok = Boolean(sc && sc.notNullCols.includes('telefono') && !hasNull);
    return {
      ok,
      label: 'Sin teléfonos NULL y columna telefono configurada como NOT NULL',
      failMsg: 'Asegurate de actualizar los NULL antes de aplicar NOT NULL.',
    };
  },
  successFeedback:
    '¡Excelente trabajo! Limpiaste los valores NULL primero y después aplicaste la restricción NOT NULL sin errores.',
  emptyExecHint: "Actualizá los teléfonos NULL y luego modificá la columna a VARCHAR(20) NOT NULL.",
});

// ---------------------------------------------------------------------------
// 10.5 · ALTER TABLE DROP COLUMN
// ---------------------------------------------------------------------------
export const validateDropColumnReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa ALTER TABLE clientes DROP COLUMN',
      regex: /\balter\s+table\s+clientes\b[\s\S]*\bdrop\b[\s\S]*\btelefono\b/i,
      failMsg: 'Usá ALTER TABLE clientes DROP COLUMN telefono;',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.clientes;
    const ok = Boolean(sc && !sc.columns.includes('telefono'));
    return {
      ok,
      label: 'Columna telefono eliminada de clientes',
      failMsg: 'Eliminá la columna telefono de la tabla clientes.',
    };
  },
  successFeedback:
    '¡Listo! La columna telefono y sus valores fueron eliminados del esquema.',
  emptyExecHint: 'Usá ALTER TABLE clientes DROP COLUMN telefono;',
});

export const validateDropColumnReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Elimina dos columnas en una sentencia',
      regex: /\balter\s+table\s+productos\b[\s\S]*\bdrop\b[\s\S]*,[\s\S]*\bdrop\b/i,
      failMsg: 'Combiná ambos DROP COLUMN separados por coma en un solo ALTER TABLE.',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.productos;
    const ok = Boolean(
      sc && !sc.columns.includes('stock') && !sc.columns.includes('precio')
    );
    return {
      ok,
      label: 'Columnas precio y stock eliminadas de productos',
      failMsg: 'Eliminá stock y precio en una misma sentencia ALTER TABLE productos.',
    };
  },
  successFeedback:
    '¡Perfecto! Agrupar varios DROP COLUMN en una sola sentencia evita reconstruir la tabla múltiples veces.',
  emptyExecHint: 'Usá ALTER TABLE productos DROP COLUMN precio, DROP COLUMN stock;',
});

export const validateDropColumnReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Elimina primero la FK y luego la columna',
      regex: /\bdrop\s+foreign\s+key\s+fk_productos_categoria\b[\s\S]*\bdrop\s+(?:column\s+)?categoria_id\b/i,
      failMsg: 'Primero ejecutá DROP FOREIGN KEY fk_productos_categoria y después DROP COLUMN categoria_id.',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.productos;
    const ok = Boolean(
      sc &&
        !sc.columns.includes('categoria_id') &&
        !sc.foreignKeys.some((fk) => fk.column === 'categoria_id')
    );
    return {
      ok,
      label: 'FK fk_productos_categoria y columna categoria_id eliminadas',
      failMsg: 'Combiná DROP FOREIGN KEY fk_productos_categoria, DROP COLUMN categoria_id;',
    };
  },
  successFeedback:
    '¡Crack! Resolviste la dependencia de clave foránea antes de borrar la columna, evitando el ERROR 1828.',
  emptyExecHint: 'Usá ALTER TABLE productos DROP FOREIGN KEY fk_productos_categoria, DROP COLUMN categoria_id;',
});

// ---------------------------------------------------------------------------
// 10.6 · RENAME TABLE
// ---------------------------------------------------------------------------
export const validateRenameTableReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa RENAME TABLE',
      regex: /\brename\s+table\s+clientes\s+to\s+compradores\b/i,
      failMsg: 'Usá RENAME TABLE clientes TO compradores;',
    },
  ],
  verifyState: (s) => {
    const ok = Boolean(!s.schemas.clientes && s.schemas.compradores);
    const fkUpdated = s.schemas.pedidos?.foreignKeys.some(
      (fk) => fk.column === 'cliente_id' && fk.refTable === 'compradores'
    );
    return {
      ok: Boolean(ok && fkUpdated),
      label: 'Tabla clientes renombrada a compradores (FK de pedidos actualizada)',
      failMsg: 'Renombrá clientes a compradores usando RENAME TABLE.',
    };
  },
  successFeedback:
    '¡Excelente! MySQL renombró clientes y actualizó automáticamente la clave foránea en pedidos.',
  emptyExecHint: 'Usá RENAME TABLE clientes TO compradores;',
});

export const validateRenameTableReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa RENAME TABLE múltiple',
      regex: /\brename\s+table\b[\s\S]*,[\s\S]*\bto\b/i,
      failMsg: 'Renombrá ambas tablas en una sola sentencia separada por coma.',
    },
  ],
  verifyState: (s) => {
    const ok = Boolean(
      !s.schemas.productos &&
        !s.schemas.categorias &&
        s.schemas.articulos &&
        s.schemas.rubros
    );
    return {
      ok,
      label: 'productos → articulos y categorias → rubros en forma atómica',
      failMsg: 'Escribí RENAME TABLE productos TO articulos, categorias TO rubros;',
    };
  },
  successFeedback:
    '¡Muy bien! Al renombrar ambas en una sola sentencia la operación es atómica.',
  emptyExecHint: 'Usá RENAME TABLE productos TO articulos, categorias TO rubros;',
});

export const validateRenameTableReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Intercambia tablas de forma atómica',
      regex: /\brename\s+table\b[\s\S]*datos_actuales\s+to\s+datos_backup[\s\S]*datos_nuevos\s+to\s+datos_actuales/i,
      failMsg: 'Usá RENAME TABLE datos_actuales TO datos_backup, datos_nuevos TO datos_actuales;',
    },
  ],
  verifyState: (s) => {
    const actual = s.tables.datos_actuales;
    const backup = s.tables.datos_backup;
    const ok = Boolean(
      actual?.length === 1 &&
        String(actual[0].valor) === 'actualizado' &&
        backup?.length === 1 &&
        String(backup[0].valor) === 'original'
    );
    return {
      ok,
      label: 'datos_actuales contiene "actualizado" y datos_backup guarda "original"',
      failMsg: 'Verificá el intercambio atómico entre datos_actuales y datos_nuevos.',
    };
  },
  successFeedback:
    '¡Genial! Aplicaste el patrón blue-green de intercambio atómico de tablas sin downtime.',
  emptyExecHint: 'Creá las tablas o ejecutá el RENAME TABLE de intercambio atómico.',
});

// ---------------------------------------------------------------------------
// 10.7 · DROP TABLE
// ---------------------------------------------------------------------------
export const validateDropTableReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa DROP TABLE IF EXISTS',
      regex: /\bdrop\s+table\s+if\s+exists\s+tabla_inexistente\b/i,
      failMsg: 'Usá DROP TABLE IF EXISTS tabla_inexistente;',
    },
  ],
  verifyState: (_s, res) => {
    return {
      ok: res.ok && res.kind === 'info',
      label: 'Evita el ERROR 1051 usando IF EXISTS',
      failMsg: 'Asegurate de incluir IF EXISTS antes de tabla_inexistente.',
    };
  },
  successFeedback:
    '¡Perfecto! Con IF EXISTS evitaste que el script se detenga si la tabla no existe.',
  emptyExecHint: 'Usá DROP TABLE IF EXISTS tabla_inexistente;',
});

export const validateDropTableReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Elimina múltiples tablas en una sentencia',
      regex: /\bdrop\s+table\b[\s\S]*productos[\s\S]*,[\s\S]*categorias/i,
      failMsg: 'Usá DROP TABLE productos, categorias; para resolver la dependencia en una sola sentencia.',
    },
  ],
  verifyState: (s) => {
    const ok = Boolean(!s.schemas.productos && !s.schemas.categorias);
    return {
      ok,
      label: 'Ambas tablas (hija y padre) eliminadas juntas',
      failMsg: 'Asegurate de eliminar productos y categorias en la misma sentencia.',
    };
  },
  successFeedback:
    '¡Excelente! Al incluir hija y padre juntas en DROP TABLE, MySQL resuelve la FK automáticamente.',
  emptyExecHint: 'Usá DROP TABLE productos, categorias;',
});

export const validateDropTableReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Desactiva y reactiva FOREIGN_KEY_CHECKS',
      regex: /\bset\s+foreign_key_checks\s*=\s*0\b[\s\S]*\bdrop\s+table\b[\s\S]*\bset\s+foreign_key_checks\s*=\s*1\b/i,
      failMsg: 'Rodeá el DROP TABLE con SET FOREIGN_KEY_CHECKS = 0; y SET FOREIGN_KEY_CHECKS = 1;',
    },
  ],
  verifyState: (s) => {
    const ok = Boolean(
      !s.schemas.categorias && s.foreignKeyChecks === true
    );
    return {
      ok,
      label: 'Elimina categorias y deja FOREIGN_KEY_CHECKS reactivado en 1',
      failMsg: 'No olvides reactivar SET FOREIGN_KEY_CHECKS = 1; al final.',
    };
  },
  successFeedback:
    '¡Muy bien! Así es como los scripts de reinicialización manejan tablas padre sin olvidar la seguridad.',
  emptyExecHint: 'Desactivá FOREIGN_KEY_CHECKS, borrá categorias y volvé a activarlo.',
});

// ---------------------------------------------------------------------------
// 10.8 · Tablas temporales
// ---------------------------------------------------------------------------
export const validateTempTableReto1 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa CREATE TEMPORARY TABLE',
      regex: /\bcreate\s+temporary\s+table\s+tmp_productos_top\b/i,
      failMsg: 'Usá CREATE TEMPORARY TABLE tmp_productos_top AS SELECT ...',
    },
  ],
  verifyState: (s) => {
    const sc = s.schemas.tmp_productos_top;
    const rows = s.tables.tmp_productos_top;
    const ok = Boolean(sc?.isTemporary && rows && rows.length === 4);
    return {
      ok,
      label: 'Tabla temporal tmp_productos_top creada con los 4 productos > 1000',
      failMsg: 'Filtrá WHERE precio > 1000 en productos (4 filas) dentro de CREATE TEMPORARY TABLE.',
    };
  },
  successFeedback:
    '¡Excelente! La tabla temporal solo existe en tu sesión actual y no aparece en SHOW TABLES.',
  emptyExecHint: 'Usá CREATE TEMPORARY TABLE tmp_productos_top AS SELECT nombre, precio FROM productos WHERE precio > 1000;',
});

export const validateTempTableReto2 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Crea temporal y consulta su contenido',
      regex: /\bcreate\s+temporary\s+table\s+clientes_vip\b[\s\S]*\bselect\b[\s\S]*\bfrom\s+clientes_vip\b/i,
      failMsg: 'Creá clientes_vip como tabla temporal (gasto > 500) y consultala al final.',
    },
  ],
  verifyState: (s, res) => {
    const sc = s.schemas.clientes_vip;
    const ok = Boolean(
      sc?.isTemporary &&
        res.ok &&
        res.kind === 'rows' &&
        res.rows.length >= 2
    );
    return {
      ok,
      label: 'Tabla temporal clientes_vip creada y consultada con clientes VIP',
      failMsg: 'Asegurate de agrupar pedidos por cliente_id con HAVING SUM(total) > 500 y consultar clientes_vip.',
    };
  },
  successFeedback:
    '¡Genial! Dividir consultas complejas con tablas temporales las hace mucho más legibles y mantenibles.',
  emptyExecHint: 'Creá clientes_vip agrupando pedidos por cliente con HAVING gasto_total > 500 y consultala.',
});

export const validateTempTableReto3 = createDdlValidator({
  requiredPatterns: [
    {
      label: 'Usa DROP TEMPORARY TABLE IF EXISTS',
      regex: /\bdrop\s+temporary\s+table\s+if\s+exists\s+productos\b/i,
      failMsg: 'Usá DROP TEMPORARY TABLE IF EXISTS productos; para no borrar nunca la tabla permanente.',
    },
  ],
  verifyState: (s) => {
    const ok = Boolean(s.schemas.productos && !s.schemas.productos.isTemporary);
    return {
      ok,
      label: 'La tabla permanente productos sigue intacta',
      failMsg: 'Usá DROP TEMPORARY TABLE (nunca DROP TABLE) para proteger tablas permanentes.',
    };
  },
  successFeedback:
    '¡Impecable! La palabra TEMPORARY garantiza que nunca eliminarás por accidente una tabla real.',
  emptyExecHint: 'Usá DROP TEMPORARY TABLE IF EXISTS productos;',
});
