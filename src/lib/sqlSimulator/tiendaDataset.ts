export type SqlPrimitive = string | number | boolean | null;

export interface SqlRow {
  [column: string]: SqlPrimitive;
}

export type TableName =
  | 'categorias'
  | 'productos'
  | 'clientes'
  | 'empleados'
  | 'pedidos';

export interface TableColumnSchema {
  name: string;
  type: string;
  key?: 'PK' | 'FK' | 'UQ';
  nullable?: boolean;
  description: string;
}

export interface TableSchema {
  name: TableName;
  description: string;
  columns: TableColumnSchema[];
}

export interface CategoriaRow {
  id: number;
  nombre: string;
  descripcion: string;
  categoria_padre_id: number | null;
}

export interface ProductoRow {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
  categoria_id: number;
}

export interface ClienteRow {
  id: number;
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string | null;
  ciudad: string;
}

export interface EmpleadoRow {
  id: number;
  nombre: string;
  apellidos: string;
  email: string;
  puesto: string;
  salario: number;
  fecha_contratacion: string;
  supervisor_id: number | null;
}

export interface PedidoRow {
  id: number;
  cliente_id: number;
  empleado_id: number;
  fecha_pedido: string;
  total: number;
  estado: 'pendiente' | 'procesando' | 'enviado' | 'entregado' | 'cancelado';
}

export const TIENDA_CATEGORIAS: CategoriaRow[] = [
  {
    id: 1,
    nombre: 'Electrónica',
    descripcion: 'Dispositivos electrónicos y accesorios',
    categoria_padre_id: null,
  },
  {
    id: 2,
    nombre: 'Ropa',
    descripcion: 'Ropa y complementos para hombre y mujer',
    categoria_padre_id: null,
  },
  {
    id: 3,
    nombre: 'Hogar',
    descripcion: 'Artículos para el hogar y decoración',
    categoria_padre_id: null,
  },
  {
    id: 4,
    nombre: 'Deportes',
    descripcion: 'Equipamiento deportivo y fitness',
    categoria_padre_id: null,
  },
  {
    id: 5,
    nombre: 'Libros',
    descripcion: 'Libros físicos y digitales',
    categoria_padre_id: null,
  },
  {
    id: 6,
    nombre: 'Smartphones',
    descripcion: 'Teléfonos inteligentes',
    categoria_padre_id: 1,
  },
  {
    id: 7,
    nombre: 'Portátiles',
    descripcion: 'Ordenadores portátiles',
    categoria_padre_id: 1,
  },
  {
    id: 8,
    nombre: 'Accesorios electrónicos',
    descripcion: 'Fundas, cargadores y cables',
    categoria_padre_id: 1,
  },
  {
    id: 9,
    nombre: 'Camisetas',
    descripcion: 'Camisetas de manga corta y larga',
    categoria_padre_id: 2,
  },
  {
    id: 10,
    nombre: 'Muebles',
    descripcion: 'Muebles para salón, dormitorio y oficina',
    categoria_padre_id: 3,
  },
];

export const TIENDA_PRODUCTOS: ProductoRow[] = [
  {
    id: 1,
    nombre: 'iPhone 15 Pro',
    precio: 1299.99,
    stock: 45,
    categoria_id: 6,
  },
  {
    id: 2,
    nombre: 'Samsung Galaxy S24',
    precio: 899.99,
    stock: 62,
    categoria_id: 6,
  },
  {
    id: 3,
    nombre: 'Google Pixel 8',
    precio: 699.0,
    stock: 38,
    categoria_id: 6,
  },
  {
    id: 4,
    nombre: 'Xiaomi 14',
    precio: 599.99,
    stock: 80,
    categoria_id: 6,
  },
  {
    id: 5,
    nombre: 'MacBook Air M3',
    precio: 1399.0,
    stock: 25,
    categoria_id: 7,
  },
  {
    id: 6,
    nombre: 'Lenovo ThinkPad X1',
    precio: 1549.0,
    stock: 18,
    categoria_id: 7,
  },
  {
    id: 7,
    nombre: 'ASUS ROG Zephyrus',
    precio: 1899.99,
    stock: 12,
    categoria_id: 7,
  },
  {
    id: 8,
    nombre: 'Funda iPhone silicona',
    precio: 49.99,
    stock: 200,
    categoria_id: 8,
  },
  {
    id: 9,
    nombre: 'Cargador USB-C 65W',
    precio: 35.99,
    stock: 150,
    categoria_id: 8,
  },
  {
    id: 10,
    nombre: 'Cable USB-C a Lightning',
    precio: 19.99,
    stock: 300,
    categoria_id: 8,
  },
  {
    id: 11,
    nombre: 'Camiseta algodón básica',
    precio: 24.99,
    stock: 500,
    categoria_id: 9,
  },
];

