import {
  TIENDA_DATASET,
  type SqlPrimitive,
  type SqlRow,
} from './tiendaDataset';

export interface DmlForeignKey {
  name?: string;
  column: string;
  refTable: string;
  refColumn: string;
  onDelete: 'RESTRICT' | 'CASCADE' | 'SET NULL';
}

export interface DmlTableSchema {
  name: string;
  columns: string[];
  columnTypes?: Record<string, string>;
  primaryKey: string | null;
  compositePrimaryKey?: string[];
  autoIncrementCol: string | null;
  uniqueCols: string[];
  uniqueConstraints?: Record<string, string>;
  notNullCols: string[];
  defaults: Record<string, SqlPrimitive | 'CURRENT_TIMESTAMP'>;
  foreignKeys: DmlForeignKey[];
  checks?: Array<{ name: string; expr: string }>;
  isTemporary?: boolean;
  comment?: string;
}

export interface DmlWarning {
  Level: 'Warning' | 'Error' | 'Note';
  Code: number;
  Message: string;
}

export type DmlViewAlgorithm = 'UNDEFINED' | 'MERGE' | 'TEMPTABLE';

export interface DmlViewDef {
  name: string;
  query: string;
  algorithm: DmlViewAlgorithm;
  checkOption: boolean;
  isUpdatable: boolean;
  baseTable: string | null;
  hasJoin: boolean;
  whereClause: string | null;
}

export interface DmlProcParam {
  mode: 'IN' | 'OUT' | 'INOUT';
  name: string;
  type: string;
}

export interface DmlProcedureDef {
  name: string;
  params: DmlProcParam[];
  body: string;
  comment: string;
  sqlSecurity: 'DEFINER' | 'INVOKER';
  dataAccess: 'CONTAINS SQL' | 'NO SQL' | 'READS SQL DATA' | 'MODIFIES SQL DATA';
  deterministic: boolean;
  definer: string;
  created: string;
  lastAltered: string;
}

export interface DmlFunctionDef {
  name: string;
  params: Array<{ name: string; type: string }>;
  returnType: string;
  body: string;
  comment: string;
  sqlSecurity: 'DEFINER' | 'INVOKER';
  dataAccess: 'CONTAINS SQL' | 'NO SQL' | 'READS SQL DATA' | 'MODIFIES SQL DATA';
  deterministic: boolean;
  definer: string;
  created: string;
  lastAltered: string;
}

export interface DmlTriggerDef {
  name: string;
  timing: 'BEFORE' | 'AFTER';
  event: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  body: string;
  order: number;
  definer: string;
  created: string;
}

export interface DmlSession {
  tables: Record<string, SqlRow[]>;
  schemas: Record<string, DmlTableSchema>;
  views: Record<string, DmlViewDef>;
  procedures: Record<string, DmlProcedureDef>;
  functions: Record<string, DmlFunctionDef>;
  triggers: Record<string, DmlTriggerDef>;
  sessionVars: Record<string, SqlPrimitive>;
  nextAutoId: Record<string, number>;
  lastInsertId: number;
  warnings: DmlWarning[];
  foreignKeyChecks: boolean;
  safeUpdates: boolean;
}

