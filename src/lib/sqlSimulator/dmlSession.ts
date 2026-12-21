import {
  TIENDA_DATASET,
  type SqlPrimitive,
  type SqlRow,
} from './tiendaDataset';

export interface DmlForeignKey {
  column: string;
  refTable: string;
  refColumn: string;
  onDelete: 'RESTRICT' | 'CASCADE' | 'SET NULL';
}

export interface DmlTableSchema {
  name: string;
  columns: string[];
  primaryKey: string | null;
  autoIncrementCol: string | null;
  uniqueCols: string[];
  notNullCols: string[];
  defaults: Record<string, SqlPrimitive | 'CURRENT_TIMESTAMP'>;
  foreignKeys: DmlForeignKey[];
}

export interface DmlWarning {
  Level: 'Warning' | 'Error' | 'Note';
  Code: number;
  Message: string;
}

export interface DmlSession {
  tables: Record<string, SqlRow[]>;
  schemas: Record<string, DmlTableSchema>;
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
    primaryKey: 'id',
    autoIncrementCol: 'id',
    uniqueCols: [],
    notNullCols: ['id', 'nombre', 'precio', 'stock', 'categoria_id'],
    defaults: {
      stock: 0,
    },
    foreignKeys: [
      {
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
        column: 'cliente_id',
        refTable: 'clientes',
        refColumn: 'id',
        onDelete: 'RESTRICT',
      },
      {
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
