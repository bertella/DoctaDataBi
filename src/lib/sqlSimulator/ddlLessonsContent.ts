import type { SqlWorkbenchLessonConfig } from '../../components/lessons/SqlWorkbenchLesson';
import {
  validateAddColumnReto1,
  validateAddColumnReto2,
  validateAddColumnReto3,
  validateAlterTableReto1,
  validateAlterTableReto2,
  validateAlterTableReto3,
  validateCreateTableReto1,
  validateCreateTableReto2,
  validateCreateTableReto3,
  validateDropColumnReto1,
  validateDropColumnReto2,
  validateDropColumnReto3,
  validateDropTableReto1,
  validateDropTableReto2,
  validateDropTableReto3,
  validateModifyColumnReto1,
  validateModifyColumnReto2,
  validateModifyColumnReto3,
  validateRenameTableReto1,
  validateRenameTableReto2,
  validateRenameTableReto3,
  validateTempTableReto1,
  validateTempTableReto2,
  validateTempTableReto3,
} from './ddlValidators';

export type DdlLessonKey =
  | 'create-table'
  | 'alter-table'
  | 'add-column'
  | 'modify-column'
  | 'drop-column'
  | 'rename-table'
  | 'drop-table'
  | 'temporary-tables';

export interface DdlLessonMeta {
  key: DdlLessonKey;
  path: string;
  aliasPath: string;
  code: string;
  title: string;
  subtitle: string;
  headerBadge: string;
  config: SqlWorkbenchLessonConfig;
}