export const TIENDA_CLIENTES: ClienteRow[] = [
  {
    id: 1,
    nombre: 'María',
    apellidos: 'García López',
    email: 'maria.garcia@email.com',
    telefono: '612345678',
    ciudad: 'Madrid',
  },
  {
    id: 2,
    nombre: 'Carlos',
    apellidos: 'Rodríguez Martín',
    email: 'carlos.rodriguez@email.com',
    telefono: '623456789',
    ciudad: 'Barcelona',
  },
  {
    id: 3,
    nombre: 'Ana',
    apellidos: 'Martínez Ruiz',
    email: 'ana.martinez@email.com',
    telefono: '634567890',
    ciudad: 'Sevilla',
  },
  {
    id: 4,
    nombre: 'Pedro',
    apellidos: 'Fernández Castro',
    email: 'pedro.fernandez@email.com',
    telefono: '645678901',
    ciudad: 'Madrid',
  },
  {
    id: 5,
    nombre: 'Laura',
    apellidos: 'López Sánchez',
    email: 'laura.lopez@email.com',
    telefono: '656789012',
    ciudad: 'Barcelona',
  },
  {
    id: 6,
    nombre: 'David',
    apellidos: 'Sánchez Moreno',
    email: 'david.sanchez@email.com',
    telefono: '667890123',
    ciudad: 'Málaga',
  },
  {
    id: 7,
    nombre: 'Lucía',
    apellidos: 'Díaz Hernández',
    email: 'lucia.diaz@email.com',
    telefono: '690123456',
    ciudad: 'A Coruña',
  },
  {
    id: 8,
    nombre: 'Paula',
    apellidos: 'Ortega Serrano',
    email: 'paula.ortega@email.com',
    telefono: null,
    ciudad: 'Salamanca',
  },
  {
    id: 9,
    nombre: 'Marta',
    apellidos: 'Blanco Castro',
    email: 'marta.blanco@email.com',
    telefono: null,
    ciudad: 'Gijón',
  },
];