const CORE_SCHEMAS: Record<string, DmlTableSchema> = {
  categorias: {
    name: 'categorias',
    columns: ['id', 'nombre', 'descripcion', 'categoria_padre_id'],
    columnTypes: {
      id: 'int',
      nombre: 'varchar(100)',
      descripcion: 'text',
      categoria_padre_id: 'int',
    },
    primaryKey: 'id',
    autoIncrementCol: 'id',
    uniqueCols: [],
    notNullCols: ['id', 'nombre'],
    defaults: {
      descripcion: null,
      categoria_padre_id: null,
    },
    foreignKeys: [
      {
        name: 'fk_categorias_padre',
        column: 'categoria_padre_id',
        refTable: 'categorias',
        refColumn: 'id',
        onDelete: 'SET NULL',
      },
    ],
  },
  productos: {
    name: 'productos',
    columns: ['id', 'nombre', 'precio', 'stock', 'categoria_id'],
    columnTypes: {
      id: 'int',
      nombre: 'varchar(200)',
      precio: 'decimal(10,2)',
      stock: 'int',
      categoria_id: 'int',
    },
    primaryKey: 'id',
    autoIncrementCol: 'id',
    uniqueCols: [],
    notNullCols: ['id', 'nombre', 'precio', 'stock', 'categoria_id'],
    defaults: {
      stock: 0,
    },
    foreignKeys: [
      {
        name: 'fk_productos_categoria',
        column: 'categoria_id',
        refTable: 'categorias',
        refColumn: 'id',
        onDelete: 'RESTRICT',
      },
    ],
  },
  clientes: {
    name: 'clientes',
    columns: ['id', 'nombre', 'apellidos', 'email', 'telefono', 'ciudad'],
    columnTypes: {
      id: 'int',
      nombre: 'varchar(100)',
      apellidos: 'varchar(100)',
      email: 'varchar(150)',
      telefono: 'varchar(20)',
      ciudad: 'varchar(100)',
    },
    primaryKey: 'id',
    autoIncrementCol: 'id',
    uniqueCols: ['email'],
    notNullCols: ['id', 'nombre', 'apellidos', 'email'],
    defaults: {
      telefono: null,
      ciudad: null,
    },
    foreignKeys: [],
  },
  empleados: {
    name: 'empleados',
    columns: [
      'id',
      'nombre',
      'apellidos',
      'email',
      'puesto',
      'salario',
      'fecha_contratacion',
      'supervisor_id',
    ],
    columnTypes: {
      id: 'int',
      nombre: 'varchar(100)',
      apellidos: 'varchar(100)',
      email: 'varchar(150)',
      puesto: 'varchar(100)',
      salario: 'decimal(10,2)',
      fecha_contratacion: 'date',
      supervisor_id: 'int',
    },
    primaryKey: 'id',
    autoIncrementCol: 'id',
    uniqueCols: ['email'],
    notNullCols: ['id', 'nombre', 'apellidos', 'email', 'puesto', 'salario'],
    defaults: {
      fecha_contratacion: 'CURRENT_TIMESTAMP',
      supervisor_id: null,
    },
    foreignKeys: [
      {
        name: 'fk_empleados_supervisor',
        column: 'supervisor_id',
        refTable: 'empleados',
        refColumn: 'id',
        onDelete: 'SET NULL',
      },
    ],
  },
  pedidos: {
    name: 'pedidos',
    columns: ['id', 'cliente_id', 'empleado_id', 'fecha_pedido', 'total', 'estado'],
    columnTypes: {
      id: 'int',
      cliente_id: 'int',
      empleado_id: 'int',
      fecha_pedido: 'datetime',
      total: 'decimal(10,2)',
      estado: "enum('pendiente','procesando','enviado','entregado','cancelado')",
    },
    primaryKey: 'id',
    autoIncrementCol: 'id',
    uniqueCols: [],
    notNullCols: ['id', 'cliente_id', 'empleado_id', 'total', 'estado'],
    defaults: {
      fecha_pedido: 'CURRENT_TIMESTAMP',
      estado: 'pendiente',
    },
    foreignKeys: [
      {
        name: 'fk_pedidos_cliente',
        column: 'cliente_id',
        refTable: 'clientes',
        refColumn: 'id',
        onDelete: 'RESTRICT',
      },
      {
        name: 'fk_pedidos_empleado',
        column: 'empleado_id',
        refTable: 'empleados',
        refColumn: 'id',
        onDelete: 'RESTRICT',
      },
    ],
  },
};

function computeNextAutoId(rows: SqlRow[], autoCol: string | null): number {
  if (!autoCol || rows.length === 0) return 1;
  let maxId = 0;
  for (const r of rows) {
    const val = Number(r[autoCol]);
    if (!Number.isNaN(val) && val > maxId) {
      maxId = val;
    }
  }
  return maxId + 1;
}

export function createDmlSession(): DmlSession {
  const tables: Record<string, SqlRow[]> = {};
  const schemas: Record<string, DmlTableSchema> = {};
  const nextAutoId: Record<string, number> = {};

  for (const key of Object.keys(CORE_SCHEMAS)) {
    const schema = CORE_SCHEMAS[key];
    schemas[key] = {
      ...schema,
      columns: [...schema.columns],
      uniqueCols: [...schema.uniqueCols],
      notNullCols: [...schema.notNullCols],
      defaults: { ...schema.defaults },
      foreignKeys: schema.foreignKeys.map((fk) => ({ ...fk })),
    };
    const baseRows = (TIENDA_DATASET as Record<string, SqlRow[]>)[key] ?? [];
    tables[key] = baseRows.map((row) => ({ ...row }));
    nextAutoId[key] = computeNextAutoId(tables[key], schema.autoIncrementCol);
  }

  return {
    tables,
    schemas,
    views: {},
    procedures: {},
    functions: {},
    triggers: {},
    sessionVars: {},
    nextAutoId,
    lastInsertId: 0,
    warnings: [],
    foreignKeyChecks: true,
    safeUpdates: false,
  };
}

export function getReferencingForeignKeys(
  session: DmlSession,
  targetTable: string
): Array<{ childTable: string; fk: DmlForeignKey }> {
  const refs: Array<{ childTable: string; fk: DmlForeignKey }> = [];
  for (const childTable of Object.keys(session.schemas)) {
    const schema = session.schemas[childTable];
    for (const fk of schema.foreignKeys) {
      if (fk.refTable === targetTable && childTable !== targetTable) {
        refs.push({ childTable, fk });
      }
    }
  }
  return refs;
}

export function formatNowMysqlTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}