export const DDL_LESSONS: DdlLessonMeta[] = [
  {
    key: 'create-table',
    path: '/campus/leccion-10-1',
    aliasPath: '/leccion-10-1',
    code: '10.1',
    title: 'Lección 10.1 · CREATE TABLE',
    subtitle: 'Tipos de datos, restricciones, claves, LIKE y AS SELECT',
    headerBadge: 'Definición de Tablas · Lección 10.1',
    config: {
      lessonHeaderLabel: 'Lección 10.1 · CREATE TABLE',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.1 completada',
      defaultQuery: '-- Creá una tabla o inspeccionala con DESCRIBE / SHOW CREATE TABLE\n',
      allowDml: true,
      stepShortLabels: [
        'CREATE básico',
        'Tipos de datos',
        'Claves y FK',
        'AS SELECT / LIKE',
        'Inspeccionar',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_1_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_1_completed',
      nextLesson: {
        label: 'Ir a Lección 10.2 · ALTER TABLE',
        to: '/campus/leccion-10-2',
      },
      sections: [
        {
          id: 'create-basico',
          number: '01',
          title: 'Crear tu primera tabla',
          summary: 'CREATE TABLE define columnas, tipos de datos y restricciones.',
          paragraphs: [
            'Una tabla organiza los datos en filas y columnas. Cada columna tiene un nombre, un tipo de datos y restricciones opcionales para proteger la integridad.',
            'IF NOT EXISTS evita el ERROR 1050 cuando la tabla ya existe en la base.',
          ],
          examples: [
            {
              label: 'Sintaxis básica',
              sql: 'CREATE TABLE nombre_tabla (\n    columna1 tipo_de_dato [restricciones],\n    columna2 tipo_de_dato [restricciones]\n);',
            },
            {
              label: 'Tabla simple tareas',
              sql: 'CREATE TABLE tareas (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    titulo VARCHAR(200) NOT NULL,\n    completada BOOLEAN DEFAULT FALSE\n);\n\nDESCRIBE tareas;',
            },
          ],
        },
        {
          id: 'tipos-datos',
          number: '02',
          title: 'Tipos de datos y restricciones',
          summary: 'Elegí el tipo exacto: DECIMAL para dinero, VARCHAR para texto corto.',
          paragraphs: [
            'Enteros: INT, TINYINT, BIGINT. Decimales exactos: DECIMAL(10, 2) (ideal para precios, nunca FLOAT para dinero). Texto: CHAR, VARCHAR, TEXT. Fechas: DATE, TIME, DATETIME, TIMESTAMP. Otros: BOOLEAN y ENUM.',
            'Restricciones de columna: NOT NULL, UNIQUE, PRIMARY KEY, DEFAULT, CHECK y AUTO_INCREMENT.',
          ],
          examples: [
            {
              label: 'Tabla con restricciones completas',
              sql: "CREATE TABLE empleados_temp (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    nombre VARCHAR(100) NOT NULL,\n    email VARCHAR(150) NOT NULL UNIQUE,\n    salario DECIMAL(10, 2) NOT NULL CHECK (salario > 0),\n    departamento VARCHAR(50) DEFAULT 'General',\n    fecha_alta DATE NOT NULL\n);\n\nDESCRIBE empleados_temp;",
            },
          ],
        },
        {
          id: 'claves-fk',
          number: '03',
          title: 'Claves primarias compuestas y claves foráneas',
          summary: 'Las FK garantizan integridad referencial entre tablas.',
          paragraphs: [
            'Cuando la clave primaria abarca dos o más columnas se define como restricción de tabla: PRIMARY KEY (estudiante_id, curso_id).',
            'En FOREIGN KEY podés definir acciones referenciales: ON DELETE CASCADE, ON DELETE SET NULL o ON DELETE RESTRICT (por defecto).',
          ],
          examples: [
            {
              label: 'Departamentos y miembros con FK',
              sql: 'CREATE TABLE departamentos (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    nombre VARCHAR(100) NOT NULL\n);\n\nCREATE TABLE miembros (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    nombre VARCHAR(100) NOT NULL,\n    departamento_id INT,\n    FOREIGN KEY (departamento_id) REFERENCES departamentos(id)\n        ON DELETE SET NULL\n);\n\nSHOW CREATE TABLE miembros;',
            },
          ],
        },
        {
          id: 'as-select-like',
          number: '04',
          title: 'CREATE TABLE ... AS SELECT y LIKE',
          summary: 'Cloná datos con AS SELECT o estructura completa con LIKE.',
          paragraphs: [
            'AS SELECT crea la tabla con las columnas y filas devueltas, pero NO copia claves primarias, foráneas ni índices.',
            'LIKE clona la estructura completa (tipos, PK, índices y restricciones) dejando la tabla vacía.',
          ],
          examples: [
            {
              label: 'Crear tabla desde SELECT',
              sql: 'CREATE TABLE productos_caros AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE precio > 500;\n\nSELECT * FROM productos_caros;',
            },
            {
              label: 'Clonar solo estructura con LIKE',
              sql: 'CREATE TABLE productos_backup LIKE productos;\nDESCRIBE productos_backup;',
            },
          ],
        },
        {
          id: 'inspeccionar',
          number: '05',
          title: 'Inspeccionar estructura y buenas prácticas',
          summary: 'Usá DESCRIBE y SHOW CREATE TABLE para revisar el diseño.',
          paragraphs: [
            'Usá siempre clave primaria, nombres en plural y minúsculas con guiones bajos, restricciones apropiadas y el tipo de datos más preciso (DECIMAL para precios).',
            'Las opciones de tabla como ENGINE=InnoDB, DEFAULT CHARSET=utf8mb4 y COMMENT documentan y configuran el almacenamiento.',
          ],
          examples: [
            {
              label: 'Ver columnas de productos',
              sql: 'DESCRIBE productos;',
            },
            {
              label: 'Ver DDL completo',
              sql: 'SHOW CREATE TABLE productos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'ct-reto-1',
          number: 1,
          title: 'Reto 1: Crear la tabla tareas',
          description:
            'Creá la tabla tareas con id INT AUTO_INCREMENT PRIMARY KEY, titulo VARCHAR(200) NOT NULL y completada BOOLEAN DEFAULT FALSE.',
          starterSql: '-- Escribí tu sentencia CREATE TABLE acá\n',
          conceptualHint: 'Definí cada columna con su tipo y restricción separadas por coma.',
          structureSkeleton:
            'CREATE TABLE tareas (\n    id ___ AUTO_INCREMENT PRIMARY KEY,\n    titulo ___(200) NOT NULL,\n    completada ___ DEFAULT FALSE\n);',
          solutionSql:
            'CREATE TABLE tareas (\n    id INT AUTO_INCREMENT PRIMARY KEY,\n    titulo VARCHAR(200) NOT NULL,\n    completada BOOLEAN DEFAULT FALSE\n);',
          validate: validateCreateTableReto1,
        },
        {
          id: 'ct-reto-2',
          number: 2,
          title: 'Reto 2: Tabla productos_caros desde SELECT',
          description:
            'Creá la tabla productos_caros usando AS SELECT con id, nombre, precio y stock de los productos con precio > 500.',
          starterSql: '-- Escribí CREATE TABLE ... AS SELECT acá\n',
          conceptualHint: 'La consulta SELECT debe filtrar WHERE precio > 500 sobre productos.',
          structureSkeleton:
            'CREATE TABLE productos_caros AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE ___;',
          solutionSql:
            'CREATE TABLE productos_caros AS\nSELECT id, nombre, precio, stock\nFROM productos\nWHERE precio > 500;',
          validate: validateCreateTableReto2,
        },
        {
          id: 'ct-reto-3',
          number: 3,
          title: 'Reto 3: Clonar estructura con LIKE',
          description:
            'Creá la tabla vacía productos_backup copiando la estructura completa de productos.',
          starterSql: '-- Escribí CREATE TABLE ... LIKE acá\n',
          conceptualHint: 'LIKE copia tipos, PK, restricciones e índices sin copiar filas.',
          structureSkeleton: 'CREATE TABLE ___ LIKE ___;',
          solutionSql: 'CREATE TABLE productos_backup LIKE productos;',
          validate: validateCreateTableReto3,
        },
      ],
    },
  },
  {
    key: 'alter-table',
    path: '/campus/leccion-10-2',
    aliasPath: '/leccion-10-2',
    code: '10.2',
    title: 'Lección 10.2 · ALTER TABLE',
    subtitle: 'Evolucionar esquemas, restricciones y renombrar columnas o tablas',
    headerBadge: 'Definición de Tablas · Lección 10.2',
    config: {
      lessonHeaderLabel: 'Lección 10.2 · ALTER TABLE',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.2 completada',
      defaultQuery: '-- Probá ALTER TABLE y revisá los cambios con DESCRIBE\n',
      allowDml: true,
      stepShortLabels: [
        'Qué hace ALTER',
        'Renombrar col.',
        'Restricciones',
        'Múltiples cambios',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_2_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_2_completed',
      nextLesson: {
        label: 'Ir a Lección 10.3 · ADD COLUMN',
        to: '/campus/leccion-10-3',
      },
      sections: [
        {
          id: 'alter-intro',
          number: '01',
          title: 'Evolucionar una tabla sin recrearla',
          summary: 'ALTER TABLE combina una o varias acciones separadas por coma.',
          paragraphs: [
            'Podés agregar, modificar o eliminar columnas, añadir o quitar restricciones (UNIQUE, CHECK, FOREIGN KEY), renombrar la tabla y ajustar opciones como ENGINE o COMMENT.',
          ],
          examples: [
            {
              label: 'Sintaxis general',
              sql: 'ALTER TABLE nombre_tabla\n    accion1,\n    accion2;',
            },
            {
              label: 'Agregar columna con DEFAULT',
              sql: "ALTER TABLE empleados\n    ADD COLUMN departamento VARCHAR(50) DEFAULT 'General';\n\nSELECT id, nombre, departamento FROM empleados LIMIT 4;",
            },
          ],
        },
        {
          id: 'rename-col',
          number: '02',
          title: 'CHANGE vs RENAME COLUMN',
          summary: 'RENAME COLUMN cambia solo el nombre de forma más segura.',
          paragraphs: [
            'CHANGE requiere repetir el tipo de datos completo. En MySQL 8.0, RENAME COLUMN cambia únicamente el nombre sin riesgo de alterar el tipo.',
          ],
          examples: [
            {
              label: 'Renombrar con RENAME COLUMN',
              sql: 'ALTER TABLE empleados\n    RENAME COLUMN puesto TO cargo;\n\nDESCRIBE empleados;',
            },
          ],
        },
        {
          id: 'restricciones',
          number: '03',
          title: 'Añadir y eliminar restricciones',
          summary: 'Nombrá tus restricciones para poder mantenerlas fácilmente.',
          paragraphs: [
            'UNIQUE se elimina con DROP INDEX nombre; CHECK con DROP CHECK nombre; FOREIGN KEY con DROP FOREIGN KEY nombre.',
          ],
          examples: [
            {
              label: 'Agregar CHECK nombrado',
              sql: 'ALTER TABLE empleados\n    ADD CONSTRAINT chk_salario CHECK (salario > 0);\n\nSHOW CREATE TABLE empleados;',
            },
          ],
        },
        {
          id: 'multiples',
          number: '04',
          title: 'Múltiples cambios y rendimiento',
          summary: 'Una sola sentencia reconstruye la tabla una sola vez.',
          paragraphs: [
            'En tablas grandes, MySQL 8.0 soporta ALGORITHM=INPLACE y LOCK=NONE para operaciones compatibles sin bloquear escrituras.',
          ],
          examples: [
            {
              label: 'Encadenar acciones en una pasada',
              sql: "ALTER TABLE empleados\n    ADD COLUMN nota TEXT,\n    COMMENT = 'Plantilla de empleados';\n\nSHOW CREATE TABLE empleados;",
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'at-reto-1',
          number: 1,
          title: 'Reto 1: Agregar columna departamento',
          description:
            "Agregá la columna departamento VARCHAR(50) con valor por defecto 'General' a la tabla empleados.",
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: "Usá ADD COLUMN departamento VARCHAR(50) DEFAULT 'General'.",
          structureSkeleton:
            "ALTER TABLE empleados\n    ADD COLUMN ___ VARCHAR(50) DEFAULT '___';",
          solutionSql:
            "ALTER TABLE empleados\n    ADD COLUMN departamento VARCHAR(50) DEFAULT 'General';",
          validate: validateAlterTableReto1,
        },
        {
          id: 'at-reto-2',
          number: 2,
          title: 'Reto 2: Renombrar puesto a cargo',
          description:
            'Renombrá la columna puesto a cargo en la tabla empleados usando RENAME COLUMN.',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'RENAME COLUMN nombre_actual TO nombre_nuevo.',
          structureSkeleton:
            'ALTER TABLE empleados\n    RENAME COLUMN ___ TO ___;',
          solutionSql:
            'ALTER TABLE empleados\n    RENAME COLUMN puesto TO cargo;',
          validate: validateAlterTableReto2,
        },
        {
          id: 'at-reto-3',
          number: 3,
          title: 'Reto 3: Añadir restricción CHECK',
          description:
            'Agregá una restricción llamada chk_salario que valide salario > 0 en empleados.',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'Usá ADD CONSTRAINT chk_salario CHECK (salario > 0).',
          structureSkeleton:
            'ALTER TABLE empleados\n    ADD CONSTRAINT ___ CHECK (___);',
          solutionSql:
            'ALTER TABLE empleados\n    ADD CONSTRAINT chk_salario CHECK (salario > 0);',
          validate: validateAlterTableReto3,
        },
      ],
    },
  },
  {
    key: 'add-column',
    path: '/campus/leccion-10-3',
    aliasPath: '/leccion-10-3',
    code: '10.3',
    title: 'Lección 10.3 · ADD COLUMN',
    subtitle: 'Posición con FIRST / AFTER, NOT NULL con DEFAULT y múltiples columnas',
    headerBadge: 'Definición de Tablas · Lección 10.3',
    config: {
      lessonHeaderLabel: 'Lección 10.3 · ADD COLUMN',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.3 completada',
      defaultQuery: '-- Agregá columnas nuevas y revisá el orden con DESCRIBE\n',
      allowDml: true,
      stepShortLabels: [
        'FIRST / AFTER',
        'NOT NULL + DEFAULT',
        'Múltiples col.',
        'UNIQUE y FK',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_3_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_3_completed',
      nextLesson: {
        label: 'Ir a Lección 10.4 · MODIFY COLUMN',
        to: '/campus/leccion-10-4',
      },
      sections: [
        {
          id: 'posiciones',
          number: '01',
          title: 'Controlar la posición: FIRST y AFTER',
          summary: 'Por defecto la columna va al final; podés elegir su lugar.',
          paragraphs: [
            'La posición solo mejora la legibilidad en DESCRIBE y SELECT *; no cambia el rendimiento interno.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'ALTER TABLE nombre_tabla\n    ADD COLUMN nombre_columna tipo [restricciones] [FIRST | AFTER otra_columna];',
            },
            {
              label: 'Al inicio y después de nombre',
              sql: 'ALTER TABLE productos\n    ADD COLUMN codigo CHAR(6) FIRST,\n    ADD COLUMN descripcion TEXT AFTER nombre;\n\nDESCRIBE productos;',
            },
          ],
        },
        {
          id: 'notnull-def',
          number: '02',
          title: 'Columnas NOT NULL en tablas con datos',
          summary: 'Sin DEFAULT, MySQL devuelve ERROR 1138.',
          paragraphs: [
            'Si la tabla ya tiene filas, necesitás proveer un DEFAULT para que MySQL sepa qué valor asignar a los registros existentes.',
          ],
          examples: [
            {
              label: 'NOT NULL acompañado de DEFAULT',
              sql: 'ALTER TABLE productos\n    ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE;\n\nSELECT id, nombre, activo FROM productos LIMIT 4;',
            },
          ],
        },
        {
          id: 'multiples-add',
          number: '03',
          title: 'Agregar varias columnas juntas',
          summary: 'Combiná varios ADD COLUMN en una única sentencia.',
          paragraphs: [
            'Cada cláusula ADD COLUMN puede indicar su propia posición con FIRST o AFTER.',
          ],
          examples: [
            {
              label: 'Varias columnas en una pasada',
              sql: 'ALTER TABLE pedidos\n    ADD COLUMN fecha_envio DATE AFTER fecha_pedido,\n    ADD COLUMN notas TEXT;',
            },
          ],
        },
        {
          id: 'unique-fk',
          number: '04',
          title: 'Columna UNIQUE y clave foránea',
          summary: 'UNIQUE admite múltiples NULL sin chocar entre sí.',
          paragraphs: [
            'También podés agregar en la misma sentencia una columna y su restricción FOREIGN KEY.',
          ],
          examples: [
            {
              label: 'Agregar código único',
              sql: 'ALTER TABLE productos\n    ADD COLUMN sku VARCHAR(20) UNIQUE;\n\nDESCRIBE productos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'add-reto-1',
          number: 1,
          title: 'Reto 1: Columna descripcion AFTER nombre',
          description:
            'Agregá la columna descripcion TEXT a la tabla productos justo después de nombre.',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'Terminá la definición con AFTER nombre.',
          structureSkeleton:
            'ALTER TABLE productos\n    ADD COLUMN descripcion ___ AFTER ___;',
          solutionSql:
            'ALTER TABLE productos\n    ADD COLUMN descripcion TEXT AFTER nombre;',
          validate: validateAddColumnReto1,
        },
        {
          id: 'add-reto-2',
          number: 2,
          title: 'Reto 2: Columna codigo al inicio',
          description:
            'Agregá la columna codigo CHAR(5) en la primera posición de la tabla clientes.',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'Usá la palabra clave FIRST al final.',
          structureSkeleton:
            'ALTER TABLE clientes\n    ADD COLUMN ___ CHAR(5) ___;',
          solutionSql:
            'ALTER TABLE clientes\n    ADD COLUMN codigo CHAR(5) FIRST;',
          validate: validateAddColumnReto2,
        },
        {
          id: 'add-reto-3',
          number: 3,
          title: 'Reto 3: Columna activo NOT NULL con DEFAULT',
          description:
            'Agregá activo BOOLEAN NOT NULL DEFAULT TRUE a la tabla productos (que ya tiene filas).',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'Combiná NOT NULL con DEFAULT TRUE para evitar ERROR 1138.',
          structureSkeleton:
            'ALTER TABLE productos\n    ADD COLUMN activo BOOLEAN ___ DEFAULT ___;',
          solutionSql:
            'ALTER TABLE productos\n    ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE;',
          validate: validateAddColumnReto3,
        },
      ],
    },
  },
  {
    key: 'modify-column',
    path: '/campus/leccion-10-4',
    aliasPath: '/leccion-10-4',
    code: '10.4',
    title: 'Lección 10.4 · MODIFY COLUMN',
    subtitle: 'Cambiar tipos, tamaños, NOT NULL, defaults y posición',
    headerBadge: 'Definición de Tablas · Lección 10.4',
    config: {
      lessonHeaderLabel: 'Lección 10.4 · MODIFY COLUMN',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.4 completada',
      defaultQuery: '-- Modificá columnas y verificá con DESCRIBE\n',
      allowDml: true,
      stepShortLabels: [
        'Definición completa',
        'Añadir NOT NULL',
        'Defaults',
        'MODIFY vs CHANGE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_4_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_4_completed',
      nextLesson: {
        label: 'Ir a Lección 10.5 · DROP COLUMN',
        to: '/campus/leccion-10-5',
      },
      sections: [
        {
          id: 'def-completa',
          number: '01',
          title: 'Siempre escribí la definición completa',
          summary: 'Si omitís NOT NULL, la columna pasa a aceptar nulos.',
          paragraphs: [
            'MODIFY COLUMN reemplaza la definición entera de la columna (tipo, longitud, nulidad y default) sin renombrarla.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'ALTER TABLE nombre_tabla\n    MODIFY COLUMN nombre_columna nueva_definicion [FIRST | AFTER columna];',
            },
            {
              label: 'Ampliar VARCHAR conservando NOT NULL',
              sql: 'ALTER TABLE clientes\n    MODIFY COLUMN nombre VARCHAR(150) NOT NULL;\n\nDESCRIBE clientes;',
            },
          ],
        },
        {
          id: 'add-notnull',
          number: '02',
          title: 'Limpiar NULL antes de exigir NOT NULL',
          summary: 'Si hay filas NULL existentes, MODIFY ... NOT NULL falla con ERROR 1138.',
          paragraphs: [
            'Primero actualizá las filas nulas con UPDATE y recién después aplicá NOT NULL con ALTER TABLE.',
          ],
          examples: [
            {
              label: 'Actualizar nulos y endurecer columna',
              sql: "UPDATE clientes SET telefono = 'Sin dato' WHERE telefono IS NULL;\nALTER TABLE clientes MODIFY COLUMN telefono VARCHAR(20) NOT NULL;\n\nDESCRIBE clientes;",
            },
          ],
        },
        {
          id: 'defaults',
          number: '03',
          title: 'Cambiar solo el valor por defecto',
          summary: 'ALTER COLUMN SET DEFAULT es más liviano que MODIFY.',
          paragraphs: [
            'Si solo querés cambiar o quitar el valor por defecto, usá ALTER COLUMN ... SET DEFAULT o DROP DEFAULT.',
          ],
          examples: [
            {
              label: 'Cambiar default de estado',
              sql: "ALTER TABLE pedidos\n    ALTER COLUMN estado SET DEFAULT 'procesando';\n\nDESCRIBE pedidos;",
            },
          ],
        },
        {
          id: 'modify-vs-change',
          number: '04',
          title: 'MODIFY vs CHANGE vs RENAME COLUMN',
          summary: 'Elegí la cláusula exacta según qué necesitás cambiar.',
          paragraphs: [
            'MODIFY: solo tipo/restricciones. CHANGE: renombrar y cambiar definición. RENAME COLUMN: solo renombrar.',
          ],
          examples: [
            {
              label: 'Mover columna con AFTER',
              sql: 'ALTER TABLE productos\n    MODIFY COLUMN precio DECIMAL(12,2) NOT NULL AFTER id;\n\nDESCRIBE productos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'mod-reto-1',
          number: 1,
          title: 'Reto 1: Ampliar nombre a VARCHAR(150)',
          description:
            'Modificá clientes.nombre a VARCHAR(150) asegurando que siga siendo NOT NULL.',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'Repetí NOT NULL dentro de MODIFY COLUMN.',
          structureSkeleton:
            'ALTER TABLE clientes\n    MODIFY COLUMN nombre ___(150) ___;',
          solutionSql:
            'ALTER TABLE clientes\n    MODIFY COLUMN nombre VARCHAR(150) NOT NULL;',
          validate: validateModifyColumnReto1,
        },
        {
          id: 'mod-reto-2',
          number: 2,
          title: 'Reto 2: Cambiar default de pedidos.estado',
          description:
            "Usá ALTER COLUMN para cambiar el valor por defecto de pedidos.estado a 'procesando'.",
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: "Usá ALTER COLUMN estado SET DEFAULT 'procesando'.",
          structureSkeleton:
            "ALTER TABLE pedidos\n    ALTER COLUMN estado SET DEFAULT '___';",
          solutionSql:
            "ALTER TABLE pedidos\n    ALTER COLUMN estado SET DEFAULT 'procesando';",
          validate: validateModifyColumnReto2,
        },
        {
          id: 'mod-reto-3',
          number: 3,
          title: 'Reto 3: Hacer telefono NOT NULL sin errores',
          description:
            "Actualizá los teléfonos NULL a 'Sin teléfono' y luego modificá telefono a VARCHAR(20) NOT NULL.",
          starterSql: '-- Escribí primero el UPDATE y después el ALTER TABLE\n',
          conceptualHint: 'Dos sentencias separadas por punto y coma.',
          structureSkeleton:
            "UPDATE clientes SET telefono = '___' WHERE telefono IS NULL;\nALTER TABLE clientes MODIFY COLUMN telefono VARCHAR(20) ___;",
          solutionSql:
            "UPDATE clientes SET telefono = 'Sin teléfono' WHERE telefono IS NULL;\nALTER TABLE clientes MODIFY COLUMN telefono VARCHAR(20) NOT NULL;",
          validate: validateModifyColumnReto3,
        },
      ],
    },
  },
  {
    key: 'drop-column',
    path: '/campus/leccion-10-5',
    aliasPath: '/leccion-10-5',
    code: '10.5',
    title: 'Lección 10.5 · DROP COLUMN',
    subtitle: 'Eliminar columnas de forma segura y resolver claves foráneas',
    headerBadge: 'Definición de Tablas · Lección 10.5',
    config: {
      lessonHeaderLabel: 'Lección 10.5 · DROP COLUMN',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.5 completada',
      defaultQuery: '-- Eliminá columnas en tu sandbox y verificá con DESCRIBE\n',
      allowDml: true,
      stepShortLabels: [
        'DROP básico',
        'Múltiples col.',
        'Límite 1090',
        'Claves foráneas',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_5_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_5_completed',
      nextLesson: {
        label: 'Ir a Lección 10.6 · RENAME TABLE',
        to: '/campus/leccion-10-6',
      },
      sections: [
        {
          id: 'drop-basico',
          number: '01',
          title: 'Eliminar una columna',
          summary: 'DROP COLUMN borra la columna y sus datos permanentemente.',
          paragraphs: [
            'Es una operación irreversible. Si querés borrar filas individuales usá DELETE, no DROP COLUMN.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'ALTER TABLE nombre_tabla\n    DROP COLUMN nombre_columna;',
            },
            {
              label: 'Eliminar telefono de clientes',
              sql: 'ALTER TABLE clientes\n    DROP COLUMN telefono;\n\nDESCRIBE clientes;',
            },
          ],
        },
        {
          id: 'multiples-drop',
          number: '02',
          title: 'Eliminar varias columnas juntas',
          summary: 'Reconstruí la tabla una sola vez.',
          paragraphs: [
            'Separá cada DROP COLUMN con una coma dentro de la misma sentencia ALTER TABLE.',
          ],
          examples: [
            {
              label: 'Eliminar dos columnas',
              sql: 'ALTER TABLE clientes\n    DROP COLUMN telefono,\n    DROP COLUMN ciudad;\n\nDESCRIBE clientes;',
            },
          ],
        },
        {
          id: 'limite-1090',
          number: '03',
          title: 'No podés dejar una tabla sin columnas',
          summary: 'Intentar borrar la última columna produce ERROR 1090.',
          paragraphs: [
            'Toda tabla necesita al menos una columna. Si querés borrarla completa usá DROP TABLE.',
          ],
          examples: [
            {
              label: 'Probar restricción ERROR 1090',
              sql: 'CREATE TABLE una_columna (valor INT);\nALTER TABLE una_columna DROP COLUMN valor;',
            },
          ],
        },
        {
          id: 'fk-drop',
          number: '04',
          title: 'Columnas con clave foránea (ERROR 1828)',
          summary: 'Eliminá primero la FK y después la columna.',
          paragraphs: [
            'En productos, la columna categoria_id tiene la restricción fk_productos_categoria. Podés eliminar ambas en una misma sentencia.',
          ],
          examples: [
            {
              label: 'Borrar FK y columna juntas',
              sql: 'ALTER TABLE productos\n    DROP FOREIGN KEY fk_productos_categoria,\n    DROP COLUMN categoria_id;\n\nDESCRIBE productos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'dc-reto-1',
          number: 1,
          title: 'Reto 1: Eliminar la columna telefono',
          description: 'Eliminá la columna telefono de la tabla clientes.',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'Usá ALTER TABLE clientes DROP COLUMN telefono;',
          structureSkeleton: 'ALTER TABLE clientes\n    DROP COLUMN ___;',
          solutionSql: 'ALTER TABLE clientes\n    DROP COLUMN telefono;',
          validate: validateDropColumnReto1,
        },
        {
          id: 'dc-reto-2',
          number: 2,
          title: 'Reto 2: Eliminar precio y stock en una sentencia',
          description:
            'Eliminá las columnas precio y stock de productos usando un único ALTER TABLE.',
          starterSql: '-- Escribí tu ALTER TABLE acá\n',
          conceptualHint: 'Separá ambos DROP COLUMN con coma.',
          structureSkeleton:
            'ALTER TABLE productos\n    DROP COLUMN ___,\n    DROP COLUMN ___;',
          solutionSql:
            'ALTER TABLE productos\n    DROP COLUMN precio,\n    DROP COLUMN stock;',
          validate: validateDropColumnReto2,
        },
        {
          id: 'dc-reto-3',
          number: 3,
          title: 'Reto 3: Resolver la FK antes de borrar categoria_id',
          description:
            'Eliminá la restricción fk_productos_categoria y la columna categoria_id de productos.',
          starterSql: '-- Recordá eliminar la FK antes que la columna\n',
          conceptualHint: 'DROP FOREIGN KEY fk_productos_categoria, DROP COLUMN categoria_id;',
          structureSkeleton:
            'ALTER TABLE productos\n    DROP FOREIGN KEY ___,\n    DROP COLUMN ___;',
          solutionSql:
            'ALTER TABLE productos\n    DROP FOREIGN KEY fk_productos_categoria,\n    DROP COLUMN categoria_id;',
          validate: validateDropColumnReto3,
        },
      ],
    },
  },
  {
    key: 'rename-table',
    path: '/campus/leccion-10-6',
    aliasPath: '/leccion-10-6',
    code: '10.6',
    title: 'Lección 10.6 · RENAME TABLE',
    subtitle: 'Renombrar tablas, intercambios atómicos y actualización de FK',
    headerBadge: 'Definición de Tablas · Lección 10.6',
    config: {
      lessonHeaderLabel: 'Lección 10.6 · RENAME TABLE',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.6 completada',
      defaultQuery: '-- Renombrá tablas y verificá con SHOW TABLES\n',
      allowDml: true,
      stepShortLabels: [
        'Renombrar una',
        'Múltiples / Swap',
        'FK y vistas',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_6_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_6_completed',
      nextLesson: {
        label: 'Ir a Lección 10.7 · DROP TABLE',
        to: '/campus/leccion-10-7',
      },
      sections: [
        {
          id: 'rename-una',
          number: '01',
          title: 'Renombrar una tabla',
          summary: 'RENAME TABLE es una operación atómica e instantánea.',
          paragraphs: [
            'No copia datos: solo actualiza el nombre en el diccionario del motor. Si falla algún renombrado en una sentencia múltiple, no cambia ninguna tabla.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'RENAME TABLE nombre_actual TO nombre_nuevo;',
            },
            {
              label: 'Renombrar y verificar',
              sql: 'RENAME TABLE clientes TO compradores;\nSHOW TABLES;',
            },
          ],
        },
        {
          id: 'rename-swap',
          number: '02',
          title: 'Renombrado múltiple e intercambio atómico',
          summary: 'Ideal para reemplazar tablas sin tiempo de inactividad.',
          paragraphs: [
            'Podés mover la tabla vieja a backup y promover la nueva en una sola operación invisible para los usuarios.',
          ],
          examples: [
            {
              label: 'Intercambio atómico blue-green',
              sql: "CREATE TABLE datos_actuales (id INT PRIMARY KEY, valor VARCHAR(50));\nCREATE TABLE datos_nuevos (id INT PRIMARY KEY, valor VARCHAR(50));\nINSERT INTO datos_actuales VALUES (1, 'original');\nINSERT INTO datos_nuevos VALUES (1, 'actualizado');\n\nRENAME TABLE datos_actuales TO datos_backup, datos_nuevos TO datos_actuales;\nSELECT * FROM datos_actuales;",
            },
          ],
        },
        {
          id: 'fk-vistas',
          number: '03',
          title: 'Claves foráneas vs vistas',
          summary: 'MySQL actualiza las FK automáticamente, pero no las vistas.',
          paragraphs: [
            'Cuando renombrás categorias, la FK en productos pasa a apuntar al nuevo nombre. Las vistas que la referencian deben actualizarse a mano.',
          ],
          examples: [
            {
              label: 'Ver FK actualizada',
              sql: 'RENAME TABLE categorias TO rubros;\nSHOW CREATE TABLE productos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'rt-reto-1',
          number: 1,
          title: 'Reto 1: Renombrar clientes a compradores',
          description:
            'Renombrá la tabla clientes a compradores usando RENAME TABLE.',
          starterSql: '-- Escribí tu RENAME TABLE acá\n',
          conceptualHint: 'RENAME TABLE clientes TO compradores;',
          structureSkeleton: 'RENAME TABLE ___ TO ___;',
          solutionSql: 'RENAME TABLE clientes TO compradores;',
          validate: validateRenameTableReto1,
        },
        {
          id: 'rt-reto-2',
          number: 2,
          title: 'Reto 2: Renombrar dos tablas juntas',
          description:
            'Renombrá productos a articulos y categorias a rubros en una sola sentencia atómica.',
          starterSql: '-- Escribí tu RENAME TABLE múltiple acá\n',
          conceptualHint: 'Separá cada par TO con una coma.',
          structureSkeleton:
            'RENAME TABLE productos TO ___, categorias TO ___;',
          solutionSql:
            'RENAME TABLE productos TO articulos, categorias TO rubros;',
          validate: validateRenameTableReto2,
        },
        {
          id: 'rt-reto-3',
          number: 3,
          title: 'Reto 3: Intercambio atómico de datos',
          description:
            "Creá datos_actuales ('original') y datos_nuevos ('actualizado'), e intercambialas atómicamente para que datos_backup guarde 'original'.",
          starterSql:
            "CREATE TABLE datos_actuales (id INT PRIMARY KEY, valor VARCHAR(50));\nCREATE TABLE datos_nuevos (id INT PRIMARY KEY, valor VARCHAR(50));\nINSERT INTO datos_actuales VALUES (1, 'original');\nINSERT INTO datos_nuevos VALUES (1, 'actualizado');\n-- Escribí el RENAME TABLE de intercambio abajo\n",
          conceptualHint: 'Usá datos_actuales TO datos_backup, datos_nuevos TO datos_actuales;',
          structureSkeleton:
            'RENAME TABLE datos_actuales TO ___, datos_nuevos TO ___;',
          solutionSql:
            "CREATE TABLE datos_actuales (id INT PRIMARY KEY, valor VARCHAR(50));\nCREATE TABLE datos_nuevos (id INT PRIMARY KEY, valor VARCHAR(50));\nINSERT INTO datos_actuales VALUES (1, 'original');\nINSERT INTO datos_nuevos VALUES (1, 'actualizado');\nRENAME TABLE datos_actuales TO datos_backup, datos_nuevos TO datos_actuales;",
          validate: validateRenameTableReto3,
        },
      ],
    },
  },
  {
    key: 'drop-table',
    path: '/campus/leccion-10-7',
    aliasPath: '/leccion-10-7',
    code: '10.7',
    title: 'Lección 10.7 · DROP TABLE',
    subtitle: 'Eliminar tablas, IF EXISTS, múltiples tablas y FK (ERROR 3730)',
    headerBadge: 'Definición de Tablas · Lección 10.7',
    config: {
      lessonHeaderLabel: 'Lección 10.7 · DROP TABLE',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.7 completada',
      defaultQuery: '-- Probá DROP TABLE de forma segura en tu sandbox\n',
      allowDml: true,
      stepShortLabels: [
        'DROP e IF EXISTS',
        'Múltiples y FK',
        'DROP vs TRUNCATE',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_7_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_7_completed',
      nextLesson: {
        label: 'Ir a Lección 10.8 · Tablas temporales',
        to: '/campus/leccion-10-8',
      },
      sections: [
        {
          id: 'drop-if-exists',
          number: '01',
          title: 'DROP TABLE e IF EXISTS',
          summary: 'Elimina estructura, datos, índices y triggers de forma irreversible.',
          paragraphs: [
            'Usar IF EXISTS evita el ERROR 1051 y convierte la ausencia en una nota informativa, ideal para scripts de migración.',
          ],
          examples: [
            {
              label: 'Evitar error con IF EXISTS',
              sql: 'DROP TABLE IF EXISTS tabla_inexistente;',
            },
          ],
        },
        {
          id: 'drop-fk',
          number: '02',
          title: 'Claves foráneas (ERROR 3730) y tres soluciones',
          summary: 'No podés borrar una tabla padre si otra depende de ella.',
          paragraphs: [
            'Opciones: 1) Borrar primero la tabla hija. 2) Borrar ambas en una sola sentencia DROP TABLE hija, padre;. 3) Desactivar temporalmente SET FOREIGN_KEY_CHECKS = 0; y reactivarlo al terminar.',
          ],
          examples: [
            {
              label: 'Intentar borrar tabla padre (ERROR 3730)',
              sql: 'DROP TABLE categorias;',
            },
            {
              label: 'Borrar hija y padre juntas',
              sql: 'DROP TABLE productos, categorias;\nSHOW TABLES;',
            },
          ],
        },
        {
          id: 'comparativa',
          number: '03',
          title: 'DROP vs TRUNCATE vs DELETE',
          summary: 'Elegí según necesites conservar la estructura o filtrar filas.',
          paragraphs: [
            'DROP TABLE borra estructura + datos. TRUNCATE TABLE vacía los datos y reinicia AUTO_INCREMENT conservando la estructura. DELETE elimina filas selectivamente con WHERE.',
          ],
          examples: [
            {
              label: 'Patrón seguro de reinicio',
              sql: 'SET FOREIGN_KEY_CHECKS = 0;\nDROP TABLE IF EXISTS categorias;\nSET FOREIGN_KEY_CHECKS = 1;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'dt-reto-1',
          number: 1,
          title: 'Reto 1: DROP TABLE sin error con IF EXISTS',
          description:
            'Ejecutá una sentencia para eliminar tabla_inexistente sin provocar ERROR 1051.',
          starterSql: '-- Escribí tu DROP TABLE acá\n',
          conceptualHint: 'Agregá IF EXISTS antes del nombre de la tabla.',
          structureSkeleton: 'DROP TABLE ___ tabla_inexistente;',
          solutionSql: 'DROP TABLE IF EXISTS tabla_inexistente;',
          validate: validateDropTableReto1,
        },
        {
          id: 'dt-reto-2',
          number: 2,
          title: 'Reto 2: Borrar productos y categorias juntas',
          description:
            'Eliminá productos y categorias en una sola sentencia DROP TABLE para resolver la FK automáticamente.',
          starterSql: '-- Escribí tu DROP TABLE múltiple acá\n',
          conceptualHint: 'Separá ambos nombres por coma.',
          structureSkeleton: 'DROP TABLE ___, ___;',
          solutionSql: 'DROP TABLE productos, categorias;',
          validate: validateDropTableReto2,
        },
        {
          id: 'dt-reto-3',
          number: 3,
          title: 'Reto 3: Borrar padre desactivando FK checks',
          description:
            'Desactivá FOREIGN_KEY_CHECKS, borrá categorias y volvé a reactivar FOREIGN_KEY_CHECKS en 1.',
          starterSql: '-- Tres sentencias separadas por punto y coma\n',
          conceptualHint: 'SET FOREIGN_KEY_CHECKS = 0; ... SET FOREIGN_KEY_CHECKS = 1;',
          structureSkeleton:
            'SET FOREIGN_KEY_CHECKS = ___;\nDROP TABLE categorias;\nSET FOREIGN_KEY_CHECKS = ___;',
          solutionSql:
            'SET FOREIGN_KEY_CHECKS = 0;\nDROP TABLE categorias;\nSET FOREIGN_KEY_CHECKS = 1;',
          validate: validateDropTableReto3,
        },
      ],
    },
  },
  {
    key: 'temporary-tables',
    path: '/campus/leccion-10-8',
    aliasPath: '/leccion-10-8',
    code: '10.8',
    title: 'Lección 10.8 · Tablas temporales',
    subtitle: 'CREATE TEMPORARY TABLE, privacidad de sesión y DROP seguro',
    headerBadge: 'Definición de Tablas · Lección 10.8',
    config: {
      lessonHeaderLabel: 'Lección 10.8 · Tablas temporales',
      moduleSubtitle: 'Definición de Tablas',
      completedTitle: 'Lección 10.8 completada',
      defaultQuery: '-- Creá tablas temporales para pasos intermedios de tus análisis\n',
      allowDml: true,
      stepShortLabels: [
        'Crear temporal',
        'Desde SELECT',
        'Sombreado',
        'DROP seguro',
        'Retos',
      ],
      storageKeyChallenges: 'doctadatabi_lesson_10_8_challenges',
      storageKeyCompleted: 'doctadatabi_lesson_10_8_completed',
      nextLesson: {
        label: 'Ir a Lección 11.0 · Introducción a las funciones',
        to: '/campus/leccion-11-0',
      },
      sections: [
        {
          id: 'crear-tmp',
          number: '01',
          title: 'Tablas privadas de cada sesión',
          summary: 'Se destruyen automáticamente al cerrar la conexión.',
          paragraphs: [
            'CREATE TEMPORARY TABLE crea una tabla que solo tu sesión puede ver. No aparece en SHOW TABLES y no puede ser referenciada por claves foráneas.',
          ],
          examples: [
            {
              label: 'Sintaxis',
              sql: 'CREATE TEMPORARY TABLE nombre_tabla (\n    columna1 tipo_de_dato,\n    columna2 tipo_de_dato\n);',
            },
            {
              label: 'Crear, insertar y consultar',
              sql: "CREATE TEMPORARY TABLE tmp_notas (id INT AUTO_INCREMENT PRIMARY KEY, texto VARCHAR(100));\nINSERT INTO tmp_notas (texto) VALUES ('Paso intermedio');\nSELECT * FROM tmp_notas;",
            },
          ],
        },
        {
          id: 'tmp-select',
          number: '02',
          title: 'Crear tabla temporal desde un SELECT',
          summary: 'La forma más práctica para dividir reportes complejos.',
          paragraphs: [
            'Podés materializar un resumen en tmp_clientes_vip y luego consultarlo, filtrarlo o hacerle JOIN sin repetir la subconsulta.',
          ],
          examples: [
            {
              label: 'Clientes con gasto > 500',
              sql: 'CREATE TEMPORARY TABLE clientes_vip AS\nSELECT c.id, c.nombre, c.apellidos, COUNT(p.id) AS total_pedidos, SUM(p.total) AS gasto_total\nFROM clientes c\nJOIN pedidos p ON c.id = p.cliente_id\nGROUP BY c.id, c.nombre, c.apellidos\nHAVING SUM(p.total) > 500;\n\nSELECT * FROM clientes_vip ORDER BY gasto_total DESC;',
            },
          ],
        },
        {
          id: 'sombreado',
          number: '03',
          title: 'Cuidado con nombres repetidos',
          summary: 'Una temporal con el mismo nombre oculta la permanente.',
          paragraphs: [
            'Usá siempre prefijos claros como tmp_ para evitar confusiones con tablas reales de la base.',
          ],
          examples: [
            {
              label: 'No aparece en SHOW TABLES',
              sql: 'CREATE TEMPORARY TABLE tmp_resumen AS SELECT id, nombre FROM categorias;\nSHOW TABLES;',
            },
          ],
        },
        {
          id: 'drop-tmp',
          number: '04',
          title: 'Eliminar con DROP TEMPORARY TABLE',
          summary: 'Incluí TEMPORARY para proteger las tablas permanentes.',
          paragraphs: [
            'Si usás DROP TABLE y la temporal ya no existe, MySQL borrará una tabla permanente del mismo nombre. DROP TEMPORARY TABLE elimina ese riesgo.',
          ],
          examples: [
            {
              label: 'Borrado seguro',
              sql: 'DROP TEMPORARY TABLE IF EXISTS productos;',
            },
          ],
        },
      ],
      challenges: [
        {
          id: 'tmp-reto-1',
          number: 1,
          title: 'Reto 1: Temporal tmp_productos_top',
          description:
            'Creá la tabla temporal tmp_productos_top con nombre y precio de los productos cuyo precio sea mayor a 1000.',
          starterSql: '-- Usá CREATE TEMPORARY TABLE ... AS SELECT\n',
          conceptualHint: 'WHERE precio > 1000 devuelve exactamente 4 productos.',
          structureSkeleton:
            'CREATE TEMPORARY TABLE tmp_productos_top AS\nSELECT nombre, precio\nFROM productos\nWHERE ___;',
          solutionSql:
            'CREATE TEMPORARY TABLE tmp_productos_top AS\nSELECT nombre, precio\nFROM productos\nWHERE precio > 1000;',
          validate: validateTempTableReto1,
        },
        {
          id: 'tmp-reto-2',
          number: 2,
          title: 'Reto 2: Temporal clientes_vip y consulta',
          description:
            'Creá la tabla temporal clientes_vip agrupando pedidos por cliente con HAVING SUM(total) > 500 y mostrá su contenido con SELECT *.',
          starterSql: '-- Paso 1: CREATE TEMPORARY TABLE clientes_vip AS ...\n-- Paso 2: SELECT * FROM clientes_vip;\n',
          conceptualHint: 'Agrupá por cliente_id, filtrá HAVING SUM(total) > 500 y terminá con SELECT * FROM clientes_vip.',
          structureSkeleton:
            'CREATE TEMPORARY TABLE clientes_vip AS\nSELECT cliente_id, SUM(total) AS gasto_total\nFROM pedidos\nGROUP BY cliente_id\nHAVING ___ > 500;\n\nSELECT * FROM ___;',
          solutionSql:
            'CREATE TEMPORARY TABLE clientes_vip AS\nSELECT cliente_id, SUM(total) AS gasto_total\nFROM pedidos\nGROUP BY cliente_id\nHAVING SUM(total) > 500;\n\nSELECT * FROM clientes_vip;',
          validate: validateTempTableReto2,
        },
        {
          id: 'tmp-reto-3',
          number: 3,
          title: 'Reto 3: DROP TEMPORARY TABLE seguro',
          description:
            'Ejecutá el borrado seguro de una supuesta temporal llamada productos sin afectar la tabla permanente.',
          starterSql: '-- Usá DROP TEMPORARY TABLE IF EXISTS\n',
          conceptualHint: 'Nunca uses DROP TABLE si solo querés borrar una temporal.',
          structureSkeleton: 'DROP ___ TABLE IF EXISTS productos;',
          solutionSql: 'DROP TEMPORARY TABLE IF EXISTS productos;',
          validate: validateTempTableReto3,
        },
      ],
    },
  },
];

export function getDdlLesson(key: DdlLessonKey): DdlLessonMeta {
  return DDL_LESSONS.find((l) => l.key === key) ?? DDL_LESSONS[0];
}