export const TIENDA_EMPLEADOS: EmpleadoRow[] = [
  {
    id: 1,
    nombre: 'Ricardo',
    apellidos: 'Alonso Pérez',
    email: 'ricardo.alonso@tienda.com',
    puesto: 'Director General',
    salario: 75000.0,
    fecha_contratacion: '2020-01-15',
    supervisor_id: null,
  },
  {
    id: 2,
    nombre: 'Sofía',
    apellidos: 'Méndez Ruiz',
    email: 'sofia.mendez@tienda.com',
    puesto: 'Directora de Ventas',
    salario: 55000.0,
    fecha_contratacion: '2020-03-01',
    supervisor_id: 1,
  },
  {
    id: 3,
    nombre: 'Alberto',
    apellidos: 'Prieto García',
    email: 'alberto.prieto@tienda.com',
    puesto: 'Director de Logística',
    salario: 52000.0,
    fecha_contratacion: '2020-06-10',
    supervisor_id: 1,
  },
  {
    id: 4,
    nombre: 'Natalia',
    apellidos: 'Herrera López',
    email: 'natalia.herrera@tienda.com',
    puesto: 'Vendedora Senior',
    salario: 38000.0,
    fecha_contratacion: '2021-02-20',
    supervisor_id: 2,
  },
  {
    id: 5,
    nombre: 'Daniel',
    apellidos: 'Vargas Martín',
    email: 'daniel.vargas@tienda.com',
    puesto: 'Vendedor',
    salario: 32000.0,
    fecha_contratacion: '2021-09-05',
    supervisor_id: 2,
  },
  {
    id: 6,
    nombre: 'Patricia',
    apellidos: 'Cano Sánchez',
    email: 'patricia.cano@tienda.com',
    puesto: 'Vendedora',
    salario: 32000.0,
    fecha_contratacion: '2022-01-10',
    supervisor_id: 2,
  },
  {
    id: 7,
    nombre: 'Raúl',
    apellidos: 'Peña Torres',
    email: 'raul.pena@tienda.com',
    puesto: 'Vendedor Junior',
    salario: 28000.0,
    fecha_contratacion: '2023-04-15',
    supervisor_id: 4,
  },
  {
    id: 8,
    nombre: 'Cristina',
    apellidos: 'Guerrero Díaz',
    email: 'cristina.guerrero@tienda.com',
    puesto: 'Responsable de Almacén',
    salario: 35000.0,
    fecha_contratacion: '2021-05-12',
    supervisor_id: 3,
  },
  {
    id: 9,
    nombre: 'Marcos',
    apellidos: 'Delgado Romero',
    email: 'marcos.delgado@tienda.com',
    puesto: 'Operario de Almacén',
    salario: 26000.0,
    fecha_contratacion: '2022-08-20',
    supervisor_id: 8,
  },
  {
    id: 10,
    nombre: 'Inés',
    apellidos: 'Pascual Moreno',
    email: 'ines.pascual@tienda.com',
    puesto: 'Operaria de Almacén',
    salario: 26000.0,
    fecha_contratacion: '2023-01-08',
    supervisor_id: 8,
  },
];

export const TIENDA_PEDIDOS: PedidoRow[] = [
  {
    id: 1,
    cliente_id: 1,
    empleado_id: 4,
    fecha_pedido: '2025-10-05 09:30:00',
    total: 1349.98,
    estado: 'entregado',
  },
  {
    id: 2,
    cliente_id: 2,
    empleado_id: 5,
    fecha_pedido: '2025-10-08 14:15:00',
    total: 899.99,
    estado: 'entregado',
  },
  {
    id: 3,
    cliente_id: 3,
    empleado_id: 4,
    fecha_pedido: '2025-10-12 11:00:00',
    total: 94.97,
    estado: 'entregado',
  },
  {
    id: 4,
    cliente_id: 4,
    empleado_id: 4,
    fecha_pedido: '2025-11-02 10:20:00',
    total: 1899.99,
    estado: 'entregado',
  },
  {
    id: 5,
    cliente_id: 6,
    empleado_id: 6,
    fecha_pedido: '2025-11-10 09:00:00',
    total: 259.98,
    estado: 'enviado',
  },
  {
    id: 6,
    cliente_id: 5,
    empleado_id: 5,
    fecha_pedido: '2025-11-22 08:45:00',
    total: 599.99,
    estado: 'procesando',
  },
  {
    id: 7,
    cliente_id: 2,
    empleado_id: 5,
    fecha_pedido: '2025-12-01 10:30:00',
    total: 199.99,
    estado: 'procesando',
  },
  {
    id: 8,
    cliente_id: 6,
    empleado_id: 4,
    fecha_pedido: '2025-12-03 14:00:00',
    total: 39.99,
    estado: 'pendiente',
  },
  {
    id: 9,
    cliente_id: 4,
    empleado_id: 6,
    fecha_pedido: '2025-12-05 11:15:00',
    total: 79.98,
    estado: 'pendiente',
  },
  {
    id: 10,
    cliente_id: 1,
    empleado_id: 5,
    fecha_pedido: '2025-12-12 13:45:00',
    total: 49.99,
    estado: 'cancelado',
  },
];

export const TIENDA_DATASET: Record<TableName, SqlRow[]> = {
  categorias: TIENDA_CATEGORIAS as unknown as SqlRow[],
  productos: TIENDA_PRODUCTOS as unknown as SqlRow[],
  clientes: TIENDA_CLIENTES as unknown as SqlRow[],
  empleados: TIENDA_EMPLEADOS as unknown as SqlRow[],
  pedidos: TIENDA_PEDIDOS as unknown as SqlRow[],
};

export const TIENDA_SCHEMA: TableSchema[] = [
  {
    name: 'productos',
    description: 'Catálogo de productos con precio y stock disponible.',
    columns: [
      { name: 'id', type: 'INT', key: 'PK', description: 'Identificador único' },
      { name: 'nombre', type: 'VARCHAR(200)', description: 'Nombre del producto' },
      { name: 'precio', type: 'DECIMAL(10,2)', description: 'Precio unitario' },
      { name: 'stock', type: 'INT', description: 'Unidades disponibles' },
      { name: 'categoria_id', type: 'INT', key: 'FK', description: 'Ref. a categorias.id' },
    ],
  },
  {
    name: 'categorias',
    description: 'Categorías padre y subcategorías de la tienda.',
    columns: [
      { name: 'id', type: 'INT', key: 'PK', description: 'Identificador único' },
      { name: 'nombre', type: 'VARCHAR(100)', description: 'Nombre de la categoría' },
      { name: 'descripcion', type: 'TEXT', description: 'Detalle breve' },
      {
        name: 'categoria_padre_id',
        type: 'INT',
        key: 'FK',
        nullable: true,
        description: 'Ref. a categoría padre',
      },
    ],
  },
  {
    name: 'clientes',
    description: 'Datos básicos de contacto y ciudad de los compradores.',
    columns: [
      { name: 'id', type: 'INT', key: 'PK', description: 'Identificador único' },
      { name: 'nombre', type: 'VARCHAR(100)', description: 'Nombre de pila' },
      { name: 'apellidos', type: 'VARCHAR(100)', description: 'Apellidos' },
      { name: 'email', type: 'VARCHAR(150)', key: 'UQ', description: 'Correo único' },
      { name: 'telefono', type: 'VARCHAR(20)', nullable: true, description: 'Teléfono (puede ser NULL)' },
      { name: 'ciudad', type: 'VARCHAR(100)', description: 'Ciudad de residencia' },
    ],
  },
  {
    name: 'empleados',
    description: 'Equipo interno de ventas, dirección y almacén.',
    columns: [
      { name: 'id', type: 'INT', key: 'PK', description: 'Identificador único' },
      { name: 'nombre', type: 'VARCHAR(100)', description: 'Nombre de pila' },
      { name: 'apellidos', type: 'VARCHAR(100)', description: 'Apellidos' },
      { name: 'email', type: 'VARCHAR(150)', key: 'UQ', description: 'Correo laboral' },
      { name: 'puesto', type: 'VARCHAR(100)', description: 'Rol o cargo actual' },
      { name: 'salario', type: 'DECIMAL(10,2)', description: 'Salario anual' },
      { name: 'fecha_contratacion', type: 'DATE', description: 'Fecha de ingreso' },
      {
        name: 'supervisor_id',
        type: 'INT',
        key: 'FK',
        nullable: true,
        description: 'Ref. a empleados.id',
      },
    ],
  },
  {
    name: 'pedidos',
    description: 'Órdenes de compra realizadas por clientes.',
    columns: [
      { name: 'id', type: 'INT', key: 'PK', description: 'Identificador único' },
      { name: 'cliente_id', type: 'INT', key: 'FK', description: 'Ref. a clientes.id' },
      { name: 'empleado_id', type: 'INT', key: 'FK', description: 'Ref. a empleados.id' },
      { name: 'fecha_pedido', type: 'DATETIME', description: 'Fecha y hora del pedido' },
      { name: 'total', type: 'DECIMAL(10,2)', description: 'Importe total' },
      { name: 'estado', type: 'ENUM', description: 'pendiente, procesando, enviado, entregado, cancelado' },
    ],
  },
];

export const TIENDA_TABLE_NAMES: TableName[] = [
  'productos',
  'categorias',
  'clientes',
  'empleados',
  'pedidos',
];
